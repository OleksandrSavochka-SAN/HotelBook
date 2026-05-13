# HotelBook — Pełne podsumowanie projektu (po Etapie 5)

---

## O projekcie

**Nazwa:** HotelBook — uproszczona wersja serwisu Booking.com  
**Przedmiot:** Języki i paradygmaty programowania + Programowanie funkcyjne (dwa przedmioty, jeden projekt)  
**Realizacja:** 1 student  
**Termin oddania:** 10 maja 2026  
**System operacyjny:** Windows 11  
**IDE:** Visual Studio Code  
**Lokalizacja projektu:** `D:\Visual_Studio_Code_LAB\JiPP\Projekt_LAB\HotelBook\`

---

## Zainstalowane oprogramowanie

| Narzędzie | Wersja |
|---|---|
| Node.js | v22.16.0 |
| Git | 2.45.1 |
| Java (Adoptium Temurin) | JDK 21.0.10 LTS |
| SQL Server | 2025 Developer Edition (RTM 17.0.1000.7) |
| SSMS | 22.4.1 |
| Leiningen | 2.12.0 |
| VS Code | zainstalowany |
| Prisma | 5.22.0 (rozszerzenie VS Code też 5.22.0) |

---

## Stos technologiczny

| Warstwa | Technologia |
|---|---|
| Frontend | React 19 + TypeScript + Vite 8 |
| Stylowanie | Tailwind CSS 4 (@tailwindcss/vite) |
| Routing | react-router-dom (latest) |
| HTTP Client | axios |
| Ikony | lucide-react |
| Wykresy | Recharts |
| PDF | jsPDF |
| CSV | Papaparse |
| Backend | Node.js + Express 5 + TypeScript |
| ORM | Prisma 5.22.0 (driver SQL Server) |
| Baza danych | SQL Server 2025 Developer Edition |
| Autoryzacja | JWT (jsonwebtoken) + bcryptjs |
| E-mail | Nodemailer + Ethereal (testowy SMTP) |
| Scheduler | node-cron (przypomnienia 24h przed check-in) |
| Mikroserwis | Clojure 1.12 + Ring 1.12 + Compojure 1.7 + Cheshire 5.13 |

---

## Uruchomienie projektu (3 terminale)

```bash
# Terminal 1 — Mikroserwis Clojure (port 3001)
cd clojure-service/hotel-scoring-service
lein run

# Terminal 2 — Backend Node.js (port 3000)
cd server
npm run dev

# Terminal 3 — Frontend Vite (port 5173)
cd client
npm run dev
```

Health check: `http://localhost:3000/api/health` i `http://localhost:3001/health`

---

## Konta testowe

| Rola | E-mail | Hasło | Portfel |
|---|---|---|---|
| Admin | `admin@hotelbook.pl` | `Admin123!` | 5000 PLN |
| Gość | `guest@hotelbook.pl` | `Guest123!` | 2000 PLN |
| Gość | `marek@hotelbook.pl` | `Guest123!` | 1500 PLN |

**Uwaga:** hasło gościa `guest@hotelbook.pl` mogło zostać zmienione podczas testowania Etapu 4 (zmiana hasła). W razie problemów — zresetować seed: `cd server && npx prisma db seed`

---

## Struktura projektu (po Etapie 5)

```
D:\Visual_Studio_Code_LAB\JiPP\Projekt_LAB\HotelBook\
├── client/                              ← Frontend (React 19 + Vite 8 + TypeScript)
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminLayout.tsx              ← layout panelu admina z sidebar nawigacją
│   │   │   ├── AdminRoute.tsx               ← guard — wymaga roli ADMIN
│   │   │   ├── AvailabilityCalendar.tsx     ← kalendarz dostępności pokoi (widok miesięczny)
│   │   │   ├── HotelCard.tsx                ← karta hotelu na liście wyników (układ poziomy)
│   │   │   ├── Navbar.tsx                   ← nawigacja górna (logo, user, portfel, linki, Admin)
│   │   │   ├── ProtectedRoute.tsx           ← guard — przekierowuje niezalogowanych na /login
│   │   │   └── StarRating.tsx               ← wyświetlanie gwiazdek hotelu (★★★☆☆)
│   │   ├── context/
│   │   │   └── AuthContext.tsx              ← kontekst autentykacji (login, register, logout, refreshUser, updateUserLocally, isAdmin)
│   │   ├── hooks/                           (pusty — do wykorzystania)
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   ├── AdminDashboardPage.tsx   ← dashboard ze statystykami i 4 wykresami Recharts
│   │   │   │   ├── AdminHotelFormPage.tsx   ← formularz dodawania/edycji hotelu + sekcja pokoi
│   │   │   │   ├── AdminHotelsPage.tsx      ← lista hoteli z CRUD (tabela, status, edycja)
│   │   │   │   └── AdminReservationsPage.tsx← wszystkie rezerwacje z filtrowaniem i paginacją
│   │   │   ├── BookingPage.tsx              ← proces rezerwacji (podsumowanie, daty, płatność)
│   │   │   ├── HomePage.tsx                 ← strona główna: wyszukiwarka + kafelki miast + sekcja rekomendacji Clojure
│   │   │   ├── HotelDetailPage.tsx          ← strona hotelu (galeria, opis, pokoje, kalendarz)
│   │   │   ├── HotelListPage.tsx            ← wyniki wyszukiwania z filtrami bocznymi i sortowaniem
│   │   │   ├── LoginPage.tsx                ← formularz logowania
│   │   │   ├── ProfilePage.tsx              ← profil + portfel + edycja danych + zmiana hasła
│   │   │   ├── RegisterPage.tsx             ← formularz rejestracji
│   │   │   ├── ReservationDetailPage.tsx    ← szczegóły rezerwacji + anulowanie + voucher PDF
│   │   │   └── ReservationsPage.tsx         ← historia rezerwacji + eksport CSV
│   │   ├── services/
│   │   │   ├── api.ts                       ← konfiguracja axios z interceptorami (token, 401)
│   │   │   └── exportService.ts             ← generowanie PDF (voucher) i CSV (historia)
│   │   ├── types/
│   │   │   ├── admin.ts                     ← typy AdminStats, AdminReservation
│   │   │   ├── auth.ts                      ← typy User, LoginRequest, RegisterRequest
│   │   │   ├── hotel.ts                     ← typy City, Amenity, Room, HotelListItem, HotelDetail itd.
│   │   │   └── reservation.ts               ← typ Reservation
│   │   ├── App.tsx                          ← routing (14 route'ów)
│   │   ├── index.css                        ← import Tailwind CSS
│   │   └── main.tsx
│   ├── vite.config.ts                       ← proxy /api → localhost:3000
│   └── package.json
├── server/                              ← Backend (Node.js + Express 5 + TypeScript)
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 20260407142217_init/
│   │   │   └── 20260412202358_add_reminder_sent/
│   │   ├── schema.prisma                    ← schemat bazy (8 modeli + pole reminderSent)
│   │   ├── seed.ts                          ← dane testowe
│   │   └── tsconfig.json
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── adminController.ts           ← CRUD hoteli/pokoi + stats + getAllReservations + getAllAmenities
│   │   │   ├── authController.ts            ← register, login, getProfile
│   │   │   ├── cityController.ts            ← getAllCities
│   │   │   ├── hotelController.ts           ← getAll, getById, getRooms
│   │   │   ├── recommendationController.ts  ← getTopRecommendations (proxy do Clojure) ← ETAP 5
│   │   │   ├── reservationController.ts     ← create, getAll, getById, cancel
│   │   │   └── userController.ts            ← topUpWallet, updateProfile, changePassword
│   │   ├── middleware/
│   │   │   └── auth.ts                      ← authenticate, requireAdmin, optionalAuth ← ETAP 5
│   │   ├── routes/
│   │   │   ├── admin.ts                     ← endpointy admina
│   │   │   ├── auth.ts                      ← rejestracja, logowanie, profil
│   │   │   ├── cities.ts                    ← lista miast
│   │   │   ├── hotels.ts                    ← hotele publiczne
│   │   │   ├── recommendations.ts           ← GET /api/recommendations (optionalAuth) ← ETAP 5
│   │   │   ├── reservations.ts              ← rezerwacje
│   │   │   └── user.ts                      ← portfel, profil, hasło
│   │   ├── services/
│   │   │   ├── authService.ts               ← logika autentykacji (bcrypt, JWT)
│   │   │   ├── emailService.ts              ← Nodemailer + Ethereal, szablony e-mail
│   │   │   ├── recommendationService.ts     ← pobieranie hoteli → Clojure scoring → wzbogacenie ← ETAP 5
│   │   │   ├── reservationService.ts        ← logika rezerwacji, walidacja, transakcje Prisma
│   │   │   └── schedulerService.ts          ← cron job — przypomnienia 24h przed check-in
│   │   ├── types/
│   │   │   └── auth.ts
│   │   ├── utils/
│   │   │   ├── constants.ts
│   │   │   └── prisma.ts
│   │   ├── app.ts                           ← Express app + route /api/recommendations ← ETAP 5
│   │   └── server.ts                        ← uruchomienie serwera + e-mail + scheduler
│   ├── .env                                 ← DATABASE_URL, JWT_SECRET, PORT, SCORING_SERVICE_URL
│   ├── test.http                            ← testy REST Client
│   ├── package.json
│   └── tsconfig.json
├── clojure-service/                     ← Mikroserwis Clojure (Etap 5)
│   └── hotel-scoring-service/
│       ├── src/hotel_scoring_service/
│       │   ├── core.clj                     ← serwer Ring+Compojure, POST /api/score, GET /health
│       │   └── scoring.clj                  ← silnik scoringowy (map/filter/reduce, rekurencja ogonowa)
│       ├── test/hotel_scoring_service/
│       │   └── scoring_test.clj             ← testy jednostkowe (3 testy, 6 asercji)
│       ├── project.clj                      ← zależności Leiningen
│       └── test-score.json                  ← dane testowe do manualnego testu curl
├── docs/                                (pusty — dokumentacja do napisania)
├── .gitignore
├── bundle_docs.py
├── package.json
└── README.md
```

---

## Pakiety npm

### Backend (server/package.json):
**dependencies:** `@prisma/client`, `axios`, `bcryptjs`, `cors`, `dotenv`, `express`, `jsonwebtoken`, `node-cron`, `nodemailer`, `prisma`  
**devDependencies:** `@types/bcryptjs`, `@types/cors`, `@types/express`, `@types/jsonwebtoken`, `@types/node`, `@types/node-cron`, `@types/nodemailer`, `ts-node`, `tsx`, `typescript`

### Frontend (client/package.json + root package.json):
**dependencies:** `axios`, `lucide-react`, `react-router-dom`, `recharts`, `jspdf`, `papaparse`  
**devDependencies:** `@tailwindcss/vite`, `@types/papaparse`, `@types/react-router-dom`, `tailwindcss`

### Clojure (project.clj):
`org.clojure/clojure 1.12.0`, `ring/ring-core 1.12.2`, `ring/ring-jetty-adapter 1.12.2`, `ring/ring-json 0.5.1`, `ring-cors 0.1.13`, `compojure 1.7.1`, `cheshire 5.13.0`

---

## Baza danych — schemat Prisma (8 modeli)

**User** — id, email, password, firstName, lastName, role (GUEST/ADMIN), walletBalance, createdAt  
**City** — id, name, country  
**Hotel** — id, name, description, address, stars, status (ACTIVE/UNAVAILABLE), cityId  
**Amenity** — id, name, icon  
**HotelAmenity** — hotelId, amenityId (tabela łącząca many-to-many)  
**HotelPhoto** — id, url, altText, orderNum, hotelId  
**Room** — id, type (SINGLE/DOUBLE/APARTMENT), description, pricePerNight, capacity, maxStay, roomNumber, hotelId  
**Reservation** — id, checkIn, checkOut, totalPrice, status (PENDING/CONFIRMED/COMPLETED/CANCELLED), reservationCode, reminderSent, userId, roomId

**Dane testowe (seed):** 3 użytkowników, 5 miast, 8 udogodnień, 15 hoteli, 45 pokoi, 3 rezerwacje.

---

## Pełna lista endpointów API (po Etapie 5)

### Publiczne (bez autoryzacji):

| Metoda | Ścieżka | Opis |
|---|---|---|
| GET | `/api/health` | Health check + status bazy |
| POST | `/api/auth/register` | Rejestracja użytkownika |
| POST | `/api/auth/login` | Logowanie (zwraca JWT) |
| GET | `/api/cities` | Lista miast |
| GET | `/api/hotels` | Lista hoteli z filtrami (tylko ACTIVE) |
| GET | `/api/hotels/:id` | Szczegóły hotelu |
| GET | `/api/hotels/:id/rooms` | Pokoje hotelu z dostępnością |
| GET | `/api/recommendations` | Rekomendacje hoteli (optionalAuth — personalizacja dla zalogowanych) ← ETAP 5 |

### Wymagające zalogowania (token JWT):

| Metoda | Ścieżka | Opis |
|---|---|---|
| GET | `/api/auth/profile` | Profil zalogowanego użytkownika |
| POST | `/api/reservations` | Utwórz rezerwację |
| GET | `/api/reservations` | Historia rezerwacji użytkownika |
| GET | `/api/reservations/:id` | Szczegóły rezerwacji |
| PATCH | `/api/reservations/:id/cancel` | Anuluj rezerwację |
| PATCH | `/api/user/wallet` | Doładuj portfel |
| PUT | `/api/user/profile` | Edycja imienia/nazwiska |
| PATCH | `/api/user/password` | Zmiana hasła |

### Wymagające roli ADMIN:

| Metoda | Ścieżka | Opis |
|---|---|---|
| GET | `/api/admin/stats` | Statystyki dashboardu |
| GET | `/api/admin/reservations` | Lista wszystkich rezerwacji (z paginacją) |
| GET | `/api/admin/hotels` | Lista WSZYSTKICH hoteli (każdy status) |
| GET | `/api/admin/hotels/:id` | Szczegóły hotelu (każdy status) |
| GET | `/api/admin/amenities` | Lista udogodnień |
| POST | `/api/admin/hotels` | Dodaj hotel |
| PUT | `/api/admin/hotels/:id` | Edytuj hotel |
| PATCH | `/api/admin/hotels/:id/status` | Zmień status hotelu |
| POST | `/api/admin/hotels/:id/rooms` | Dodaj pokój |
| PUT | `/api/admin/rooms/:id` | Edytuj pokój |

### Mikroserwis Clojure (port 3001):

| Metoda | Ścieżka | Opis |
|---|---|---|
| GET | `/health` | Health check mikroserwisu |
| POST | `/api/score` | Scoring hoteli — przyjmuje listę hoteli i preferencje, zwraca posortowane z wynikami |

---

## Routing frontendowy (po Etapie 5)

| Ścieżka | Komponent | Auth | Opis |
|---|---|---|---|
| `/` | HomePage | nie | Strona główna: wyszukiwarka + kafelki miast + rekomendacje Clojure |
| `/login` | LoginPage | nie | Formularz logowania |
| `/register` | RegisterPage | nie | Formularz rejestracji |
| `/hotels` | HotelListPage | nie | Wyniki wyszukiwania z filtrami |
| `/hotels/:id` | HotelDetailPage | nie | Strona hotelu (galeria, pokoje, kalendarz) |
| `/booking/:roomId` | BookingPage | tak | Proces rezerwacji |
| `/profile` | ProfilePage | tak | Profil + portfel + edycja danych + zmiana hasła |
| `/reservations` | ReservationsPage | tak | Historia rezerwacji + eksport CSV |
| `/reservations/:id` | ReservationDetailPage | tak | Szczegóły rezerwacji + anulowanie + voucher PDF |
| `/admin` | AdminDashboardPage | admin | Dashboard ze statystykami i wykresami |
| `/admin/hotels` | AdminHotelsPage | admin | Lista hoteli z CRUD |
| `/admin/hotels/new` | AdminHotelFormPage | admin | Formularz dodawania hotelu |
| `/admin/hotels/:id/edit` | AdminHotelFormPage | admin | Formularz edycji hotelu |
| `/admin/reservations` | AdminReservationsPage | admin | Wszystkie rezerwacje z filtrowaniem |

---

## ETAP 1: Fundament — ZAKOŃCZONY ✅

### Co zostało zrobione:
1. **Struktura projektu** — monorepo: `client/`, `server/`, `clojure-service/`
2. **Baza danych** — SQL Server 2025, baza HotelBookDB, TCP/IP na porcie 1433
3. **Prisma** — schemat 8 modeli, migracja `20260407142217_init`, konfiguracja SQL Server driver
4. **Dane testowe (seed)** — 3 użytkowników, 5 miast, 8 udogodnień, 15 hoteli, 45 pokoi, 3 rezerwacje
5. **System autentykacji** — rejestracja, logowanie, JWT (24h), bcrypt (10 rund), middleware `authenticate` + `requireAdmin`
6. **Frontend** — React 19 + Vite 8 + Tailwind CSS 4, AuthContext z login/register/logout, 3 strony (Home, Login, Register)

### Historia commitów Etapu 1:
1. `ETAP 1.1: Inicjalizacja projektu — struktura, backend Express + TypeScript`
2. `ETAP 1.2: Prisma + schemat bazy danych + migracja + test połączenia`
3. `ETAP 1.3: Seed — dane testowe (5 miast, 15 hoteli, pokoje, rezerwacje)`
4. `ETAP 1.4: System autentykacji — rejestracja, logowanie, JWT, middleware`
5. `ETAP 1.5: Frontend — React + Vite + Tailwind + routing + autentykacja`

---

## ETAP 2: Backend core — ZAKOŃCZONY ✅

### Co zostało zrobione:

**2.1 API miast** — `GET /api/cities` — lista miast posortowana alfabetycznie.

**2.2 API hoteli i pokoi z filtrami** — `GET /api/hotels` z parametrami: cityId, stars, amenities, minPrice, maxPrice, checkIn, checkOut, guests, sortBy, page, limit (tylko ACTIVE). `GET /api/hotels/:id` — szczegóły z relacjami (miasto, udogodnienia, zdjęcia, pokoje). `GET /api/hotels/:id/rooms` — pokoje z oznaczeniem dostępności.

**2.3 API rezerwacji** — `POST /api/reservations` — tworzenie (walidacja dat, maxStay, dostępność, saldo portfela, transakcja Prisma, kod rezerwacji HB-YYYY-XXXXXX, e-mail potwierdzenia). `GET /api/reservations` — historia użytkownika. `GET /api/reservations/:id` — szczegóły (walidacja właściciela). `PATCH /api/reservations/:id/cancel` — anulowanie (walidacja statusu/daty, transakcja: zmiana statusu + zwrot środków, e-mail anulowania).

**2.4 API panelu administracyjnego** — CRUD hoteli (`POST /api/admin/hotels`, `PUT /api/admin/hotels/:id`, `PATCH /api/admin/hotels/:id/status`) i pokoi (`POST /api/admin/hotels/:id/rooms`, `PUT /api/admin/rooms/:id`). Blokada zmiany statusu na UNAVAILABLE jeśli hotel ma przyszłe rezerwacje.

**2.5 API użytkownika** — `PATCH /api/user/wallet` — doładowanie portfela (walidacja: kwota > 0, max 10 000 PLN).

**2.6 Serwis e-mail** — Nodemailer + Ethereal (testowy SMTP). Szablony HTML: potwierdzenie rezerwacji, anulowanie rezerwacji. Linki do podglądu w konsoli.

### Historia commitów Etapu 2:
6. `ETAP 2: Backend core — API hoteli, rezerwacji, admin, portfel, e-mail`

---

## ETAP 3: Frontend core — ZAKOŃCZONY ✅

### Co zostało zrobione:

**3.1 Komponenty współdzielone** — Navbar (logo, dane użytkownika, saldo portfela, linki, przycisk Admin), ProtectedRoute, StarRating, HotelCard, AvailabilityCalendar (widok miesięczny, kolory: zielony/żółty/czerwony). Typy TypeScript: hotel.ts, reservation.ts, auth.ts. AuthContext rozszerzony o `refreshUser()`, `updateUserLocally()`, `isAdmin`.

**3.2 Strona główna** — formularz wyszukiwania (miasto dropdown z /api/cities, daty check-in/check-out z walidacją, liczba gości). Przycisk „Szukaj hoteli" → nawigacja do /hotels z parametrami w URL. Sekcja 5 kafelków miast.

**3.3 Wyniki wyszukiwania (/hotels)** — lista hoteli z GET /api/hotels, panel filtrów bocznych (gwiazdki, przedział cenowy, udogodnienia), sortowanie (domyślne, cena rosnąco/malejąco, gwiazdki), paginacja.

**3.4 Strona hotelu (/hotels/:id)** — nagłówek (nazwa, gwiazdki, miasto, adres), galeria z emoji placeholder, opis + udogodnienia z emoji, lista pokoi z dostępnością, kalendarz dostępności.

**3.5 Proces rezerwacji (/booking/:roomId)** — ProtectedRoute, podsumowanie hotelu/pokoju/ceny, formularz dat z walidacją, kalkulacja cena × noce, sekcja portfela z ostrzeżeniem, ekran sukcesu z kodem rezerwacji, odświeżenie salda w Navbarze.

**3.6 Widoki użytkownika** — Profil (/profile) z gradient card portfela i formularzem doładowania. Historia rezerwacji (/reservations) z kolorowymi badge statusu. Szczegóły rezerwacji (/reservations/:id) z przyciskiem anulowania.

### Historia commitów Etapu 3:
7. `ETAP 3.1: Komponenty współdzielone — Navbar, ProtectedRoute, StarRating, typy`
8. `ETAP 3.2: Strona główna z wyszukiwarką hoteli`
9. `ETAP 3.3: Strona wyników wyszukiwania z filtrami i sortowaniem`
10. `ETAP 3.4: Strona hotelu — galeria, pokoje, kalendarz dostępności`
11. `ETAP 3.5: Proces rezerwacji z wirtualną płatnością`
12. `ETAP 3.6: Profil użytkownika, portfel, historia i szczegóły rezerwacji`

---

## ETAP 4: Funkcje dodatkowe — ZAKOŃCZONY ✅

### Co zostało zrobione:

**4.1 Backend: Nowe endpointy admina** — `GET /api/admin/stats` (łączna liczba rezerwacji, przychody, liczba hoteli/pokoi/użytkowników, rezerwacje wg statusu, per miasto, trend miesięczny, top 5 hoteli). `GET /api/admin/reservations` (paginacja + filtr statusu). `GET /api/admin/hotels` (wszystkie, włącznie z UNAVAILABLE). `GET /api/admin/hotels/:id`. `GET /api/admin/amenities`.

**4.2 Backend: Edycja profilu i zmiana hasła** — `PUT /api/user/profile` (min. 2 znaki). `PATCH /api/user/password` (walidacja obecnego, min. 6 znaków nowego).

**4.3 Backend: Scheduler e-mail** — `node-cron` co godzinę (`'0 * * * *'`). Sprawdza rezerwacje CONFIRMED z check-in w ciągu 24h. Wysyła e-mail przypomnienia. Pole `reminderSent` (Boolean) zapobiega wielokrotnej wysyłce. Migracja Prisma: `20260412202358_add_reminder_sent`.

**4.4 Frontend: Admin Dashboard** — AdminRoute (guard roli ADMIN). AdminLayout z sidebar. AdminDashboardPage — 4 karty statystyk + 4 wykresy Recharts: Pie chart (rezerwacje wg statusu), Bar chart (per miasto), Line chart (trend miesięczny), Horizontal bar (top 5 hoteli).

**4.5 Frontend: Admin CRUD hoteli** — AdminHotelsPage (tabela, zmiana statusu, usuwanie). AdminHotelFormPage (formularz dodawania/edycji z checkbox-ami udogodnień).

**4.6 Frontend: Admin CRUD pokoi + rezerwacje** — Sekcja pokoi w formularzu hotelu (dodawanie, edycja inline). AdminReservationsPage — lista wszystkich rezerwacji z filtrem statusu i paginacją.

**4.7 Frontend: Eksport PDF i CSV** — `exportService.ts` z funkcjami `generateReservationPDF()` (voucher: dane hotelu, daty, pokój, cena, kod) i `exportReservationsToCSV()` (separator `;` dla polskiego Excela). `jsPDF` z `removeDiacritics()` dla polskich znaków. Przycisk „Pobierz voucher" w szczegółach rezerwacji. Przycisk „Eksportuj CSV" w historii.

**4.8 Frontend: Edycja profilu i zmiana hasła** — Rozbudowa ProfilePage o formularz edycji imienia/nazwiska i sekcję zmiany hasła (obecne + nowe + potwierdzenie).

### Historia commitów Etapu 4:
13. `ETAP 4.1: Backend — endpointy admina (statystyki, lista rezerwacji)`
14. `ETAP 4.2: Backend — edycja profilu i zmiana hasła`
15. `ETAP 4.3: Backend — scheduler e-mail przypomnienie 24h przed check-in (node-cron)`
16. `ETAP 4.4: Frontend — AdminRoute, Admin Dashboard ze statystykami i wykresami (Recharts)`
17. `ETAP 4.5: Frontend — Admin CRUD hoteli (lista, formularz dodawania/edycji, zmiana statusu)`
18. `ETAP 4.6: Frontend — Admin CRUD pokoi + lista wszystkich rezerwacji`
19. `ETAP 4.7: Frontend — eksport PDF (voucher rezerwacji) i CSV (historia rezerwacji)`
20. `ETAP 4.8: Frontend — edycja profilu i zmiana hasła`

---

## ETAP 5: Mikroserwis Clojure — ZAKOŃCZONY (bez dokumentacji) ✅

### Co zostało zrobione:

**5.1 Inicjalizacja projektu Clojure** — Leiningen (`lein new app`), Ring + Compojure jako serwer HTTP na porcie 3001, middleware JSON (ring-json) i CORS (ring-cors), health check endpoint `GET /health`.

**5.2 Silnik scoringowy** (`scoring.clj`) — czysto funkcyjny moduł bez żadnej mutacji stanu. Algorytm scoringowy z 5 kryteriami: gwiazdki (normalizacja 0–1), cena (odwrócona normalizacja — niższa = lepiej), udogodnienia (indeks Jaccarda między preferencjami użytkownika a hotelem), popularność (znormalizowana liczba rezerwacji), historia użytkownika (bonus za miasta, w których użytkownik wcześniej rezerwował). Wagi domyślne: stars 0.25, price 0.25, amenities 0.20, popularity 0.15, history 0.15.

**Programowanie funkcyjne (kluczowe elementy):**
- **Funkcje wyższego rzędu** — `weighted-score` przyjmuje mapę `{kryterium → fn}` i mapę wag, oblicza ważoną sumę przez `reduce-kv`
- **Map/filter/reduce** — pipeline: `(map score-hotel)` → `(filter pos-score)` → `sort-by-score-tail-rec`
- **Rekurencja ogonowa** — `sort-by-score-tail-rec` używa `loop/recur` (sortowanie przez wstawianie bez mutacji)
- **Niemutowalne struktury danych** — wszystkie dane to mapy i wektory Clojure, żadna funkcja nie modyfikuje stanu

**Testy jednostkowe** (`scoring_test.clj`) — 3 testy, 6 asercji: test gwiazdek, test udogodnień (pełne dopasowanie + brak dopasowania), test pełnego pipeline'u rekomendacji.

**5.3 REST API mikroserwisu** — `POST /api/score` — przyjmuje JSON z listą hoteli, preferencjami użytkownika i parametrem topN. Zwraca posortowaną listę hoteli z wynikami `score`.

**5.4 Integracja Node.js ↔ Clojure** — `recommendationService.ts` pobiera aktywne hotele z Prismy, przekształca na format Clojure (klucze z myślnikami: `min-price`, `reservations-count`, `city-id`), wysyła POST do mikroserwisu, wzbogaca wynik o pełne dane (miasto, zdjęcia, udogodnienia) i formatuje identycznie jak `/api/hotels`. Nowy middleware `optionalAuth` — nie odrzuca zapytań bez tokena, ale jeśli token jest obecny, dekoduje użytkownika. Logika personalizacji: jeśli użytkownik zalogowany i ma rezerwacje → spersonalizowane preferencje (miasta + udogodnienia z historii), jeśli nie → ogólne rekomendacje. Endpoint `GET /api/recommendations` z parametrem `limit` (domyślnie 5, max 10). Odpowiedź zawiera flagę `personalized: true/false`. Graceful degradation — jeśli Clojure nie działa, zwraca pustą listę z kodem 503 zamiast crashu.

**5.5 Frontend: Sekcja rekomendacji na stronie głównej** — `HomePage.tsx` rozbudowana o dedykowane pionowe karty rekomendacji (nie reużywanie HotelCard, który jest poziomy). Każda karta ma: zdjęcie placeholder z badge „Score: X.XX", nazwę + gwiazdki, miasto + adres, opis (line-clamp-2), do 4 udogodnień z ikoną + „+N", cenę za noc. Dynamiczny nagłówek i opis: niezalogowany/bez rezerwacji → „🏆 Popularne hotele" + „Najwyżej oceniane hotele w naszej ofercie", zalogowany z rezerwacjami → „⭐ Polecane hotele dla Ciebie" + „Rekomendacje dopasowane do Twojej historii rezerwacji". Rekomendacje pobierane ponownie przy zmianie stanu logowania (`useEffect` z zależnością od `user`). Limit: 6 hoteli w siatce 3-kolumnowej.

### Historia commitów Etapu 5:
21. `ETAP 5.1: Inicjalizacja mikroserwisu Clojure (Leiningen + Ring + Compojure)`
22. `ETAP 5.2: Silnik scoringowy Clojure — map/filter/reduce, rekurencja ogonowa, testy`
23. `ETAP 5.3: REST API mikroserwisu Clojure (POST /api/score, health)`
24. `ETAP 5.4: Integracja Node.js z Clojure — endpoint GET /api/recommendations`
25. `ETAP 5.5: Frontend — sekcja polecanych hoteli na stronie głównej`

---

## ETAP 6.2: Hierarchiczna struktura folderów zdjęć hoteli — ZAKOŃCZONY ✅

### Co zostało zrobione:
- Zmieniona organizacja zdjęć z płaskiej na hierarchiczną: `/images/hotels/{Miasto}/{NazwaHotelu}/plik.jpg`
- multer zmieniony z `diskStorage` na `memoryStorage`
- `addPhoto`: automatyczne tworzenie folderów miasto/hotel, zapis pliku przez `fs.writeFileSync`
- `updateHotel`: przenoszenie folderu przy zmianie nazwy/miasta, aktualizacja URL zdjęć w bazie danych
- `deleteHotel`: usuwanie całego folderu hotelu z dysku po usunięciu z bazy
- `deletePhoto`: działa poprawnie dla zagnieżdżonych ścieżek (bez zmian w kodzie)

---

## ETAP 6.3: Poprawki UX i logiki — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Filtrowanie hoteli przez ikonę miasta** — naprawiono błąd
gdzie kliknięcie ikony miasta wyświetlało hotele bez pokoi.
Teraz działa tak samo jak wyszukiwarka — tylko hotele z pokojami.

**Usuwanie pokoi hotelowych** — dodano możliwość usuwania
pokoi przez panel administracyjny.

**Walidacja pojemności pokoi** — naprawiono logikę formularza:
- SINGLE: max 1 osoba
- DOUBLE: max 2 osoby
- TRIPLE: max 3 osoby
- APARTMENT: max 4 osoby

**Rekomendacje Clojure** — naprawiono sekcję na stronie głównej:
- Niezalogowany: wyświetla popularne hotele
- Zalogowany: wyświetla hotele dopasowane do historii rezerwacji
- Usunięto komunikat "(Clojure silnik)" z interfejsu

**Polski datepicker** — nowy komponent PolishDatePicker.tsx
(react-datepicker + date-fns locale pl). Polskie nazwy miesięcy,
dni tygodnia od poniedziałku, format dd.MM.yyyy.
Użyty w HomePage.tsx i BookingPage.tsx.

**Naprawa sortowania po cenie** — naprawiono błąd
PrismaClientValidationError: Unknown argument '_min'.
Sortowanie hoteli po cenie rosnąco i malejąco działa poprawnie.

---

## ETAP 6.4: Poprawki kalendarza, filtrowania udogodnień i UI — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Usunięcie kont testowych z UI** — usunięto hardcoded dane logowania
(admin@hotelbook.pl / Admin123! oraz guest@hotelbook.pl / Guest123!)
z ekranu logowania. Konta nadal istnieją w bazie danych.

**Naprawa kalendarza dostępności — wyświetlanie dni** — kalendarz pokazywał
dni z poprzedniego i następnego miesiąca. Naprawiono tak, żeby wyświetlał
tylko dni bieżącego miesiąca, a puste miejsca były puste.

**Naprawa kalendarza — błąd przesunięcia daty o -1 dzień** — kliknięcie
daty 29 kwietnia zapisywało 28 kwietnia. Przyczyną był błąd strefy czasowej
przy tworzeniu obiektu Date w JavaScript (UTC vs czas lokalny).
Naprawiono tak, żeby kliknięta data była dokładnie tą datą która się zapisuje.

**Naprawa filtrowania hoteli po udogodnieniach (logika AND)** — filtrowanie
działało jako logika OR zamiast AND. Hotel bez WiFi pojawiał się
przy filtrowaniu po WiFi. Naprawiono w hotelController.ts — hotel musi mieć
WSZYSTKIE wybrane udogodnienia żeby się wyświetlić.

**Naprawa filtrowania hoteli po udogodnieniach (hardkodowane ID)** — frontend
miał hardkodowane ID udogodnień 1–8, niezgodne z faktycznymi ID w bazie danych
(SQL Server generuje ID automatycznie). Dodano publiczny endpoint
`GET /api/amenities` i frontend pobiera udogodnienia z API zamiast hardkodować.

---

## ETAP 6.5: Nawigacja i poprawki UX — ZAKOŃCZONY ✅

### Co zostało zrobione:

- Dodano przycisk „Wstecz" (navigate(-1)) w: HotelListPage, ReservationsPage, ProfilePage, AdminDashboardPage
- Naprawiono bug nawigacji w BookingPage — eliminując pętlę Wstecz → BookingPage
- Usunięto status PENDING — rezerwacje tworzone są od razu ze statusem CONFIRMED
- Usunięto filtr „Oczekująca" z panelu admina i widoków użytkownika
- Spolszczono komunikat walidacji portfela: „Kwota nie może przekraczać 10 000 PLN"
- Usunięto przyciski „Wróć do panelu" z podstron admina (zastąpione przez navigate(-1))

---

## ETAP 6.6: Paginacja, edycja pokoi, walidacja e-mail i poprawki UX — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Przycisk „Wyczyść filtry"** — dodano do HotelListPage obok „Zastosuj filtry".
Pojawia się tylko gdy aktywny jest co najmniej jeden filtr boczny. Jednym
kliknięciem czyści gwiazdki, udogodnienia i zakres cenowy oraz resetuje
paginację; kontekst wyszukiwania (miasto, daty, goście) pozostaje nienaruszony.

**Walidacja e-mail po polsku (tylko litery łacińskie)** — LoginPage i RegisterPage:
dodano `noValidate` na formularzach i własną walidację regex akceptującą wyłącznie
znaki ASCII. Polski komunikat błędu „Podaj prawidłowy adres e-mail (tylko litery
łacińskie)" zamiast komunikatu przeglądarki w języku systemu operacyjnego.

**Nowe konto z saldem 0 PLN** — zmieniono domyślną wartość `walletBalance`
z `1000.00` na `0` w schemacie Prisma. Migracja `20260501095338_wallet_default_zero`
zaktualizowała wartość domyślną kolumny w SQL Server; istniejące konta bez zmian.

**Edycja pokoi w panelu admina** — AdminHotelFormPage: przycisk „Edytuj" przy
każdym pokoju otwiera formularz inline wypełniony aktualnymi danymi (typ, numer,
cena, pojemność, opis, max pobyt). Zapisanie wywołuje istniejący endpoint
`PUT /api/admin/rooms/:id`. Jednocześnie może być otwarty tylko jeden formularz.

**Naprawa obcinania opisu w rekomendacjach** — usunięto klasę `flex-1` z elementu
`<p>` z opisem hotelu w sekcji rekomendacji na HomePage. Opis jest teraz poprawnie
obcinany wielokropkiem (`line-clamp-2`) identycznie jak w wynikach wyszukiwania.

**Paginacja hoteli w panelu admina** — AdminHotelsPage i `getAllHotels`
w adminController: 15 hoteli na stronę, numerowane przyciski pod tabelą.
Backend zwraca `{ hotels, pagination: { page, limit, total, totalPages } }`.

**Paginacja rezerwacji użytkownika** — ReservationsPage, `getAll`
w reservationController oraz `getByUserId`/`countByUserId` w reservationService:
10 rezerwacji na stronę, numerowane przyciski pod listą. Eksport CSV wykonuje
osobne zapytanie (`limit=9999`) i zawsze eksportuje całą historię rezerwacji.

---

## ETAP 6.7: Grupowanie pokoi, flow rezerwacji, walidacja gości — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Grupowanie pokoi po typie** — HotelDetailPage zamiast indywidualnych pokoi (101, 102…)
wyświetla grupy SINGLE / DOUBLE / TRIPLE / APARTMENT z licznikiem „X z Y dostępnych".
Badge kolorowy: zielony (wszystkie wolne), żółty (częściowo zajęte), czerwony (brak wolnych).
Backend `GET /api/hotels/:id/rooms` zmieniony z `Room[]` na `RoomGroup[]` — grupowanie
i liczenie wolnych pokoi po stronie serwera.

**Automatyczny wybór pokoju przez backend** — `POST /api/reservations` przyjmuje teraz
`hotelId + roomType` zamiast `roomId`. Backend automatycznie wybiera pierwszy wolny pokój
danego typu (sortowanie po numerze). Numer pokoju (np. 101) pojawia się dopiero
w ekranie potwierdzenia rezerwacji.

**Auto-numeracja pokoi w panelu admina** — przy dodawaniu pokoju numer generowany
automatycznie według serii: SINGLE→1xx, DOUBLE→2xx, TRIPLE→3xx, APARTMENT→4xx
(np. max istniejący 102 → nowy 103). Admin nie wpisuje numeru ręcznie.

**Spójny przepływ dat w URL** — `checkIn`, `checkOut`, `guests` przekazywane jako
query params przez cały flow: HomePage → HotelListPage (HotelCard) → HotelDetailPage
→ BookingPage. Daty nie giną przy przejściu między stronami.

**Inline date picker na stronie hotelu** — HotelDetailPage: jeśli daty są w URL →
wyświetla potwierdzenie „Dostępne pokoje w wybranym terminie" z opcją „Zmień daty";
jeśli brak dat → pokazuje picker z PolishDatePicker + pole gości i przycisk
„Sprawdź dostępność" (refetch pokoi z nowymi datami).

**Walidacja liczby gości** — input gości ograniczony do max 4. Jeśli `guests > room.capacity`:
na HotelDetailPage przycisk „Zarezerwuj" zastąpiony komunikatem „Za mała pojemność";
na BookingPage czerwony blok ostrzegawczy i zablokowany przycisk zatwierdzenia.
Logika jednostronna: mniej gości może rezerwować większy pokój, ale nie odwrotnie.

**Zarządzanie pokojami per typ w panelu admina** — AdminHotelFormPage: zamiast listy
indywidualnych pokoi — 4 sekcje per typ. „Edytuj typ" zmienia cenę/opis/maxStay
dla wszystkich pokoi danego typu jednocześnie (`Promise.all`). Opis pokoju wymagany
tylko przy dodawaniu pierwszego pokoju danego typu; przy kolejnych dziedziczony
automatycznie. Walidacja opisana po polsku jako inline error (nie systemowy popup
przeglądarki).

## ETAP 6.8: Persystencja filtrów admina, polskie typy pokoi, naprawa filtrowania dat i nawigacji — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Persystencja filtrów w panelu admina** — AdminHotelsPage i AdminReservationsPage:
filtry (miasto, typ pokoju, status, daty, cena itp.) oraz numer strony zapisywane
do sessionStorage. Po wejściu w edycję hotelu i powrocie strzałką „Wróć" filtry
są przywracane — nie trzeba ponownie ustawiać kryteriów.

**Polskie typy pokoi w tabeli rezerwacji (admin)** — kolumna „Pokój"
w AdminReservationsPage wyświetla teraz „Dwuosobowy #201" zamiast „DOUBLE #201".
Dodano słownik ROOM_TYPE_PL (SINGLE→Jednoosobowy, DOUBLE→Dwuosobowy,
TRIPLE→Trzyosobowy, APARTMENT→Apartament).

**Naprawa filtrowania dat — obie daty** — przy wyborze „Check-in od" i „Check-in do"
rezerwacje muszą mieścić się w pełni w oknie: checkIn >= od AND checkOut <= do.
Wcześniej filtrowano tylko checkIn, co powodowało wyświetlanie rezerwacji
z check-outem po wybranej dacie końcowej.

**Naprawa filtrowania dat — tylko data „do"** — przy wyborze wyłącznie
„Check-in do" filtrowanie odbywa się po checkOut <= do (pobyt kończy się przed tą datą),
a nie po checkIn <= do. Semantyka symetryczna: „od" dotyczy początku pobytu,
„do" dotyczy końca pobytu.

**Naprawa pętli nawigacji w szczegółach rezerwacji** — przycisk „Wróć do listy
rezerwacji" w ReservationDetailPage zmieniony z navigate('/reservations')
na navigate(-1). Poprzednia wersja pushowała nowy wpis do historii, powodując
pętlę: Wstecz → szczegóły → Wstecz → lista → Wstecz → szczegóły...

---

## ETAP 6.9: Anulowanie rezerwacji przez admina, eksport Excel, polskie nazwy pokoi, naprawa rekomendacji — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Polskie nazwy typów pokoi w „Moje rezerwacje"** — ReservationsPage.tsx: dodano
słownik ROOM_TYPE_PL (SINGLE→Jednoosobowy, DOUBLE→Dwuosobowy itd.). Widok listy
rezerwacji użytkownika wyświetla teraz „Pokój 201 (Dwuosobowy)" zamiast „Pokój 201 (DOUBLE)".

**Anulowanie rezerwacji przez administratora** — nowy endpoint
`PATCH /api/admin/reservations/:id/cancel` (middleware requireAdmin). Nowa metoda
`ReservationService.cancelByAdmin()` bez sprawdzania właściciela ani daty check-in —
admin może anulować każdą rezerwację CONFIRMED. Transakcja Prisma: zmiana statusu
na CANCELLED + zwrot środków na portfel gościa. Dedykowany e-mail do gościa z treścią
„Twoja rezerwacja została anulowana przez administratora serwisu. Środki w wysokości
X PLN zostały zwrócone na Twój portfel." W AdminReservationsPage dodano kolumnę „Akcje"
z czerwonym przyciskiem „Anuluj" widocznym wyłącznie przy rezerwacjach CONFIRMED.

**Sekcja rekomendacji — usunięcie score i nowe teksty** — usunięto badge „Score: X.XX"
z kart rekomendacji na stronie głównej (wartość 0–1 była nieczytelna dla użytkownika).
Backend zwraca teraz dodatkową flagę `hasHistory: boolean`. Trzy warianty tytułu
i podpisu sekcji: niezalogowany → „🏆 Popularne hotele" / „Nasz wybór hoteli wartych uwagi";
zalogowany bez historii → „🌟 Popularne wśród naszych gości" / „Im więcej rezerwujesz,
tym lepiej dopasujemy propozycje do Ciebie"; zalogowany z historią → „⭐ Polecane hotele
dla Ciebie" / „Rekomendacje dopasowane do Twoich preferencji" (bez zmian). Kolejność
hoteli pozostaje niezmieniona — Clojure nadal sortuje malejąco po score.

**Naprawa wyświetlania rekomendacji dla zalogowanych z historią** — błąd polegał na tym,
że recommendationController.ts nie przekazywał pola `hasHistory` do frontendu (pomijał je
w res.json). Frontend zawsze otrzymywał `undefined`, co traktował jako `false`. Naprawiono
przez dodanie `hasHistory: result.hasHistory` do odpowiedzi kontrolera.

**Eksport Excel dla administratora** — zainstalowano bibliotekę SheetJS (`xlsx`).
Dwie nowe funkcje w exportService.ts: `exportAdminHotelsExcel` (kolumny: ID, Nazwa hotelu,
Miasto, Gwiazdki, Liczba pokoi, Status) i `exportAdminReservationsExcel` (14 kolumn:
kod rezerwacji, imię i nazwisko, e-mail gościa, hotel, miasto, typ pokoju po polsku,
nr pokoju, check-in, check-out, liczba nocy, cena za noc, łączna kwota, status po polsku,
data rezerwacji). Szerokości kolumn ustawiane automatycznie. Przyciski „📥 Eksportuj Excel"
w AdminHotelsPage i AdminReservationsPage — eksportują WSZYSTKIE dane pasujące do
aktywnych filtrów (limit 9999, nie tylko bieżącą stronę), pobierają plik `.xlsx`.

---

## ETAP 6.10: Zmiana nazwy wyświetlanej pokoju — „Apartament" → „Czteroosobowy" — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Zmiana etykiety UI typu pokoju APARTMENT** — we wszystkich słownikach tłumaczeń
polskich na frontendzie (`ROOM_TYPE_PL`, `roomTypeLabels`, `roomTypeLabel`) oraz
w wyrażeniach ternary zmieniono nazwę wyświetlaną z „Apartament" na „Czteroosobowy".

Zmiany objęły 11 miejsc w 7 plikach:
- `BookingPage.tsx` — etykieta w procesie rezerwacji
- `HotelDetailPage.tsx` — etykieta grupy pokoi (jako „Pokój czteroosobowy")
- `ReservationsPage.tsx` — lista rezerwacji użytkownika
- `ReservationDetailPage.tsx` — szczegóły rezerwacji
- `AdminHotelFormPage.tsx` — formularz pokoi w panelu admina
- `AdminHotelsPage.tsx` — filtr typu pokoju (opcja select)
- `AdminReservationsPage.tsx` — słownik ROOM_TYPE_PL i filtr typu (opcja select)
- `exportService.ts` — PDF voucher, eksport CSV, eksport Excel admina

Techniczny identyfikator `APARTMENT` w typach TypeScript, walidacjach backendu,
wartościach bazy danych i schemacie Prisma pozostaje bez zmian.
Opisy pokoi w `seed.ts` (np. „Apartament Królewski") nie są zmieniane — do aktualizacji ręcznej.

---

## ETAP 6.11: Zdjęcia hoteli, opisy i ceny pokoi — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Zdjęcia hoteli** — dodano zdjęcia do hoteli w panelu administracyjnym.
Zdjęcia zapisywane w strukturze hierarchicznej `/images/hotels/{Miasto}/{NazwaHotelu}/`.

**Poprawione opisy hoteli** — zaktualizowano opisy hoteli w panelu administracyjnym.

**Poprawione opisy i ceny pokoi** — zaktualizowano opisy pokoi oraz ceny za noc
dla poszczególnych typów pokoi.

---

## ETAP 6.12: Logowanie przez GitHub OAuth — ZAKOŃCZONY ✅

### Co zostało zrobione:

Dodano logowanie przez GitHub OAuth 2.0 jako realizację wymagania
„logowanie przez konto uczelniane". System nie przechowuje żadnych
prawdziwych danych z GitHub — jedynym pobranym elementem jest
`githubId` (unikalny numer konta). Konto tworzone automatycznie
z fikcyjnym e-mailem `user{githubId}@hotelbook.pl`.

**Zmiany w schemacie bazy danych** — pole `password` zmienione na
nullable (konta GitHub nie mają hasła), dodano pole `githubId`.
Migracja: `20260512134920_add_github_oauth`.

**Backend** — nowy router `authGithub.ts` z dwoma endpointami:
`GET /api/auth/github` (przekierowanie na GitHub) i
`GET /api/auth/github/callback` (wymiana code na token, tworzenie/wyszukiwanie
użytkownika, przekierowanie z JWT). Nowa metoda `loginWithGithub()` w
`authService.ts` oraz guard chroniący konta GitHub przed logowaniem
przez formularz hasłem.

**Frontend** — przycisk „Zaloguj się przez GitHub" na stronie logowania,
nowa strona `GithubCallbackPage.tsx` odbierająca token z URL i logująca
użytkownika, nowa trasa `/github-callback` w `App.tsx`.

---

## ETAP 6.13: Dokumentacja i komentarze — ZAKOŃCZONY ✅

### Co zostało zrobione:

**Komentarze w kodzie** — dodano krótkie komentarze (1–2 zdania) do wszystkich
plików w trzech częściach projektu:
- `client/src/` — 26 plików: nagłówki plików + komentarze przy metodach (naprawa
  błędów TS7006, ESLint `exhaustive-deps` i `no-useless-escape` przy okazji)
- `clojure-service/hotel-scoring-service/` — 3 pliki: nagłówki + docstringi przy
  funkcjach scoringowych i testach
- `server/src/` — 27 plików: nagłówki plików + komentarze przy metodach/funkcjach
  (naprawa błędu TS2769 w `userController.ts` przy okazji)

**Styl komentarzy:** krótko i na temat — co robi plik, co robi metoda.
Istniejące komentarze pozostały bez zmian.

---

### Historia commitów Etapu 6:
26. `ETAP 6.1: Galeria zdjęć hoteli — lightbox, udogodnienia`
27. `ETAP 6.2: Hierarchiczna struktura folderów zdjęć hoteli - {Miasto}/{Hotel}/plik.jpg`
28. `ETAP 6.3: Poprawki UX — usuwanie pokoi, walidacja pojemności, polski datepicker, rekomendacje Clojure, naprawa sortowania po cenie`
29. `ETAP 6.4: Poprawki kalendarza, filtrowania udogodnień i usunięcie kont testowych z UI`
30. `ETAP 6.5: Przycisk Wstecz, naprawa nawigacji BookingPage, usunięcie statusu PENDING, polska walidacja portfela`
31. `ETAP 6.6: Paginacja, edycja pokoi, walidacja e-mail, wyczyść filtry, poprawki UX`
32. `ETAP 6.7: Grupowanie pokoi po typie, auto-przydzielanie, auto-numeracja, przepływ dat w URL, walidacja gości`
33. `ETAP 6.8: Persystencja filtrów admina, polskie typy pokoi, naprawa dat i nawigacji`
34. `ETAP 6.9: Anulowanie rezerwacji przez admina, eksport Excel, polskie nazwy pokoi, naprawa rekomendacji`
35. `ETAP 6.10: Zmiana etykiety pokoju — Apartament → Czteroosobowy`
36. `ETAP 6.11: Zdjęcia hoteli, poprawki opisów hoteli i pokoi oraz cen`
37. `ETAP 6.12: Logowanie przez GitHub OAuth`
38. `ETAP 6.13: Dokumentacja — komentarze w client, server i Clojure`

---

## Ważne decyzje techniczne i znane ograniczenia

1. **Wirtualny portfel** — zamiast prawdziwych płatności; saldo przechowywane w tabeli `users`
2. **Ethereal e-mail** — testowy SMTP, nie wysyła prawdziwych e-maili; linki podglądu w konsoli serwera
3. **Statusy rezerwacji** — CONFIRMED, COMPLETED, CANCELLED; rezerwacja tworzona jest od razu ze statusem CONFIRMED (status PENDING usunięty w Etapie 6.5)
4. **Kod rezerwacji** — format HB-YYYY-XXXXXX (rok + 6 losowych cyfr), unikalny w bazie
5. **maxStay** — per pokój (domyślnie 14 nocy), walidowany przy tworzeniu rezerwacji
6. **Transakcje Prisma** — przy tworzeniu/anulowaniu rezerwacji (rezerwacja + portfel atomowo)
7. **Proxy w Vite** — `/api` → `http://localhost:3000` (brak problemów z CORS w development)
8. **Zdjęcia hoteli** — w seedzie są ścieżki `/images/hotels/...` ale pliki NIE istnieją; frontend wyświetla emoji placeholder 🏨
9. **jsPDF** — nie obsługuje polskich znaków Unicode; `removeDiacritics()` zamienia ą→a, ś→s itp.
10. **CSV separator** — średnik (`;`) dla kompatybilności z polskim Excelem
11. **node-cron** — scheduler `'0 * * * *'` (co godzinę); do testów zmienić na `'* * * * *'` (co minutę)
12. **Admin endpoints** — panel admina używa dedykowanych `/api/admin/hotels` (zwracają WSZYSTKIE hotele) zamiast publicznego `/api/hotels` (tylko ACTIVE)
13. **Clojure klucze JSON** — mikroserwis oczekuje kluczy z myślnikami (`min-price`, `reservations-count`, `city-id`), bo `wrap-json-body {:keywords? true}` konwertuje je na keyword-y Clojure
14. **Tolerancja błędów** — jeśli mikroserwis Clojure nie działa, strona główna pokazuje „Brak rekomendacji" zamiast crashu; backend zwraca 503 z pustą listą
15. **SLF4J warning** — przy starcie Clojure pojawia się `SLF4J: No SLF4J providers were found` — to ostrzeżenie logowania, nie błąd; aplikacja działa normalnie

---

## Wymagania projektowe — checklist

### Języki i paradygmaty programowania:
- [x] System logowania i rejestracji (e-mail + hasło, bcrypt, JWT) ✅ ETAP 1
- [x] Baza hoteli i pokoi (nazwa, lokalizacja, pojemność, wyposażenie, dostępność) ✅ ETAP 1
- [x] Role użytkowników (Gość, Administrator) ✅ ETAP 1
- [x] Panel admina — CRUD hoteli i pokoi (backend) ✅ ETAP 2
- [x] Panel admina — frontend (dashboard, wykresy, CRUD) ✅ ETAP 4
- [x] Rezerwacja pokoju na daty check-in/check-out ✅ ETAP 2 + ETAP 3
- [x] Ograniczenie maks. czasu rezerwacji (maxStay per pokój) ✅ ETAP 2
- [x] Anulowanie rezerwacji + zwrot wirtualnych środków ✅ ETAP 2 + ETAP 3
- [x] Wirtualne płatności (portfel) ✅ ETAP 2 + ETAP 3
- [x] Powiadomienia e-mail (potwierdzenie, anulowanie) ✅ ETAP 2
- [x] Powiadomienie e-mail 24h przed check-in ✅ ETAP 4
- [x] Filtrowanie (miasto, gwiazdki, udogodnienia, cena) ✅ ETAP 2 + ETAP 3
- [x] Widok kalendarza dostępności ✅ ETAP 3
- [x] Wyszukiwarka (miasto, daty, liczba gości) — frontend ✅ ETAP 3
- [x] Eksport PDF (voucher) i CSV (historia) ✅ ETAP 4
- [x] Statystyki i raporty dla admina ✅ ETAP 4
- [x] Edycja profilu i zmiana hasła ✅ ETAP 4

### Programowanie funkcyjne (Clojure):
- [x] Mikroserwis w Clojure (silnik scoringowy/rekomendacyjny) ✅ ETAP 5
- [x] Funkcje wyższego rzędu, map/filter/reduce, rekurencja ogonowa ✅ ETAP 5
- [x] Niemutowalne struktury danych ✅ ETAP 5
- [x] Integracja z backendem Node.js przez REST API ✅ ETAP 5
- [x] Wyniki rekomendacji wyświetlane na stronie głównej ✅ ETAP 5

---

## CO ZOSTAŁO DO ZROBIENIA

### 1. Dokumentacja (folder `docs/`)
- `docs/clojure-microservice.md` — dokumentacja mikroserwisu Clojure: architektura, endpointy, algorytm scoringowy (wagi, kryteria), format JSON request/response, instrukcja uruchomienia (lein run, lein test, lein uberjar), diagram przepływu Frontend → Node.js → Clojure → wynik
- `docs/functional-vs-imperative.md` — porównanie paradygmatów z przykładami kodu. 4 aspekty: niemutowalność (TypeScript mutacja vs Clojure nowa kolekcja), funkcje wyższego rzędu (pętla for vs reduce z przekazywaną funkcją), map/filter/reduce (pętla imperatywna vs pipeline), rekurencja ogonowa (pętla while z zmienną vs loop/recur). Każde porównanie: 2 bloki kodu + komentarz + wnioski
- Aktualizacja `README.md` — stos technologiczny, wymagania wstępne, instrukcja uruchomienia 3 usług, konta testowe, linki do docs/

### 2. Testy end-to-end
- Start 3 usług bez błędów (Clojure 3001, Node 3000, Vite 5173)
- Health check obu backendów
- Rekomendacje bez logowania i z logowaniem (różne wyniki)
- Pełny flow: wyszukaj → hotel → rezerwacja → voucher PDF → anulowanie → zwrot
- Panel admina: dashboard → wykresy → edycja hotelu → zmiana statusu
- Tolerancja błędów: zatrzymaj Clojure → strona działa, rekomendacje graceful fail

### 3. Poprawki i ulepszenia (do rozważenia)
- Sprawdzenie i naprawa ewentualnych bugów znalezionych podczas testów
- Optymalizacja kodu (jeśli potrzebna)
- Upewnienie się, że ESLint i TypeScript nie zgłaszają błędów
- Aktualizacja `.gitignore` o foldery Clojure (target/, .lein-*, pom.xml)
- Przygotowanie pliku `HotelBook-Status-Update-ETAP5.md` z finalnym stanem projektu

### 4. Finalizacja
- Finalny commit z dokumentacją i poprawkami
- Weryfikacja pełnej checklisty wymagań projektowych
- Upewnienie się, że cały projekt kompiluje się i działa od zera na czystej maszynie
