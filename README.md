# EventHive

Express 5 / strict TypeScript / PostgreSQL (`pg.Pool`) backend for event ticket booking. Routes, controllers, services and repositories are separate; SQL and transaction commands are confined to repositories. Existing project layout retained.

## Setup

1. Use Node 22 or 24. Run `npm ci`.
2. Copy `.env.example` to `.env`, supplying your own PostgreSQL URL and strong JWT secret. Do not commit `.env`. Preserve the existing NeonDB credentials when merging into an existing project.
3. On a **new empty database**, execute `schema.sql`. Existing project database already has the schema; do not reset it. Use a separate test branch/database for tests.
4. Run `npm run typecheck`, `npm run build`, `npm run dev`. Default port 5000. Production: `npm run build` then `npm start`.

## API

All assignment routes are prefixed `/api/v1`. JSON request bodies use snake_case. Protected routes accept both `Authorization: Bearer TOKEN` and `Authorization: TOKEN`.

| Method | Path | Access | Body |
|---|---|---|---|
| POST | /auth/signup | Public | name, email, password, optional role |
| POST | /auth/login | Public | email, password |
| POST | /events | Organizer | title, description, category, date, location, total_seats, price |
| GET | /events | Public | optional query search |
| GET | /events/:id | Public | none |
| PATCH | /events/:id | Owner organizer | at least one create field |
| DELETE | /events/:id | Owner organizer | none |
| POST | /bookings | Authenticated | event_id, tickets_booked |
| GET | /bookings | Authenticated | none |
| PATCH | /bookings/:id/cancel | Booking owner | none |

Success: `{ "success": true, "message": "...", "data": ... }`. Validation errors use `success:false`, message and errors array. Business errors use 400/401/403/404/409 as specified. Money is returned as decimal strings. Event rows are locked before booking, cancellation, capacity updates and deletion; cancellation locks the booking after the event. Transactions use one client with rollback and release.

## Testing, in order

1. Typecheck and build; start server. Confirm required tables.
2. Import `tests/EventHive.postman_collection.json` in Postman. Set collection `base_url`. Run in listed order; health request generates a unique run ID and dates. Each request includes body, authorization, expected HTTP status and assertions. Stop on failure. The collection creates test accounts and removes its events; accounts remain. Never use production.
3. Run `node tests/concurrency.mjs` with server running and test database configured. Optional BASE_URL environment variable overrides localhost. Tests competing seat reservations and double cancellation.
4. Manually verify expired JWT, SQL injection inputs, missing fields, database timestamp refresh across transactions, past-event cancellation (book future event, move date to past, then cancel must return 400), and transaction rollback on forced insert failure in isolated database. Verify DB seats equal capacity minus confirmed ticket sum. Inspect exact response fields against original assignment.
5. Stop dev server, run `npm start`, repeat tests against compiled code. Deploy only after tests pass.

## Submission

Live deployment URL: pending (Render/Railway/Vercel).
Interview video URL: pending. Explain the code yourself; assignment requires original work. Public GitHub repository and meaningful commit history must be completed by the developer. Do not fabricate commits.

## Verification status of this ZIP

Source implementation supplied, not yet certified. Dependency install in the generation environment was blocked (offline cache miss and online attempt timed out), so full TypeScript compilation and runtime tests could not be verified here. Previous user environment build/startup only applies to the earlier version. No live database was accessed. Run the tests above before relying on this code.
