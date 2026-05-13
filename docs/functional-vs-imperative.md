# Programowanie funkcyjne vs imperatywne — porównanie na przykładach z projektu HotelBook

W projekcie HotelBook współistnieją dwa paradygmaty programowania: **imperatywny** (TypeScript/Node.js) i **funkcyjny** (Clojure). Poniższe porównania używają rzeczywistego kodu z projektu, nie przykładów podręcznikowych.

---

## 1. Niemutowalność danych

### Problem: posortowanie hoteli malejąco po wyniku `score`

**TypeScript — podejście imperatywne** (hipotetyczny odpowiednik):
```typescript
// Array.sort() mutuje oryginalną tablicę IN-PLACE
function sortHotels(hotels: ScoredHotel[]): ScoredHotel[] {
  hotels.sort((a, b) => b.score - a.score); // ← mutacja! hotels jest zmieniony
  return hotels;
}

const myHotels = [hotelA, hotelB, hotelC];
const sorted = sortHotels(myHotels);
// myHotels i sorted to teraz TEN SAM obiekt — oryginał utracony
```

**Clojure — podejście funkcyjne** (`scoring.clj`, funkcja `sort-by-score-tail-rec`):
```clojure
(defn- insert-sorted
  [sorted-list h]
  (loop [acc [] remaining sorted-list]
    (cond
      (empty? remaining)                         (conj acc h)
      (> (:score h) (:score (first remaining)))  (into (conj acc h) remaining)
      :else                                      (recur (conj acc (first remaining))
                                                        (rest remaining)))))

(defn sort-by-score-tail-rec
  [hotels]
  (loop [sorted [] remaining hotels]
    (if (empty? remaining)
      sorted
      (recur (insert-sorted sorted (first remaining))
             (rest remaining)))))
```

`hotels` przekazany do funkcji **nigdy nie jest modyfikowany**. Każde wywołanie `conj`/`into` tworzy nową strukturę danych. Po zakończeniu funkcji oryginalna lista `hotels` jest niezmieniona.

**Konsekwencja praktyczna:** w kodzie Clojure nie ma możliwości przypadkowego nadpisania danych, które ktoś inny jeszcze przetwarza. W TypeScript `Array.sort()` bez kopiowania to potencjalny bug.

---

## 2. Funkcje wyższego rzędu

### Problem: obliczenie ważonej sumy wielu kryteriów

**TypeScript — podejście imperatywne** (hipotetyczny odpowiednik):
```typescript
function calculateScore(hotel: Hotel, weights: Weights): number {
  let score = 0;
  // Każde kryterium hardkodowane osobno:
  score += weights.stars     * scoreByStars(hotel);
  score += weights.price     * scoreByPrice(hotel, minPrice, maxPrice);
  score += weights.amenities * scoreByAmenities(hotel, preferredAmenities);
  score += weights.popularity * scoreByPopularity(hotel, maxReservations);
  score += weights.history   * scoreByHistory(hotel, userCities);
  return score;
}
// Dodanie nowego kryterium = zmiana kodu funkcji
```

**Clojure — podejście funkcyjne** (`scoring.clj`, funkcja `weighted-score`):
```clojure
(defn weighted-score
  "Funkcja wyższego rzędu — przyjmuje mapę {kryterium → fn} i mapę wag."
  [score-fns weights]
  (reduce-kv
    (fn [acc k f]
      (+ acc (* (get weights k 0) (f))))
    0.0
    score-fns))

;; Wywołanie w score-hotel:
(let [fns {:stars      #(score-by-stars hotel)
           :price      #(score-by-price hotel min max)
           :amenities  #(score-by-amenities hotel preferred-amenities)
           :popularity #(score-by-popularity hotel max-res)
           :history    #(score-by-user-history hotel user-cities)}]
  (weighted-score fns (or weights default-weights)))
```

`weighted-score` **nie wie nic o konkretnych kryteriach** — przyjmuje je jako dane (mapa funkcji). Dodanie szóstego kryterium wymaga tylko dopisania jednego wpisu do mapy `fns` i jednej wagi. Sama funkcja `weighted-score` pozostaje niezmieniona.

`reduce-kv` iteruje po mapie akumulując wynik — to jest funkcja wyższego rzędu: przyjmuje jako argument anonimową funkcję `(fn [acc k f] ...)`.

---

## 3. Pipeline map / filter / reduce

### Problem: wybranie top-N najlepszych hoteli z całej listy

**TypeScript — podejście imperatywne** (hipotetyczny odpowiednik):
```typescript
function recommend(hotels: Hotel[], preferences: Preferences, topN: number) {
  const stats = { minPrice: Infinity, maxPrice: 0, maxRes: 0 };

  // Pętla 1: zbieranie statystyk
  for (const h of hotels) {
    if (h.minPrice < stats.minPrice) stats.minPrice = h.minPrice;
    if (h.minPrice > stats.maxPrice) stats.maxPrice = h.minPrice;
    if (h.reservationsCount > stats.maxRes) stats.maxRes = h.reservationsCount;
  }

  // Pętla 2: scoring
  const scored: ScoredHotel[] = [];
  for (const h of hotels) {
    const score = calculateScore(h, preferences, stats);
    if (score > 0) scored.push({ ...h, score }); // mutacja tablicy scored
  }

  // Pętla 3: sortowanie + cięcie
  scored.sort((a, b) => b.score - a.score); // mutacja in-place
  return scored.slice(0, topN);
}
```

**Clojure — podejście funkcyjne** (`scoring.clj`, funkcja `recommend`):
```clojure
(defn recommend
  [hotels preferences top-n]
  (let [stats  (aggregate-stats hotels)         ;; reduce: min/max w jednym przejściu
        scored (map #(score-hotel % preferences stats) hotels)  ;; MAP
        valid  (filter #(pos? (:score %)) scored)               ;; FILTER
        sorted (sort-by-score-tail-rec valid)]                  ;; REKURENCJA
    (take top-n sorted)))                                       ;; TAKE
```

Cztery transformacje tworzą czytelny **pipeline** — każda przyjmuje kolekcję i zwraca kolekcję. Nie ma zmiennych tymczasowych ani mutacji. Nazwy `scored`, `valid`, `sorted` to wiązania niemutowalne (`let`), nie zmienne.

`aggregate-stats` używa `reduce` do zebrania statystyk w jednym przejściu zamiast trzech osobnych pętli:
```clojure
(defn- aggregate-stats [hotels]
  (reduce
    (fn [acc h]
      (-> acc
          (update :min-price min (:min-price h))
          (update :max-price max (:min-price h))
          (update :max-res   max (:reservations-count h))))
    {:min-price Double/MAX_VALUE :max-price 0.0 :max-res 0}
    hotels))
```

---

## 4. Rekurencja ogonowa vs pętla iteracyjna

### Problem: sortowanie przez wstawianie (insertion sort) bez mutacji

**TypeScript — podejście imperatywne** (hipotetyczny odpowiednik):
```typescript
function insertionSort(hotels: ScoredHotel[]): ScoredHotel[] {
  const sorted: ScoredHotel[] = [];
  for (const hotel of hotels) {       // ← zmienna iteracyjna
    let inserted = false;
    for (let i = 0; i < sorted.length; i++) {  // ← indeks i mutowalny
      if (hotel.score > sorted[i].score) {
        sorted.splice(i, 0, hotel);   // ← mutacja tablicy sorted
        inserted = true;
        break;
      }
    }
    if (!inserted) sorted.push(hotel); // ← mutacja tablicy sorted
  }
  return sorted;
}
```

**Clojure — rekurencja ogonowa** (`scoring.clj`, `sort-by-score-tail-rec` + `insert-sorted`):
```clojure
(defn- insert-sorted
  [sorted-list h]
  (loop [acc [] remaining sorted-list]   ;; ← acc i remaining to nowe wiązania, nie zmienne
    (cond
      (empty? remaining)
        (conj acc h)
      (> (:score h) (:score (first remaining)))
        (into (conj acc h) remaining)
      :else
        (recur (conj acc (first remaining))   ;; ← recur zamiast mutacji
               (rest remaining)))))           ;; ← tail call → JVM nie alokuje ramki stosu

(defn sort-by-score-tail-rec [hotels]
  (loop [sorted [] remaining hotels]
    (if (empty? remaining)
      sorted
      (recur (insert-sorted sorted (first remaining))
             (rest remaining)))))
```

Kluczowe różnice:
- `loop/recur` to rekurencja ogonowa zoptymalizowana przez JVM — nie rośnie stos wywołań nawet dla dużych list
- `acc` i `remaining` w każdej iteracji to **nowe wiązania**, nie mutowane zmienne
- `conj` zwraca nowy wektor zamiast modyfikować istniejący

---

## Porównanie zbiorcze

| Aspekt | TypeScript (imperatywny) | Clojure (funkcyjny) |
|---|---|---|
| **Stan danych** | Mutowalny (var, let, Array.sort) | Niemutowalny (all values immutable) |
| **Iteracja** | Pętle for/while z indeksami | map, filter, reduce, loop/recur |
| **Abstrakcja** | Funkcje operują na konkretnych typach | Funkcje wyższego rzędu operują na funkcjach |
| **Efekty uboczne** | Możliwe wszędzie | Separowane od logiki (tylko w core.clj) |
| **Testowanie** | Wymaga mockowania stanu | Czyste funkcje — wystarczą wartości wejścia/wyjścia |
| **Czytelność** | Jasny przepływ sterowania | Deklaratywny — opisuje CO, nie JAK |
| **Bezpieczeństwo wątkowe** | Wymaga synchronizacji | Niemutowalne struktury → brak wyścigów |

---

## Kiedy który paradygmat?

**Imperatywny (TypeScript) sprawdza się gdy:**
- Priorytetem jest wydajność z mutacją in-place (np. sortowanie dużych tablic)
- Kod musi integrować się z bibliotekami OOP
- Logika dotyczy przepływu I/O: HTTP, baza danych, system plików
- Zespół ma doświadczenie w językach C-family

**Funkcyjny (Clojure) sprawdza się gdy:**
- Logika biznesowa jest złożona i musi być łatwo testowalna
- Dane przepływają przez wiele transformacji (pipeline)
- Wymagana jest bezpieczeństwo wątkowe bez blokad
- Algorytm można wyrazić jako kompozycję małych, czystych funkcji

W projekcie HotelBook oba paradygmaty współpracują: Node.js obsługuje I/O i integrację, Clojure zajmuje się czystą logiką scoringową. To przykład architektury poliglotycznej, gdzie każdy język jest użyty do zadania, w którym się wyróżnia.
