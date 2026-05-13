# Mikroserwis Clojure — hotel-scoring-service

## Przegląd

`hotel-scoring-service` to autonomiczny mikroserwis napisany w **Clojure 1.12**, działający na porcie **3001**. Jego jedynym zadaniem jest ocenianie i sortowanie listy hoteli na podstawie wielokryterialnego algorytmu scoringowego. Logika jest w całości funkcyjna — żadna funkcja nie mutuje stanu, a wszystkie dane przepływają przez czyste transformacje.

Mikroserwis jest wywoływany przez backend Node.js (`server/`) jako część endpointu `GET /api/recommendations`. Klient React nigdy nie komunikuje się z nim bezpośrednio.

---

## Architektura

```
clojure-service/hotel-scoring-service/
├── src/hotel_scoring_service/
│   ├── core.clj      ← serwer HTTP (Ring + Compojure), routing, konfiguracja middleware
│   └── scoring.clj   ← silnik scoringowy (czysto funkcyjny, brak I/O)
├── test/hotel_scoring_service/
│   └── scoring_test.clj  ← testy jednostkowe (3 testy, 6 asercji)
└── project.clj       ← zależności Leiningen
```

**Podział odpowiedzialności:**
- `core.clj` — przyjmuje HTTP, parsuje JSON, przekazuje dane do `scoring.clj`, serializuje odpowiedź
- `scoring.clj` — czysta logika biznesowa; nie wie nic o HTTP, bazach danych ani sieci

---

## Endpointy REST

### `GET /health`

Health check mikroserwisu.

**Odpowiedź (200):**
```json
{
  "status": "OK",
  "service": "hotel-scoring",
  "version": "0.1.0"
}
```

---

### `POST /api/score`

Główny endpoint — przyjmuje listę hoteli i preferencje użytkownika, zwraca posortowaną listę z wynikami.

**Request body:**
```json
{
  "hotels": [
    {
      "id": 1,
      "stars": 5,
      "min-price": 500.0,
      "amenities": ["WiFi", "Basen"],
      "reservations-count": 20,
      "city-id": 1
    }
  ],
  "preferences": {
    "preferred-amenities": ["WiFi", "Basen"],
    "user-cities": [1],
    "weights": {
      "stars": 0.25,
      "price": 0.25,
      "amenities": 0.20,
      "popularity": 0.15,
      "history": 0.15
    }
  },
  "topN": 5
}
```

> **Uwaga dot. kluczy JSON:** mikroserwis używa middleware `wrap-json-body {:keywords? true}`, który konwertuje klucze JSON na keyword-y Clojure. Dlatego klucze muszą używać myślników (`min-price`, `city-id`, `reservations-count`), a nie camelCase.

**Pola `preferences` — wszystkie opcjonalne:**
| Pole | Typ | Opis |
|---|---|---|
| `preferred-amenities` | `string[]` | Udogodnienia preferowane przez użytkownika |
| `user-cities` | `number[]` | ID miast, w których użytkownik wcześniej rezerwował |
| `weights` | `object` | Niestandardowe wagi kryteriów (patrz sekcja Algorytm) |

**Odpowiedź (200):**
```json
{
  "recommendations": [
    {
      "id": 1,
      "stars": 5,
      "min-price": 500.0,
      "amenities": ["WiFi", "Basen"],
      "reservations-count": 20,
      "city-id": 1,
      "score": 0.8125
    }
  ],
  "total": 15,
  "returned": 5
}
```

**Błędy:**
| Kod | Sytuacja |
|---|---|
| `400` | Brak lub pusta lista `hotels` w body |
| `404` | Endpoint nie istnieje |

---

## Algorytm scoringowy

Każdy hotel otrzymuje wynik `score ∈ [0.0, 1.0]` będący ważoną sumą 5 kryteriów.

### Kryteria i wagi domyślne

| Kryterium | Waga domyślna | Funkcja |
|---|---|---|
| Gwiazdki (`stars`) | **0.25** | `score-by-stars` |
| Cena (`price`) | **0.25** | `score-by-price` |
| Udogodnienia (`amenities`) | **0.20** | `score-by-amenities` |
| Popularność (`popularity`) | **0.15** | `score-by-popularity` |
| Historia użytkownika (`history`) | **0.15** | `score-by-user-history` |

Suma wag = **1.0**. Wagi mogą być nadpisane przez pole `weights` w request body.

### Opis funkcji scoringowych

**`score-by-stars`** — normalizacja liniowa:
```clojure
(/ (double (:stars hotel)) 5.0)
; Hotel 5★ → 1.0, Hotel 3★ → 0.6, Hotel 1★ → 0.2
```

**`score-by-price`** — odwrócona normalizacja (niższa cena = lepszy wynik):
```clojure
(- 1.0 (/ (- min-price min-of-all) (- max-of-all min-of-all)))
; Najtańszy hotel → 1.0, najdroższy → 0.0
; Jeśli wszystkie ceny równe → 1.0 dla wszystkich
```

**`score-by-amenities`** — indeks Jaccarda między udogodnieniami hotelu a preferencjami:
```clojure
(/ (count intersection) (count union))
; Pełne pokrycie → 1.0, brak wspólnych → 0.0
; Brak preferencji → 0.5 (wynik neutralny)
```

**`score-by-popularity`** — znormalizowana liczba rezerwacji:
```clojure
(/ (double reservations-count) max-reservations)
; Hotel z największą liczbą rezerwacji → 1.0
```

**`score-by-user-history`** — bonus za znajome miasto:
```clojure
(if (contains? (set user-cities) (:city-id hotel)) 1.0 0.0)
; Miasto z historii rezerwacji → 1.0, inne → 0.0
```

### Funkcja łącząca — `weighted-score`

Funkcja wyższego rzędu przyjmująca mapę funkcji scoringowych i mapę wag:
```clojure
(defn weighted-score [score-fns weights]
  (reduce-kv
    (fn [acc k f] (+ acc (* (get weights k 0) (f))))
    0.0
    score-fns))
```
Kryteria są traktowane jako dane (klucze mapy), nie jako hardkodowane if-y. Dodanie nowego kryterium wymaga tylko dopisania jednego wpisu do mapy.

---

## Pipeline przetwarzania — funkcja `recommend`

```
hotels (lista)
  │
  ├─ aggregate-stats    ← reduce: min/max ceny, max popularności (jedno przejście)
  │
  ├─ map score-hotel    ← oblicza :score dla każdego hotelu
  │
  ├─ filter pos?        ← usuwa hotele z wynikiem ≤ 0
  │
  ├─ sort-by-score-tail-rec  ← sortowanie malejąco (loop/recur, brak mutacji)
  │
  └─ take top-n         ← przycina do żądanej liczby
```

---

## Diagram przepływu — integracja z Node.js

```
┌─────────────────────────────────┐
│  Frontend React (port 5173)     │
│ GET /api/recommendations?limit=6│
└──────────────┬──────────────────┘
               │ proxy Vite → localhost:3000
               ▼
┌─────────────────────────────────┐
│  Node.js / Express (port 3000)  │
│  recommendationController.ts    │
│                                 │
│  1. Pobiera hotele z Prisma     │
│     (SQL Server 2025)           │
│  2. Buduje preferencje użytk.   │
│     (z historii rezerwacji)     │
│  3. POST /api/score  ──────────►│
└─────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  Clojure (port 3001)            │
│  core.clj  →  scoring.clj       │
│                                 │
│  map → filter → sort → take     │
│  Zwraca: hotels + :score        │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  Node.js — recommendationService│
│  Wzbogaca wyniki o:             │
│  - pełne dane miasta            │
│  - zdjęcia                      │
│  - udogodnienia                 │
│Ustawia: personalized, hasHistory│
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  Frontend                       │
│  { recommendations,             │
│    personalized: true/false,    │
│    hasHistory: true/false }     │
└─────────────────────────────────┘
```

**Personalizacja:**
- Niezalogowany → `personalized: false`, `hasHistory: false` — ogólne rekomendacje
- Zalogowany bez historii → `personalized: false`, `hasHistory: false`
- Zalogowany z rezerwacjami → `personalized: true`, `hasHistory: true` — preferencje z historii

**Graceful degradation:** jeśli Clojure nie działa, Node.js zwraca `503` z pustą listą zamiast crashować. Frontend wyświetla komunikat „Brak rekomendacji".

---

## Testy jednostkowe

```
lein test
```

Plik: `test/hotel_scoring_service/scoring_test.clj`

| Test | Asercje | Co sprawdza |
|---|---|---|
| `test-score-by-stars` | 2 | Hotel 5★ → 1.0, Hotel 3★ → 0.6 |
| `test-score-by-amenities` | 2 | Pełne dopasowanie → 1.0, brak → 0.0 |
| `test-recommend` | 2 | Pipeline zwraca top-3, Hotel A (5★, Basen+WiFi, miasto 1) jest pierwszy |

---

## Instrukcja uruchomienia

### Wymagania
- Java JDK 21+ (Adoptium Temurin)
- Leiningen 2.12+

### Serwer deweloperski
```bash
cd clojure-service/hotel-scoring-service
lein run
# Serwer dostępny pod: http://localhost:3001
# Health check: http://localhost:3001/health
```

### Uruchomienie testów
```bash
cd clojure-service/hotel-scoring-service
lein test
# Expected: 3 tests, 6 assertions, 0 failures
```

### Budowanie standalone JAR
```bash
cd clojure-service/hotel-scoring-service
lein uberjar
# Wynik: target/uberjar/hotel-scoring-service-0.1.0-standalone.jar
java -jar target/uberjar/hotel-scoring-service-0.1.0-standalone.jar
```

### Manualny test (curl)
```bash
curl -X POST http://localhost:3001/api/score \
  -H "Content-Type: application/json" \
  -d '{
    "hotels": [
      {"id":1,"stars":5,"min-price":500.0,"amenities":["WiFi","Basen"],"reservations-count":20,"city-id":1},
      {"id":2,"stars":3,"min-price":200.0,"amenities":["WiFi"],"reservations-count":5,"city-id":2}
    ],
    "preferences": {"preferred-amenities":["WiFi","Basen"],"user-cities":[1]},
    "topN": 2
  }'
```

---

## Znane ostrzeżenia

**SLF4J warning przy starcie:**
```
SLF4J: No SLF4J providers were found.
SLF4J: Defaulting to no-operation (NOP) logger implementation
```
To ostrzeżenie biblioteki logowania — aplikacja działa normalnie. Nie jest to błąd.

**Zależności Leiningen (project.clj):**
```clojure
[org.clojure/clojure "1.12.0"]
[ring/ring-core "1.12.2"]
[ring/ring-jetty-adapter "1.12.2"]
[ring/ring-json "0.5.1"]
[ring-cors "0.1.13"]
[compojure "1.7.1"]
[cheshire "5.13.0"]
```
