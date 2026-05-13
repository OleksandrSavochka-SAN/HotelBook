# HotelBook

Uproszczona aplikacja webowa do rezerwacji hoteli — projekt na przedmioty **Języki i paradygmaty programowania** oraz **Programowanie funkcyjne**.

---

## Stos technologiczny

| Warstwa | Technologia |
|---|---|
| Frontend | React 19 + TypeScript + Vite 8 + Tailwind CSS 4 |
| Routing | react-router-dom |
| HTTP Client | axios |
| Ikony / Wykresy / PDF / CSV | lucide-react, Recharts, jsPDF, Papaparse |
| Backend | Node.js + Express 5 + TypeScript |
| ORM | Prisma 5.22 (SQL Server driver) |
| Baza danych | SQL Server 2025 Developer Edition |
| Autoryzacja | JWT + bcryptjs + GitHub OAuth 2.0 |
| E-mail | Nodemailer + Ethereal (testowy SMTP) |
| Scheduler | node-cron (przypomnienia 24h przed check-in) |
| Mikroserwis | Clojure 1.12 + Ring 1.12 + Compojure 1.7 |

---

## Wymagania wstępne

| Narzędzie | Minimalna wersja |
|---|---|
| Node.js | v22+ |
| Java JDK | 21+ (Adoptium Temurin) |
| Leiningen | 2.12+ |
| SQL Server | 2025 Developer Edition |

Baza danych `HotelBookDB` musi istnieć i być dostępna pod `localhost:1433`.

---

## Uruchomienie

Projekt wymaga **3 oddzielnych terminali** — każda usługa musi działać jednocześnie.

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

Aplikacja dostępna pod: **http://localhost:5173**

### Health check

```
http://localhost:3000/api/health   ← Node.js + SQL Server
http://localhost:3001/health       ← Clojure scoring service
```

### Pierwsze uruchomienie — zasilenie bazy danych

```bash
cd server
npx prisma db seed
```

---

## Konta testowe

| Rola | E-mail               | Hasło       | Portfel  |
|------|----------------------|-------------|----------|
| Admin| `admin@hotelbook.pl` | `Admin123!` | 5000 PLN |
| Gość | `guest@hotelbook.pl` | `Guest123!` | 2000 PLN |
| Gość | `marek@hotelbook.pl` | `Guest123!` | 1500 PLN |

> Jeśli hasło gościa zostało zmienione podczas testów, zresetuj seed: `cd server && npx prisma db seed`

---

## Zmienne środowiskowe

Plik: `server/.env`

```
PORT=3000
DATABASE_URL=sqlserver://localhost:1433;database=HotelBookDB;...
JWT_SECRET=...
SCORING_SERVICE_URL=http://localhost:3001
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
FRONTEND_URL=http://localhost:5173
```

---

## Struktura projektu

```
HotelBook/
├── client/          ← Frontend (React 19 + Vite 8 + TypeScript)
├── server/          ← Backend (Node.js + Express 5 + Prisma)
├── clojure-service/ ← Mikroserwis scoringowy (Clojure 1.12)
└── docs/            ← Dokumentacja techniczna
```

---

## Dokumentacja

- [docs/clojure-microservice.md](docs/clojure-microservice.md) — architektura mikroserwisu, algorytm scoringowy, format API, instrukcja uruchomienia
- [docs/functional-vs-imperative.md](docs/functional-vs-imperative.md) — porównanie paradygmatów funkcyjnego i imperatywnego na przykładach z projektu
