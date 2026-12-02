# EventHive

A backend-only REST API built with **Node.js**, **Express 5**, **TypeScript**, and **PostgreSQL** (`pg.Pool`) for managing events, user authentication, and concurrency-safe ticket bookings. There is no frontend application in this repository.

## Project Links

| Resource | Link |
|---|---|
| **Live API** | [https://event-hive-b-8-a-2.vercel.app/](https://event-hive-b-8-a-2.vercel.app/) |
| **GitHub Repository** | [https://github.com/tamimhasanbd06/Event-Hive-B_8_A_2](https://github.com/tamimhasanbd06/Event-Hive-B_8_A_2) |
| **Interview Video** | [https://www.youtube.com/watch?v=emtZvd_WRug](https://www.youtube.com/watch?v=emtZvd_WRug) |

## Live API Information

- **Base URL:** `https://event-hive-b-8-a-2.vercel.app`
- **API Prefix:** `/api/v1`
- **Verified Public `GET` Endpoints on Live Deployment:**
  - `GET /` → `200 OK` (`{ "message": "EventHive API is running" }`)
  - `GET /api/v1/events` → `200 OK` (returns public event list)
  - `GET /api/v1/events/:id` → `200 OK` for existing event, `400` (`"Invalid id"`) for non-numeric ID, `404` (`"Event not found"`) for missing ID
  - `GET /api/v1/bookings` (without token) → `401 Unauthorized` (`"Invalid or missing authentication token"`)
  - Unmatched routes → `404 Not Found` (`"Route not found"`)

## Features

- **JWT Authentication & Role Support:** Signup with bcrypt password hashing, login with HS256 JWT issuance (`id`, `role`), and support for `attendee` and `organizer` roles.
- **Event Management:** Public event listing with case-insensitive partial search (`title` or `description`), public single-event details with organizer info, and organizer-owned creation, update, and deletion.
- **Ticket Booking & Cancellation:** Transactional ticket booking and cancellation with PostgreSQL `FOR UPDATE` row locking, seat capacity checks, price snapshot preservation, and duplicate cancellation prevention (`409`).
- **Strict Request Validation & Centralized Error Handling:** Zod schema validation with `.strict()` body parsing, positive 32-bit ID validation (`parseId`), `AppError` handling, and global 404/error middleware.
- **Database Integrity:** Parameterized raw SQL queries (`$1, $2, ...`), `pg.Pool` connection pooling, `CHECK` constraints, foreign key rules (`ON DELETE RESTRICT` / `ON DELETE CASCADE`), `updated_at` triggers, and a delete-guard trigger preventing deletion of events with confirmed bookings.

## Technologies Used

| Technology | Version / Configuration | Purpose |
|---|---|---|
| **Node.js** | `^22.0.0 \|\| ^24.0.0` (`.nvmrc`: `24`) | JavaScript runtime |
| **TypeScript** | `^7.0.2` (`strict`, `NodeNext`, `noImplicitAny`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) | Static typing and compilation |
| **Express** | `^5.3.0` | HTTP server and routing |
| **PostgreSQL (`pg`)** | `^8.23.1` | Native PostgreSQL driver & `pg.Pool` (no ORM) |
| **bcrypt** | `^6.0.0` | Password hashing (10 salt rounds) |
| **jsonwebtoken** | `^9.0.3` | HS256 JWT signing and verification |
| **Zod** | `^4.6.7` | Request body and environment validation |
| **cors** | `^2.8.6` | CORS middleware |
| **dotenv** | `^18.0.10` | `.env` configuration loader |
| **tsx** | `^4.23.15` (dev) | TypeScript watch runner for local development |

## Project Architecture

The codebase follows a modular, layered architecture (`Routes → Middleware → Controller → Service → Repository`), keeping SQL queries and transactions inside repositories:

```text
.
├── src/
│   ├── app.ts                          # Express app setup, CORS, body parsers, route mounting, 404 & error handlers
│   ├── server.ts                       # Local HTTP server entry point, DB startup verification, graceful shutdown
│   ├── config/
│   │   ├── index.ts                    # Zod-validated environment configuration
│   │   ├── db.ts                       # pg.Pool configuration (max: 10, idleTimeout: 30s, connTimeout: 5s)
│   │   ├── db.repository.ts            # Startup DB connection & required-tables SQL queries
│   │   ├── initDb.ts                   # Verifies PostgreSQL connectivity and users/events/bookings tables
│   │   └── transaction.repository.ts   # Reusable BEGIN / COMMIT / ROLLBACK transaction helper
│   ├── middleware/
│   │   ├── auth.middleware.ts          # JWT Bearer / raw token verification, populates req.user
│   │   ├── role.middleware.ts          # authorizeRole(role) check (401/403)
│   │   ├── validate.middleware.ts      # Zod request body validation (400 with field errors)
│   │   ├── notFound.middleware.ts      # 404 Route not found handler
│   │   └── error.middleware.ts         # Centralized AppError, JSON SyntaxError (400), and 500 fallback
│   ├── modules/
│   │   ├── auth/                       # auth.routes.ts, controller, service, repository, validation, types
│   │   ├── event/                      # event.routes.ts, controller, service, repository, validation, types
│   │   └── booking/                    # booking.routes.ts, controller, service, repository, validation, types
│   ├── types/
│   │   └── express.d.ts                # Express Request.user augmentation ({ id: number; role: UserRole })
│   └── utils/
│       ├── AppError.ts                 # Custom operational error class
│       ├── jwtHelpers.ts               # signToken & verifyToken (HS256)
│       ├── parseId.ts                  # Strict positive 32-bit integer path ID parser
│       └── passwordHelpers.ts          # bcrypt hashPassword (rounds: 10) & compareHash
├── scripts/
│   ├── check-db.mjs                    # Read-only PostgreSQL connectivity & 27-column schema verification
│   ├── check-deps.mjs                  # Manifest, lockfile integrity, and TypeScript import verification
│   ├── clean.mjs                       # Removes dist/
│   └── smoke.mjs                       # Local compiled-app smoke test (no DB writes)
├── tests/
│   ├── concurrency.mjs                 # Concurrent booking & double-cancellation integration check
│   └── EventHive.postman_collection.json # Sequential Postman collection (66 requests)
├── deployment/                         # Inactive legacy tsup / dist deployment examples & notes
├── schema.sql                          # PostgreSQL tables, constraints, indexes, and triggers
├── vercel.json                         # Vercel Express preset config
├── package.json
└── tsconfig.json
```

## Installation and Setup

### Prerequisites
- **Node.js:** v22.x or v24.x (`.nvmrc` specifies `24`)
- **PostgreSQL:** A local or hosted PostgreSQL instance (e.g., Neon)

### Steps
1. Clone the repository and enter the project directory:
   ```bash
   git clone https://github.com/tamimhasanbd06/Event-Hive-B_8_A_2.git
   cd Event-Hive-B_8_A_2
   ```
2. Install dependencies:
   ```bash
   npm ci --include=dev
   ```
3. Create your local `.env` file from `.env.example` and fill in your values:
   ```bash
   cp .env.example .env
   ```
4. Initialize the PostgreSQL database (on a **new/empty** database only—do not reset an existing populated database):
   - Execute `schema.sql` against your PostgreSQL database using `psql` or your database console.

## Environment Variables

Validated at startup via Zod in `src/config/index.ts` (see `.env.example`):

| Variable | Required | Validation / Format | Default | Description |
|---|---|---|---|---|
| `DATABASE_URL` | Yes | Valid URL starting with `postgresql://` or `postgres://` | — | PostgreSQL connection string |
| `JWT_SECRET` | Yes | String, minimum 32 characters | — | Secret key for HS256 JWT signing/verification |
| `JWT_EXPIRES_IN` | No | Matches `^[1-9]\d*(s\|m\|h\|d)$` | `7d` | JWT expiration duration |
| `PORT` | No | Integer `1`–`65535` | `5000` | Local HTTP server port (`src/server.ts`) |
| `NODE_ENV` | No | `development` \| `production` \| `test` | `development` | Runtime environment |
| `CORS_ORIGIN` | No | Valid URL | `http://localhost:3000` | Allowed CORS origin |

Generate a secure random `JWT_SECRET`:
```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## Running the Project Locally

Available scripts defined in `package.json`:

| Command | Underlying Script | Description |
|---|---|---|
| `npm run dev` | `tsx watch src/server.ts` | Starts local server with hot reload (runs `initDatabase()` on boot) |
| `npm run typecheck` | `tsc --noEmit` | Runs strict TypeScript type checking without emitting files |
| `npm run build` | `tsc` | Compiles TypeScript from `src/` into `dist/` |
| `npm start` | `node dist/server.js` | Runs the compiled production server |

Standalone utility scripts in `scripts/` (run directly with `node`, not defined as `npm run` scripts in `package.json`):
- `node scripts/check-deps.mjs` — Verifies `package.json`, `package-lock.json`, integrity metadata, and source imports.
- `node scripts/check-db.mjs` — Read-only check verifying PostgreSQL connectivity and all 27 expected columns across `users`, `events`, and `bookings`.
- `node scripts/smoke.mjs` — Tests `dist/server.js` startup, bcrypt, JWT, Zod, and basic HTTP error responses without database queries (requires `npm run build` first).
- `node scripts/clean.mjs` — Deletes `dist/`.

## API Documentation

- **Base Prefix:** `/api/v1` (except health check `GET /`)
- **Request Format:** `Content-Type: application/json` with `snake_case` fields. Bodies are validated with Zod `.strict()` (unknown fields are rejected with `400`). JSON body limit is `100kb`.
- **Standard Success Envelope:** `{ "success": true, "message": "...", "data": ... }` (health check `GET /` returns `{ "message": "EventHive API is running" }`).
- **Standard Error Envelope:** `{ "success": false, "message": "...", "errors"?: [{ "field": "...", "message": "..." }] }`.

### Endpoint Overview

| # | Method | Path | Access | Description |
|---|---|---|---|---|
| — | `GET` | `/` | Public | Health check *(additional utility endpoint)* |
| 1 | `POST` | `/api/v1/auth/signup` | Public | Register a new user |
| 2 | `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue JWT |
| 3 | `POST` | `/api/v1/events` | Organizer | Create a new event |
| 4 | `GET` | `/api/v1/events` | Public | List events (optional `?search=` filter) |
| 5 | `GET` | `/api/v1/events/:id` | Public | Get event details with organizer |
| 6 | `PATCH` | `/api/v1/events/:id` | Owner Organizer | Update an existing event |
| 7 | `DELETE` | `/api/v1/events/:id` | Owner Organizer | Delete an event (if no confirmed bookings) |
| 8 | `POST` | `/api/v1/bookings` | Authenticated | Book tickets for an event |
| 9 | `GET` | `/api/v1/bookings` | Authenticated | List current user's bookings |
| — | `GET` | `/api/v1/bookings/:id` | Booking Owner | Get a single booking by ID *(additional endpoint)* |
| 10 | `PATCH` | `/api/v1/bookings/:id/cancel` | Booking Owner | Cancel a confirmed booking |

---

### Health Check (Additional Endpoint)

#### `GET /`
- **Access:** Public
- **Response (`200 OK`):**
```json
{
  "message": "EventHive API is running"
}
```

---

### Authentication Endpoints

#### 1. `POST /api/v1/auth/signup`
- **Access:** Public
- **Request Body (`signupSchema`, `.strict()`):**
  - `name` (string, required, trimmed, 1–100 chars)
  - `email` (string, required, trimmed, valid email, max 150 chars, lowercased)
  - `password` (string, required, min 8 chars, max 72 UTF-8 bytes)
  - `role` (optional: `"attendee"` \| `"organizer"`, defaults to `"attendee"`)
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123!",
  "role": "attendee"
}
```
- **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "attendee",
    "created_at": "2026-11-30T15:00:00.000Z",
    "updated_at": "2026-11-30T15:00:00.000Z"
  }
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Validation Error"` (with `errors` array)
  - `409 Conflict` — `"Email already registered"`

#### 2. `POST /api/v1/auth/login`
- **Access:** Public
- **Request Body (`loginSchema`, `.strict()`):**
  - `email` (string, required, trimmed, valid email, max 150 chars, lowercased)
  - `password` (string, required, min 1 char, max 72 UTF-8 bytes)
```json
{
  "email": "john@example.com",
  "password": "Password123!"
}
```
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "attendee"
    }
  }
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Validation Error"` (with `errors` array)
  - `401 Unauthorized` — `"Invalid email or password"` (same message for unknown email and wrong password)

---

### Event Endpoints

#### 3. `POST /api/v1/events`
- **Access:** Protected (`authenticate`, `authorizeRole("organizer")`)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
- **Request Body (`createEventSchema`, `.strict()`):**
  - `title` (string, required, trimmed, 1–255 chars)
  - `description` (string, required, trimmed, min 1 char)
  - `category` (string, required, trimmed, 1–100 chars)
  - `date` (string, required, ISO 8601 datetime with timezone offset, e.g. `2026-12-30T15:00:00.000Z`)
  - `location` (string, required, trimmed, min 1 char)
  - `total_seats` (integer, required, `1`–`2147483647`)
  - `price` (number, required, finite `>= 0`, `<= 9999999999.99`, at most 2 decimal places)
```json
{
  "title": "Tech Meetup 2026",
  "description": "Backend and PostgreSQL workshop",
  "category": "Technology",
  "date": "2026-12-30T15:00:00.000Z",
  "location": "Dhaka",
  "total_seats": 20,
  "price": 250
}
```
- **Success Response (`201 Created`):** `available_seats` is initialized to `total_seats`; `organizer_id` comes from `req.user.id`; `price` is returned as a PostgreSQL decimal string.
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 3,
    "title": "Tech Meetup 2026",
    "description": "Backend and PostgreSQL workshop",
    "category": "Technology",
    "date": "2026-12-30T15:00:00.000Z",
    "location": "Dhaka",
    "total_seats": 20,
    "available_seats": 20,
    "price": "250.00",
    "organizer_id": 3,
    "created_at": "2026-11-30T15:19:27.251Z",
    "updated_at": "2026-11-30T15:19:27.251Z"
  }
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Validation Error"`
  - `401 Unauthorized` — `"Invalid or missing authentication token"`
  - `403 Forbidden` — `"Forbidden"` (when role is not `organizer`)

#### 4. `GET /api/v1/events`
- **Access:** Public
- **Query Parameters:** `search` (optional string; case-insensitive partial `ILIKE` match against `title` or `description`). Ordered newest first (`ORDER BY created_at DESC, id DESC`).
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 3,
      "title": "Tech Meetup 2026",
      "description": "Backend and PostgreSQL workshop",
      "category": "Technology",
      "date": "2026-12-30T15:19:27.306Z",
      "location": "Dhaka",
      "total_seats": 20,
      "available_seats": 18,
      "price": "250.00",
      "organizer_id": 3,
      "created_at": "2026-11-30T15:19:27.251Z",
      "updated_at": "2026-11-30T15:46:03.262Z"
    }
  ]
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Validation Error"` if `search` query param is passed as a non-string (e.g., repeated query key array)

#### 5. `GET /api/v1/events/:id`
- **Access:** Public
- **Path Parameters:** `id` (positive integer `1`–`2147483647`)
- **Success Response (`200 OK`):** Includes nested `organizer` object (`id`, `name`, `email`).
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 3,
    "title": "Tech Meetup 2026",
    "description": "Backend and PostgreSQL workshop",
    "category": "Technology",
    "date": "2026-12-30T15:19:27.306Z",
    "location": "Dhaka",
    "total_seats": 20,
    "available_seats": 18,
    "price": "250.00",
    "organizer_id": 3,
    "created_at": "2026-11-30T15:19:27.251Z",
    "updated_at": "2026-11-30T15:46:03.262Z",
    "organizer": {
      "id": 3,
      "name": "Test Organizer",
      "email": "organizer-001@eventhive.test"
    }
  }
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Invalid id"`
  - `404 Not Found` — `"Event not found"`

#### 6. `PATCH /api/v1/events/:id`
- **Access:** Protected (`authenticate`; service enforces owning organizer `user.role === "organizer" && event.organizer_id === user.id`)
- **Path Parameters:** `id` (positive integer `1`–`2147483647`)
- **Request Body (`updateEventSchema`, `.strict()`):** Partial `createEventSchema`; at least one field is required.
- **Behavior:** Locks the event row with `FOR UPDATE`. If `total_seats` is updated, recalculates `available_seats = total_seats - confirmed_tickets_sold`. Price changes do not affect existing bookings' `total_price`.
  - *Implementation Note:* `validateRequest(updateEventSchema)` runs as route middleware before `controller.update` checks existence (`404`) and ownership (`403`), so an invalid or empty body returns `400` even if the event does not exist or belongs to another organizer.
- **Success Response (`200 OK`):** `{ "success": true, "message": "Event updated successfully", "data": <EventRow> }`
- **Error Responses:**
  - `400 Bad Request` — `"Validation Error"`, `"Invalid id"`, or `"Total seats cannot be lower than confirmed tickets"`
  - `401 Unauthorized` — `"Invalid or missing authentication token"`
  - `403 Forbidden` — `"Forbidden"`
  - `404 Not Found` — `"Event not found"`

#### 7. `DELETE /api/v1/events/:id`
- **Access:** Protected (`authenticate`; service enforces owning organizer)
- **Path Parameters:** `id` (positive integer `1`–`2147483647`)
- **Behavior:** Locks the event row with `FOR UPDATE`. Blocks deletion if confirmed bookings exist; otherwise deletes the event (cancelled bookings cascade-delete via `ON DELETE CASCADE`).
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Invalid id"` or `"Event has confirmed bookings"`
  - `401 Unauthorized` — `"Invalid or missing authentication token"`
  - `403 Forbidden` — `"Forbidden"`
  - `404 Not Found` — `"Event not found"`

---

### Booking Endpoints

All `/api/v1/bookings` routes require authentication (`router.use(authenticate)`).

#### 8. `POST /api/v1/bookings`
- **Access:** Protected (`authenticate`; both `attendee` and `organizer` roles allowed, except the event's own organizer)
- **Request Body (`createBookingSchema`, `.strict()`):**
  - `event_id` (integer, required, `1`–`2147483647`)
  - `tickets_booked` (integer, required, `1`–`2147483647`)
```json
{
  "event_id": 3,
  "tickets_booked": 2
}
```
- **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 2,
    "event_id": 3,
    "attendee_id": 4,
    "tickets_booked": 2,
    "total_price": "500.00",
    "status": "confirmed",
    "created_at": "2026-11-30T15:19:27.875Z",
    "updated_at": "2026-11-30T15:19:27.875Z"
  }
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Validation Error"`, `"Event already passed"`, `"Insufficient available seats for this event"`, or `"Booking total exceeds supported amount"`
  - `401 Unauthorized` — `"Invalid or missing authentication token"`
  - `403 Forbidden` — `"Cannot book your own event"`
  - `404 Not Found` — `"Event not found"`

#### 9. `GET /api/v1/bookings`
- **Access:** Protected (`authenticate`)
- **Behavior:** Returns only bookings where `attendee_id = req.user.id`, ordered newest first (`ORDER BY b.created_at DESC, b.id DESC`), with nested `event` summary. Returns `data: []` when the user has no bookings.
  - *Implementation Note:* Because `event` is constructed via PostgreSQL `json_build_object(...)`, `event.date` is serialized by PostgreSQL in ISO-8601 offset format (e.g., `+00:00`) rather than `Z`.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 2,
      "event": {
        "id": 3,
        "title": "Tech Meetup 2026",
        "date": "2026-12-30T15:19:27.306+00:00",
        "location": "Dhaka"
      },
      "tickets_booked": 2,
      "total_price": "500.00",
      "status": "confirmed",
      "created_at": "2026-11-30T15:19:27.875Z"
    }
  ]
}
```
- **Error Responses:**
  - `401 Unauthorized` — `"Invalid or missing authentication token"`

#### `GET /api/v1/bookings/:id` *(Additional Endpoint)*
- **Access:** Protected (`authenticate`; service enforces `booking.attendee_id === req.user.id`)
- **Path Parameters:** `id` (positive integer `1`–`2147483647`)
- **Note:** This endpoint is implemented in `src/modules/booking/booking.routes.ts` in addition to the 10 core endpoints.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Booking retrieved successfully",
  "data": {
    "id": 2,
    "attendee_id": 4,
    "event": {
      "id": 3,
      "title": "Tech Meetup 2026",
      "date": "2026-12-30T15:19:27.306+00:00",
      "location": "Dhaka"
    },
    "tickets_booked": 2,
    "total_price": "500.00",
    "status": "confirmed",
    "created_at": "2026-11-30T15:19:27.875Z"
  }
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Invalid id"`
  - `401 Unauthorized` — `"Invalid or missing authentication token"`
  - `403 Forbidden` — `"Forbidden"`
  - `404 Not Found` — `"Booking not found"`

#### 10. `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (`authenticate`; booking owner only)
- **Path Parameters:** `id` (positive integer `1`–`2147483647`)
- **Behavior:** Inside a transaction, checks existence/ownership, locks the event row first and then the booking row (`FOR UPDATE`), re-validates ownership, rejects already-cancelled bookings (`409`) and past events (`400`), sets `status = 'cancelled'` (triggering `updated_at` refresh), and restores `available_seats += tickets_booked`.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 3,
    "event_id": 3,
    "attendee_id": 4,
    "tickets_booked": 1,
    "total_price": "250.00",
    "status": "cancelled",
    "created_at": "2026-11-30T15:46:00.164Z",
    "updated_at": "2026-11-30T15:46:03.262Z"
  }
}
```
- **Error Responses:**
  - `400 Bad Request` — `"Invalid id"` or `"Event already passed"`
  - `401 Unauthorized` — `"Invalid or missing authentication token"`
  - `403 Forbidden` — `"Forbidden"`
  - `404 Not Found` — `"Booking not found"`
  - `409 Conflict` — `"Booking already cancelled"`

## Authentication and Authorization

- **JWT Signing (`src/utils/jwtHelpers.ts`):** Uses `jsonwebtoken` with algorithm `HS256`, payload `{ id, role }`, and expiry `JWT_EXPIRES_IN` (default `7d`).
- **Token Extraction (`src/middleware/auth.middleware.ts`):** Reads the `Authorization` header, trims whitespace, strips an optional case-insensitive `Bearer ` prefix (`header.replace(/^Bearer\s+/i, '')`), and verifies signature, `exp` presence, valid positive integer `id`, and valid `role`. Both `Authorization: Bearer <JWT_TOKEN>` and `Authorization: <JWT_TOKEN>` are accepted.
- **Request Context (`src/types/express.d.ts`):** Attaches `req.user = { id, role }`.
- **Password Security (`src/utils/passwordHelpers.ts`):** Uses `bcrypt.hash(plainPassword, 10)`. Password hashes are never returned in API responses.

## User Roles and Permissions

| Action | Public | `attendee` | `organizer` (non-owner) | `organizer` (owner) |
|---|---|---|---|---|
| Signup / Login | Yes | Yes | Yes | Yes |
| List / View Events (`GET /events`, `GET /events/:id`) | Yes | Yes | Yes | Yes |
| Create Event (`POST /events`) | No (`401`) | No (`403`) | Yes (`201`) | Yes (`201`) |
| Update / Delete Event (`PATCH` / `DELETE /events/:id`) | No (`401`) | No (`403`) | No (`403`) | Yes (`200`) |
| Create Booking (`POST /bookings`) | No (`401`) | Yes (`201`) | Yes (`201`) | No (`403` own event) |
| View Own Bookings (`GET /bookings`, `GET /bookings/:id`) | No (`401`) | Own only | Own only | Own only |
| Cancel Booking (`PATCH /bookings/:id/cancel`) | No (`401`) | Owner only | Owner only | Owner only |

## Event Management

- All events are publicly visible (no draft/published status flag).
- `GET /api/v1/events` supports optional `?search=` filtering with case-insensitive partial matching (`ILIKE`) on `title` or `description`, sorted newest first (`created_at DESC, id DESC`).
- Creating an event sets `available_seats = total_seats` and `organizer_id = req.user.id`.
- Updating `total_seats` recalculates `available_seats = total_seats - SUM(confirmed tickets_booked)` inside a `FOR UPDATE` transaction and returns `400` if negative.
- Deleting an event is blocked (`400`) when confirmed bookings exist, while cancelled bookings are removed automatically via `ON DELETE CASCADE`.

## Booking Management

- Both `attendee` and `organizer` users can book tickets for events they did not organize.
- Booking checks (inside a transaction with `SELECT ... FOR UPDATE` on the event row):
  - Non-existent event → `404`
  - Booking own event (`organizer_id === user.id`) → `403`
  - Past event (`date <= now`) → `400`
  - Insufficient `available_seats` → `400`
  - `total_price` computed in PostgreSQL as `tickets_booked::integer * price::numeric` with a `BigInt` overflow guard (`NUMERIC(20, 2)`).
- Cancellation locks the event row first and the booking row second to prevent deadlocks, restores `available_seats`, updates `status` to `'cancelled'`, and triggers `updated_at` refresh.

## Error Handling and Validation

- **Input Validation (`src/middleware/validate.middleware.ts`):** Parses `req.body` with Zod `.safeParse()` and forwards `AppError(400, "Validation Error", errors)` with `{ field, message }` items.
- **Path ID Validation (`src/utils/parseId.ts`):** Accepts only positive decimal integers `1`–`2147483647`; rejects invalid values with `AppError(400, "Invalid id")`.
- **Unmatched Routes (`src/middleware/notFound.middleware.ts`):** Forwards `AppError(404, "Route not found")`.
- **Global Error Handler (`src/middleware/error.middleware.ts`):** Handles `AppError`, malformed JSON `SyntaxError` (`400`, `"Invalid JSON request body"`), and unexpected errors (`500`, `"Internal Server Error"`) without leaking stack traces or SQL errors.

## Database and Transaction Information

Schema is defined in `schema.sql` using native PostgreSQL (`pg.Pool`, no ORM):

- **`users`:** `id` (`SERIAL PK`), `name` (`VARCHAR(100) NOT NULL`), `email` (`VARCHAR(150) UNIQUE NOT NULL`), `password` (`TEXT NOT NULL`), `role` (`VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer'))`), `created_at`, `updated_at` (`TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP`).
- **`events`:** `id` (`SERIAL PK`), `title` (`VARCHAR(255) NOT NULL`), `description` (`TEXT NOT NULL`), `category` (`VARCHAR(100) NOT NULL`), `date` (`TIMESTAMPTZ NOT NULL`), `location` (`TEXT NOT NULL`), `total_seats` (`INTEGER NOT NULL CHECK (total_seats > 0)`), `available_seats` (`INTEGER NOT NULL`), `price` (`NUMERIC(12, 2) NOT NULL CHECK (price >= 0)`), `organizer_id` (`INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT`), `created_at`, `updated_at`, and `CHECK (available_seats >= 0 AND available_seats <= total_seats)`.
- **`bookings`:** `id` (`SERIAL PK`), `event_id` (`INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE`), `attendee_id` (`INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT`), `tickets_booked` (`INTEGER NOT NULL CHECK (tickets_booked > 0)`), `total_price` (`NUMERIC(20, 2) NOT NULL CHECK (total_price >= 0)`), `status` (`VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled'))`), `created_at`, `updated_at`.
- **Indexes & Triggers:** Indexes on `events(organizer_id)`, `events(created_at DESC)`, `bookings(event_id, status)`, and `bookings(attendee_id, created_at DESC)`; `BEFORE UPDATE` `update_timestamp()` trigger on all three tables; `BEFORE DELETE` `prevent_confirmed_event_delete()` trigger on `events`.
- **Transactions & Locking:** `src/config/transaction.repository.ts` wraps seat-mutating and event-mutation flows in `BEGIN` / `COMMIT` / `ROLLBACK` on a single `PoolClient` with `SELECT ... FOR UPDATE`.

## Testing Instructions

### Checks Executed & Verified in This Environment
- `npm run typecheck` (`tsc --noEmit`) — Passed (exit code `0`).
- `node scripts/check-deps.mjs` — Passed (`35` TS files, `7` external runtime imports, `15` direct packages, `146` locked entries).
- `node scripts/check-db.mjs` — Passed (verified live PostgreSQL connectivity and all `27` expected columns across `users`, `events`, and `bookings`).
- Non-destructive live `GET` probes on `https://event-hive-b-8-a-2.vercel.app/` (`/`, `/api/v1/events`, `/api/v1/events/3`, `/api/v1/events/abc`, `/api/v1/events/2147483647`, unauthenticated `/api/v1/bookings`, and an unmatched route) — Passed with expected HTTP statuses and JSON structures.
- Local API verification against `http://localhost:5000` (previously executed during development): organizer update (`200`), attendee event update/delete rejection (`403`), organizer delete + `404` check, attendee booking creation (`201`) + seat decrement, organizer self-booking rejection (`403`), booking list (`200`), `GET /api/v1/bookings/:id` (`200` / `403` / `404`), and booking cancellation (`200` / `403` / `409`) with seat restoration.

### Available Tests Not Executed in This Audit
- **Postman Collection (`tests/EventHive.postman_collection.json`):** Contains 66 sequential API requests (`00 Health`, `01 Auth`, `02 Events`, `03 Bookings`, `04 Past events`). Import into Postman, set `base_url` (e.g., `http://localhost:5000`), and run against a **dedicated test database** (never production).
- **Concurrency Test (`tests/concurrency.mjs`):** Run against a running server backed by a dedicated test database:
  ```bash
  node tests/concurrency.mjs
  ```
  (Supports `BASE_URL` environment variable; defaults to `http://localhost:5000`.)
- **Compiled Smoke Test (`scripts/smoke.mjs`):** Run `npm run build` followed by `node scripts/smoke.mjs`.

## Deployment Information

Configured for **Vercel** using the Express framework preset in `vercel.json`:
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "express",
  "installCommand": "npm ci --include=dev",
  "buildCommand": "npm run typecheck"
}
```
- `.vercelignore` excludes local `.env`, `node_modules`, `dist`, and `.git` artifacts from uploads; Vercel uses `src/app.ts` directly.
- Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `CORS_ORIGIN` in the Vercel project environment variables (do not set `PORT` on Vercel).
- Legacy `tsup` / prebuilt `dist` deployment examples are preserved separately in `deployment/` and are inactive.

## Assignment Requirement Coverage

- **10 Mandatory Endpoints:** All 10 required endpoints (`/api/v1/auth/signup`, `/api/v1/auth/login`, `/api/v1/events`, `/api/v1/events/:id`, `/api/v1/bookings`, `/api/v1/bookings/:id/cancel`) are implemented in Express routes and controllers.
- **Additional Implemented Endpoints:** `GET /` (health check) and `GET /api/v1/bookings/:id` (single booking lookup by owner).
- **Core Rules Verified in Source Code:** Role-based access control, ownership enforcement, `available_seats` initialization and recalculation, non-retroactive price updates, past-event guards, confirmed-booking delete protection, transaction-safe `FOR UPDATE` locking, parameterized SQL, and Zod validation.

## Important Notes

- **Use an Isolated Database for Tests:** Both `tests/EventHive.postman_collection.json` and `tests/concurrency.mjs` create test user accounts that remain in the database. Never run mutating test suites against a production database.
- **Additional Endpoint Scope:** `GET /api/v1/bookings/:id` is implemented beyond the 10 core assignment routes.
- **Validation vs. Ownership Order on `PATCH /api/v1/events/:id`:** Because `validateRequest(updateEventSchema)` executes as middleware before `eventService.update`, invalid or empty payloads return `400 Validation Error` prior to `404` existence or `403` ownership checks.
- **Nested Date Format in Booking Responses:** `GET /api/v1/bookings` and `GET /api/v1/bookings/:id` serialize `event.date` via PostgreSQL `json_build_object`, producing a `+00:00` UTC offset string instead of `Z`.
