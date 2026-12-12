# EventPulse REST API Reference

Base URL (local default): `http://localhost:5050/api`

All protected routes require an `Authorization: Bearer <token>` header returned by `POST /api/auth/login`.

---

## Health Check

### `GET /api/health`
- **Access:** Public
- **Response (`200 OK`):**
  ```json
  { "status": "ok" }
  ```

---

## Authentication

### `POST /api/auth/register`
- **Access:** Public
- **Body:**
  ```json
  {
    "name": "Anand Bihari",
    "email": "anand@example.com",
    "password": "Password123"
  }
  ```
- **Validation:** Non-empty `name`, valid unique `email`, `password` length `>= 8`. New accounts receive role `user`.
- **Responses:**
  - `201 Created`: `{ "message": "User registered successfully", "user": { "id", "name", "email", "role", "created_at" } }`
  - `400 Bad Request` / `409 Conflict` (`Email already exists`)

### `POST /api/auth/login`
- **Access:** Public
- **Body:**
  ```json
  {
    "email": "anand@example.com",
    "password": "Password123"
  }
  ```
- **Responses:**
  - `200 OK`: `{ "message": "Login successful", "token": "<jwt>", "user": { "id", "name", "email", "role" } }`
  - `400 Bad Request` / `401 Unauthorized` (`Invalid email or password`)

---

## Events

### `GET /api/events`
- **Access:** Public
- **Purpose:** Lists all upcoming events (`event_date > NOW()`) ordered chronologically (`event_date ASC`).
- **Response (`200 OK`):** `{ "message": "Events retrieved successfully", "events": [...] }`

### `GET /api/events/search`
- **Access:** Public
- **Query Parameters (all optional):**
  - `q` — Case-insensitive partial match against `title` or `venue`
  - `category` — Case-insensitive exact match (e.g., `concert`, `conference`, `sports`, `theatre`, `workshop`, `festival`, `other`)
  - `startDate` — ISO timestamp or `YYYY-MM-DD` lower bound
  - `endDate` — ISO timestamp or `YYYY-MM-DD` (expanded to `23:59:59.999Z`) upper bound
  - `minPrice` / `maxPrice` — Non-negative numeric bounds
- **Responses:**
  - `200 OK`: `{ "message": "Events search completed successfully", "events": [...] }`
  - `400 Bad Request`: Invalid date/price or inverted ranges (`startDate > endDate`, `minPrice > maxPrice`)

### `POST /api/events`
- **Access:** Admin only (`401` if unauthenticated, `403` if non-admin)
- **Body:**
  ```json
  {
    "event_code": "EVT-CONF-2026",
    "title": "Full-Stack Developer Summit 2026",
    "description": "Hands-on workshops",
    "venue": "India Expo Centre, Noida",
    "category": "conference",
    "event_date": "2099-06-15T10:00:00Z",
    "ticket_price": 999,
    "total_seats": 150
  }
  ```
- **Responses:** `201 Created`, `400 Bad Request`, `409 Conflict` (`Event code already exists`)

### `PUT /api/events/:id`
- **Access:** Admin only
- **Behavior:** Updates editable fields inside a `FOR UPDATE` transaction, preserving already-sold seats (`available_seats = new_total_seats - sold_seats`) and rejecting `total_seats < sold_seats`.
- **Responses:** `200 OK`, `400 Bad Request`, `404 Not Found`, `409 Conflict`

### `DELETE /api/events/:id`
- **Access:** Admin only
- **Behavior:** Deletes an event. Events with existing booking records return `409 Conflict` to preserve booking history integrity.
- **Responses:** `200 OK`, `400 Bad Request`, `404 Not Found`, `409 Conflict`

### `POST /api/events/:id/add-seats`
- **Access:** Admin only
- **Body:** `{ "seats": 50 }` (positive integer `>= 1`)
- **Behavior:** Atomically increments both `total_seats` and `available_seats`.
- **Responses:** `200 OK`, `400 Bad Request`, `404 Not Found`

---

## Bookings

### `POST /api/events/:id/book`
- **Access:** Authenticated user
- **Body:** `{ "tickets": 2 }` (whole integer `>= 1`)
- **Behavior:** Executes inside a PostgreSQL transaction with `FOR UPDATE` row locking:
  - Rejects past/started events (`400`)
  - Rejects requests exceeding `available_seats` without altering seats (`400`)
  - Decrements `available_seats`, snapshots `total_price = ticket_price * tickets`, inserts `confirmed` booking
- **Responses:** `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`

### `GET /api/bookings/me`
- **Access:** Authenticated user
- **Purpose:** Returns only the authenticated user's bookings joined with event metadata (`event_code`, `title`, `venue`, `category`, `event_date`, `ticket_price`), ordered newest first.
- **Responses:** `200 OK`, `401 Unauthorized`

### `POST /api/bookings/:id/cancel`
- **Access:** Authenticated booking owner
- **Behavior:** Executes inside a PostgreSQL transaction with `FOR UPDATE OF b, e`:
  - Rejects non-owners (`403 Forbidden`)
  - Rejects already-cancelled bookings (`409 Conflict`)
  - Rejects cancellation after event start time (`400 Bad Request`)
  - Marks `status = 'cancelled'` and atomically restores `available_seats += tickets`
- **Responses:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`
