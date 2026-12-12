# EventPulse — Full-Stack Event Ticket Booking System

EventPulse is a full-stack Event Ticket Booking Single Page Application (SPA) built using **Test-Driven Development (TDD)** with a **Node.js + Express + PostgreSQL** REST API and a **React + Vite + Tailwind CSS** frontend.

Users can register, sign in with JWT authentication, browse and filter upcoming events, reserve tickets with concurrency-safe seat locking, view their booking history, and cancel eligible bookings before an event begins. Administrators can create, update, delete events, and expand seat capacities.

---

## Tech Stack

- **Backend:** Node.js, Express 5, PostgreSQL (`pg`), JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Backend Testing:** Jest, Supertest (unit, integration, concurrency, and end-to-end tests)
- **Frontend:** React 19, Vite 8, React Router DOM, Axios, Tailwind CSS v4, Lucide React
- **Frontend Quality & Testing:** Vitest, Oxlint

---

## Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/          # PostgreSQL pool, schema.sql, syncSchema.js, seedAdmin.js, transaction.js
│   │   ├── controllers/     # Thin HTTP controllers (auth, events, bookings)
│   │   ├── middleware/      # JWT auth, role authorization, centralized 404 & error handlers
│   │   ├── routes/          # Express route definitions (/api/auth, /api/events, /api/bookings)
│   │   ├── services/        # Business logic & PostgreSQL transactions
│   │   ├── utils/           # AppError, validators, controller error helper
│   │   ├── app.js           # Express app configuration
│   │   └── server.js        # Server bootstrap & graceful shutdown
│   ├── tests/               # Jest + Supertest suites (auth, events, bookings, middleware, e2e)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Modular UI (common, layout, auth, events, bookings, admin)
│   │   ├── config/          # Environment configuration
│   │   ├── constants/       # Route paths, categories, booking statuses, storage keys
│   │   ├── context/         # AuthContext & provider
│   │   ├── hooks/           # useAuth, useEvents, useBookings
│   │   ├── pages/           # Login, Register, Events, MyBookings, AdminEvents, NotFound
│   │   ├── services/        # Axios instance + auth/event/booking API clients
│   │   └── utils/           # Formatters, validators, JWT & error helpers
│   ├── tests/               # Vitest unit tests
│   ├── .env.example
│   └── package.json
├── docs/
│   └── API.md               # Complete REST API specification
├── prompts/                 # Unedited AI session exports
├── screenshots/             # Application screenshots
└── README.md
```

---

## Key Features & Business Rules

- **JWT Authentication & RBAC:** Secure password hashing with `bcryptjs`, stateless JWT login, and role-based guards (`user` vs `admin`).
- **Unique Event Codes:** Duplicate `event_code` values are rejected with `409 Conflict` on both creation and update.
- **Multi-Criteria Event Search:** Filter upcoming events by keyword (`title`/`venue`), `category`, date range (`startDate`/`endDate`), and price range (`minPrice`/`maxPrice`).
- **Concurrency-Safe Ticket Booking:** Uses PostgreSQL transactions with `SELECT ... FOR UPDATE` row locking to prevent overselling under simultaneous booking requests.
- **Booking Price Snapshot:** Each booking records `total_price` using the ticket price at booking time (`ticket_price * tickets`).
- **Strict Booking Validation:** Rejects non-integer, zero, negative, or over-capacity ticket counts and past events without mutating seat inventory.
- **Transactional Cancellation:** Only the booking owner can cancel before the event starts (`403` for other users, `400` after start, `409` on double cancel), restoring seats atomically.
- **Responsive SPA & Admin Console:** Client-side validation, route protection, live total previews, disabled controls for sold-out/started events, and admin modals for event CRUD & seat expansion.

---

## Local Setup & Running Instructions

### Prerequisites
- Node.js `v20+`
- PostgreSQL `v14+` running locally

### 1. Database Setup
Create the development and test databases in PostgreSQL:
```sql
CREATE DATABASE event_ticket_booking;
CREATE DATABASE event_ticket_booking_test;
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Update `backend/.env` with your PostgreSQL credentials and a strong random `JWT_SECRET`.
> **macOS Note:** macOS ControlCenter (AirPlay Receiver) listens on port `5000` by default, so `backend/.env.example` defaults to `PORT=5005`.

Sync database tables and seed the default admin account + sample upcoming events:
```bash
node src/config/syncSchema.js
npm run seed
```
Default seeded admin credentials:
- **Email:** `admin@eventpulse.local`
- **Password:** `Admin@12345`

Start the backend server:
```bash
npm run dev
```
Backend API runs at `http://localhost:5005/api` (health check: `http://localhost:5005/api/health`).

### 3. Frontend Setup
Open a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## API Overview

See [docs/API.md](docs/API.md) for full request/response schemas and validation details.

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/events` | Public | List upcoming events |
| `GET` | `/api/events/search` | Public | Search/filter upcoming events |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets for an event |
| `GET` | `/api/bookings/me` | Authenticated | Get logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel booking and restore seats |

> **Schema Note:** The API and PostgreSQL `events` table store the event's display name in the `title` column. Deleting an event with existing booking records returns `409 Conflict` to preserve historical booking integrity.

---

## Test Report

### Backend (`Jest` + `Supertest` against `event_ticket_booking_test`)
Command:
```bash
cd backend && npm test -- --coverage
```
Observed results:
- **Test Suites:** `15 passed, 15 total`
- **Tests:** `115 passed, 115 total`
- **Coverage:** `93.95%` Statements | `88.63%` Branches | `100%` Functions | `93.95%` Lines (`bookingService.js`, `authMiddleware.js`, `authorizeRoles.js`, and all `routes/*` at `100%`)

### Frontend (`Vitest` + `Oxlint` + `Vite Build`)
Commands:
```bash
cd frontend && npm test && npm run lint && npm run build
```
Observed results:
- **Unit Tests (`vitest run`):** `3 passed, 3 total` test files (`10 passed, 10 total` tests)
- **Lint (`oxlint`):** `0 warnings, 0 errors` across 58 files
- **Production Build (`vite build`):** Passed cleanly (`dist/` bundle generated)

---

## Screenshots

### Upcoming Events & Ticket Booking
![Upcoming Events Dashboard](screenshots/01-upcoming-events.jpg)

### My Bookings (Confirmed, Cancelled & Cancellation Action)
![My Bookings History](screenshots/02-my-bookings.jpg)

### My Bookings Empty State
![My Bookings Empty State](screenshots/03-my-bookings-empty.png)

### Admin Event Management Console
![Admin Manage Events](screenshots/04-admin-manage-events.jpg)

### Upcoming Events (Admin Navigation & Updated Seat Count)
![Upcoming Events Admin View](screenshots/05-upcoming-events-admin.jpg)

---

## My AI Usage

### AI Tools Used
1. **ChatGPT & GitHub Copilot** — Used during initial planning and early backend auth/middleware/event scaffolding (as recorded in early commit trailers).
2. **Gemini (via Antigravity IDE Assistant)** — Used during implementation for TDD test drafting, modular refactoring, PostgreSQL transaction patterns, React/Tailwind component architecture, and debugging.

### How AI Was Used
- **Planning & Architecture:** Structured the project into clean backend (`config`, `controllers`, `services`, `middleware`, `utils`, `routes`) and frontend (`components`, `hooks`, `context`, `services`, `utils`, `pages`) layers.
- **TDD Workflow:** Wrote failing Jest/Supertest specs first (Red) for search filters, event deletion, adding seats, ticket booking, concurrency protection, and cancellation rules before implementing service/controller logic (Green) and extracting shared validators/transaction helpers (Refactor).
- **Debugging & Verification:** Diagnosed macOS ControlCenter port `5000` conflicts via `lsof`, resolved path-independent `.env` loading in `server.js` and `database.js`, eliminated React 19 `set-state-in-effect` warnings, and verified full backend/frontend test suites.
- **Manual Review:** Every generated endpoint, SQL query (`FOR UPDATE` row locking), validation rule, and UI state flow was reviewed, adjusted, and verified against automated tests.

### Reflection on Impact
Using AI accelerated boilerplate scaffolding (React form components, modal shells, repetitive test matrix cases) while keeping focus on critical backend invariants such as atomic seat updates, price snapshots, and authorization boundaries. Having strict TDD tests and `oxlint` checks acted as an objective safety net to catch edge cases (such as case-insensitive import collisions on macOS and synchronous effect state warnings) early.
# event-ticket-booking
