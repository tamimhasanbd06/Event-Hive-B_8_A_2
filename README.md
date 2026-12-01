# EventHive – Event & Ticket Booking API

A modular Express 5 API built with strict TypeScript, PostgreSQL (`pg.Pool`), bcrypt and JWT. Attendees can browse events, book and cancel tickets; organizers can additionally manage their own events. No ORM is used. The assignment's ten endpoint contracts are documented below.

**Live deployment URL:** Pending — replace with the actual public Vercel URL after deployment.  
**Interview video URL:** Pending — add your own public video link before final submission.  
**GitHub repository:** Keep your existing public repository and commit history; update the README with its public URL.

## Local setup and deployment (recommended, lockfile-synchronized)

Use Node.js **24.x LTS** (`.nvmrc` and `engines.node` match). This edition retains the exact original installed-version records and uses the TypeScript compiler rather than requiring an additional bundler. No API contracts or business logic changed during the dependency audit.

```powershell
npm ci --include=dev
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npm run verify
```

Edit `.env` before starting the app. Use a fresh secret, never a placeholder or a secret from the original ZIP. Apply `schema.sql` using the Neon/Supabase PostgreSQL SQL editor before testing; backup an existing database first. For Vercel use the provider's pooled TLS connection URL. Run the following read-only check, then start the server:

```powershell
npm run check:db
npm start
```

`npm run dev` uses tsx watch. `npm run build` cleans dist and compiles the strict TypeScript sources to `dist/server.js`; emit is disabled on compiler errors. `npm run verify` runs the dependency audit, strict typecheck, build and a local smoke test that does not access the database. Run `npm ls --all` and `npm audit --omit=dev` when internet access is available; investigate advisories instead of forcing major upgrades.

| Environment variable | Meaning |
|---|---|
| `DATABASE_URL` | Provider's pooled PostgreSQL TLS connection URL |
| `JWT_SECRET` | Fresh random secret, minimum 32 characters |
| `JWT_EXPIRES_IN` | Expiry e.g. `7d` |
| `PORT` | Local only, default 5000 |
| `NODE_ENV` | Local development/test; Vercel manages production |
| `CORS_ORIGIN` | Optional frontend origin; default http://localhost:3000 |

## Native Express deployment on Vercel

The active `vercel.json` uses the native Express preset and a strict typecheck build gate. Vercel recognizes `src/app.ts`, which exports the Express handler; it builds the function from source rather than relying on a prebuilt `dist/server.js`. `src/server.ts` remains the local production listener. No legacy `builds`/`routes` are active. Do not upload `node_modules`, `.env`, or locally built dist; Linux resolves native bcrypt and platform-specific dependencies during installation.

1. Confirm `npm ci --include=dev`, `npm run verify`, `npm run check:db` and the integration tests pass on Node 24. Keep the existing `.git` directory and commit the synchronized lockfile. If replacing the previous project, delete its old root `tsup.config.ts` and `vercel.native.json` or start from this clean directory with your existing Git history.
2. Apply `schema.sql` to the target database; this project does not automatically create tables on Vercel. Create separate Preview and Production databases/secrets when possible.
3. Install the current Vercel CLI (`npm i -g vercel`; native Express requires 47.0.5 or later), `vercel login`, then `vercel link`. In Project Settings select Express, Node.js 24.x, correct project root, and remove old dashboard build/output overrides. Use the supplied configuration: install `npm ci --include=dev`, build `npm run typecheck`, no custom output directory.
4. Add `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` and optional `CORS_ORIGIN` in Project Settings > Environment Variables for the correct deployment environments. Do not set PORT on Vercel.
5. Run `vercel` for Preview; inspect logs and test `/` plus `/api/v1/events` and protected endpoints with Postman. After verification run `vercel --prod`. Update the live URL above with the real URL. Git-based deployment is supported as well.

Official references: https://vercel.com/docs/frameworks/backend/express and https://vercel.com/docs/project-configuration/vercel-json.

### Optional tsup workflow (only if required by your instructor)

The earlier requested tsup config and legacy Vercel config are preserved in `deployment/` as examples, not active configs. The default avoids a missing tsup lock entry and reduces bundling complexity. To restore tsup with a real registry connection:

```powershell
npm install --save-dev --save-exact tsup@8.5.1
Copy-Item deployment/tsup.config.ts.example tsup.config.ts
npm pkg set 'scripts.build=tsup' 'scripts.prebuild=npm run typecheck'
npm ci --include=dev
npm run verify
```

Keep native Vercel configuration for Git deployments even with tsup local builds. If using legacy dist-based CLI deployment specifically, read `deployment/README.md` first. The examples have not been built or deployed in this environment; tsup is not required in the native edition.

## Test instructions

Use an isolated test database. Test accounts remain; if a test fails, fixture events/bookings may also remain. Do not run the mutating suites against production.

- Import `tests/EventHive.postman_collection.json` in Postman, set collection `base_url` to the local or preview URL (no trailing slash), and run all 66 requests in order using Collection Runner. Check all assertions, not just HTTP status.
- Additional regression tests check exact keys, UTC timestamps, status precedence, decimal prices, past cancellations, capacity, ownership and cascade behavior. Run with the server already running. PowerShell:

```powershell
$env:BASE_URL = "http://localhost:5000"
$env:ALLOW_TEST_WRITES = "1"
npm run test:regression
npm run test:concurrency
```

- Bash equivalent: `ALLOW_TEST_WRITES=1 BASE_URL=http://localhost:5000 npm run test:regression`; `BASE_URL=http://localhost:5000 npm run test:concurrency`.
- For expiration, sign a test token with an already elapsed `exp` using the isolated environment secret, call a protected route and confirm 401. Verify DB constraints, timestamps and rollback with disposable fixtures. Confirm seat invariant `available_seats = total_seats - SUM(confirmed tickets_booked)`.
- Run the same suites after `npm start` and on a preview deployment. After production deployment run read-only smoke checks and only deliberately authorized test writes.

## Architecture and business rules

`src/modules/{auth,event,booking}` contains separate routes, controllers, services and repositories. Event operations, booking creation and cancellation use transactions and consistent row locking. Existing booking prices remain fixed after event price changes. Both raw and Bearer Authorization headers are accepted. Validation and central error handling return safe JSON; SQL placeholders bind request values. Database constraints, FKs, timestamps, indexes and the confirmed-event delete guard are defined in `schema.sql`.

## API contract (assignment specification)

The following endpoint examples are from the provided EventHive assignment specification and describe the target API contract. All paths are literal, and actual IDs/timestamps/tokens depend on the database.

## 🌐 API Endpoints Specification (10 Endpoints)

### 🔹 Authentication Module

#### 1. User Registration

- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Request Body:** `role` is optional and defaults to `attendee` when omitted. Only `attendee` and `organizer` are accepted.
  ```
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
- **Success Response (201 Created):**
  ```
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer",
      "created_at": "2026-11-15T09:00:00.000Z",
      "updated_at": "2026-11-15T09:00:00.000Z"
    }
  }
  ```
- **Error Cases:** `400` validation failure · `409` email already registered

#### 2. User Login

- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Request Body:**
  ```
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
- **Success Response (200 OK):**
  ```
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com",
        "role": "organizer"
      }
    }
  }
  ```
- **Error Cases:** `400` validation failure · `401` invalid email or password (use the same message for both cases)

---

### 🔹 Events Module

#### 3. Create Event

- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer` role only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
- **Request Body:**
  ```
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500.00
  }
  ```
- **Success Response (201 Created):**
  ```
  {
    "success": true,
    "message": "Event created successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
  > 💡 **Developer Hint:** Extract `organizer_id` securely from the decoded JWT token (`req.user.id`), never from the request body. Initialize `available_seats = total_seats`.
- **Error Cases:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

#### 4. Get All Events (With Optional Search Query)

- **Endpoint:** `GET /api/v1/events` (or `GET /api/v1/events?search=TypeScript`)
- **Access:** Public
- **Query Parameters & Rules:**
  - `search` *(optional)*: Case-insensitive partial match (`ILIKE`) on `title` or `description`. When omitted, return all events ordered by `created_at` descending (newest first).
- **Success Response (200 OK):**
  ```
  {
    "success": true,
    "message": "Events retrieved successfully",
    "data": [
      {
        "id": 1,
        "title": "TypeScript Advanced Architecture",
        "description": "Deep dive into enterprise TS patterns and modular design.",
        "category": "tech",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub",
        "total_seats": 50,
        "available_seats": 50,
        "price": "1500.00",
        "organizer_id": 1,
        "created_at": "2026-11-15T10:30:00.000Z",
        "updated_at": "2026-11-15T10:30:00.000Z"
      }
    ]
  }
  ```
  > 💡 An empty result returns `200` with `"data": []`.

#### 5. Get Single Event by ID

- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public
- **Success Response (200 OK):**
  ```
  {
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "organizer": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com"
      },
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
  > 💡 **Developer Hint:** If you are comfortable with SQL `JOIN`, you can fetch the event and organizer in a single query. Otherwise, query the `events` table first, then query the `users` table by `organizer_id`, and attach the `organizer` object using JavaScript/TypeScript object manipulation.
- **Error Cases:** `400` invalid id · `404` event not found

#### 6. Update Event

- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` role who created the event; any other user gets `403`)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
- **Updatable fields:** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required).
- **Request Body:**
  ```
  {
    "title": "TypeScript Masterclass",
    "total_seats": 60
  }
  ```
  > 💡 **Developer Hint:** Only the fields present in the request body should be changed. Build the `SET` part of your `UPDATE` query dynamically from the provided fields, and keep every value parameterized (`$1, $2, ...`). Never insert user input directly into the SQL text.
  >
  > ⚠️ **Business Rule (Seat Adjustment):** Count the confirmed tickets already sold for the event (the sum of `tickets_booked` for its bookings with status `confirmed`). When `total_seats` is updated, set `available_seats = new_total_seats - sold`. If `total_seats` is not part of the request, `available_seats` stays unchanged. If that value would be negative (the new total is lower than the tickets already sold), reject with `400 Bad Request`.
  >
  > *Example:* an event has 50 seats and 10 are sold. Updating `total_seats` to 60 gives `available_seats = 50`.
  >
  > Changing `price` affects only future bookings. Existing bookings keep their original `total_price`.
- **Success Response (200 OK):** *(the example assumes no tickets have been sold yet)*
  ```
  {
    "success": true,
    "message": "Event updated successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Masterclass",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 60,
      "available_seats": 60,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T11:00:00.000Z"
    }
  }
  ```
- **Error Cases:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

#### 7. Delete Event

- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` role who created the event)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
- **Business Rule:** Before deleting, check whether the event has any bookings with status `confirmed`. If any exist, prohibit deletion and return `400 Bad Request` to preserve booking history. Otherwise delete the event. Any remaining `cancelled` bookings of that event are removed together with it (cascade delete).
- **Success Response (200 OK):**
  ```
  {
    "success": true,
    "message": "Event deleted successfully",
    "data": null
  }
  ```
- **Error Cases:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 🔹 Bookings Module

#### 8. Book Event Tickets

- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
- **Request Body:**
  ```
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
- **Business Rules:**
  1. Find the event by `event_id`. If not found, return `404 Not Found`.
  2. If the event's `organizer_id` equals `req.user.id`, return `403 Forbidden` (organizers cannot book their own events).
  3. If the event `date` has already passed, return `400 Bad Request`.
  4. Check if `available_seats >= tickets_booked`. If insufficient, return `400 Bad Request` (Sold Out / Insufficient seats).
  5. Calculate `total_price = event.price * tickets_booked`.
  6. Decrement `available_seats` on the event and insert the booking record with status `confirmed`.
- **Success Response (201 Created):**
  ```
  {
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T11:15:00.000Z"
    }
  }
  ```
- **Error Cases:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

#### 9. Get User Bookings

- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (any authenticated user; returns only the bookings of `req.user.id`, newest first)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
- **Success Response (200 OK):**
  ```
  {
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
      {
        "id": 1,
        "event": {
          "id": 1,
          "title": "TypeScript Masterclass",
          "date": "2026-12-10T10:00:00.000Z",
          "location": "Dhaka Tech Hub"
        },
        "tickets_booked": 2,
        "total_price": "3000.00",
        "status": "confirmed",
        "created_at": "2026-11-15T11:15:00.000Z"
      }
    ]
  }
  ```
  > 💡 **Developer Hint:** You can populate the nested `event` object using a SQL `JOIN`, or by querying the user's bookings first, fetching the matching events from the `events` table, and structuring the nested `event` object using JavaScript/TypeScript object manipulation. An empty list returns `200` with `"data": []`.
- **Error Cases:** `401` missing/invalid token

#### 10. Cancel Booking

- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (any authenticated user, attendee or organizer, who owns the booking)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
- **Business Rules:**
  1. Find the booking. If it does not exist, return `404 Not Found`. If it exists but `attendee_id` is not `req.user.id`, return `403 Forbidden`.
  2. If the booking status is already `cancelled`, return `409 Conflict`.
  3. If the event `date` has already passed, return `400 Bad Request` (a booking cannot be cancelled after the event has started).
  4. Update the booking status to `cancelled` and add `tickets_booked` back to the event's `available_seats`.
- **Success Response (200 OK):**
  ```
  {
    "success": true,
    "message": "Booking cancelled successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "cancelled",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T12:00:00.000Z"
    }
  }
  ```
- **Error Cases:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## 🚨 Response Patterns & HTTP Status Codes

- **Standard Success Response Structure:**
  ```
  {
    "success": true,
    "message": "Operation description",
    "data": {}
  }
  ```
- **Standard Error Response Structure:**
  ```
  {
    "success": false,
    "message": "Validation Error",
    "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
  }
  ```
  > Business-rule failures (for example sold out, or deletion blocked) return a clear `message` such as `"Insufficient available seats for this event"`. The `errors` array is optional for them. Never expose stack traces or raw SQL errors.
- **HTTP Status Codes Reference:**
  - `200 OK`: Successful `GET`, `PATCH`, `DELETE` requests.
  - `201 Created`: Successful `POST` request resulting in resource creation.
  - `400 Bad Request`: Zod validation failure, invalid input, sold-out/insufficient seats, booking or cancelling for an event that already passed, `total_seats` lower than tickets sold, or deletion prohibited due to active bookings.
  - `401 Unauthorized`: Missing, expired, or invalid JWT token.
  - `403 Forbidden`: Valid token but insufficient role permissions, an organizer booking their own event, or attempting to access/modify resources owned by another user.
  - `404 Not Found`: Requested resource (`event`, `booking`, `user`) does not exist.
  - `409 Conflict`: Duplicate unique email, or conflicting state (e.g., cancelling an already cancelled booking).
  - `500 Internal Server Error`: Unexpected server or database failure.

---


## Verification status

The dependency audit is documented in `DEPLOYMENT_AUDIT.md`. The synchronized package lock was regenerated offline by npm 10.9.2; `npm ci --dry-run --offline --include=dev --ignore-scripts` and the source import audit passed. These are static/plan checks, not a real dependency installation. Full offline installation failed with ENOTCACHED (Zod tarball); registry DNS is unavailable here. Full strict typecheck, production build, smoke test, Postman, database checks and Vercel deployment must be run on Node 24 with network access. Earlier audit reports are historical, not proof of successful execution.
