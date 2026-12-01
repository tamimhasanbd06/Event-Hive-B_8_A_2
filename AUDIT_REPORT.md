> HISTORICAL AUDIT: See DEPLOYMENT_AUDIT.md for the current package and deployment verification. The older tsup configuration is no longer active.

# EventHive — Assignment 2 Audit Report

**তারিখ:** ১ ডিসেম্বর ২০২৬ | **Scope:** `Event management.zip` বনাম দেওয়া EventHive Requirements Specification; Technical Interview Video বাদ।

## সিদ্ধান্ত

প্রজেক্টের ১০টি নির্ধারিত API, তিনটি database table এবং মূল business logic source code-এ উপস্থিত। কয়েকটি contract/deployment সমস্যা সংশোধন করা হয়েছে। তবে dependency installation, full build, live PostgreSQL এবং Vercel deployment সম্পন্ন করে যাচাই করা যায়নি। তাই ১০০% runtime pass বা পূর্ণ নম্বরের নিশ্চয়তা দেওয়া হচ্ছে না।

## Endpoint-by-endpoint audit

| API | Source review | HTTP contract এবং logic |
|---|---|---|
| POST /api/v1/auth/signup | Match, untested | 201, role default attendee, unique email 409, validation 400, bcrypt 10 rounds, response-এ password নেই |
| POST /api/v1/auth/login | Match, untested | 200 token ও user, invalid credentials 401, একই error message, JWT id ও role |
| POST /api/v1/events | Match, untested | 201, organizer only, organizer_id JWT থেকে, available_seats = total_seats, numeric string price |
| GET /api/v1/events | Match, untested | Public, ILIKE title/description, newest first, empty array |
| GET /api/v1/events/:id | Match, untested | Public, nested organizer id/name/email, 400 invalid ID, 404 missing |
| PATCH /api/v1/events/:id | Corrected, untested | 200, existence → ownership → body validation, confirmed sold হিসাব করে capacity, old price preserved, empty patch 400 |
| DELETE /api/v1/events/:id | Match + DB guard added, untested | 200 data null, confirmed থাকলে 400, cancelled cascade, ownership |
| POST /api/v1/bookings | Match, untested | 201, 404 event, 403 own event, past/insufficient 400, transactional inventory ও exact decimal calculation |
| GET /api/v1/bookings | Corrected, untested | 200 only own, newest first, nested event exact fields, JS Date দিয়ে UTC ISO timestamp |
| PATCH /api/v1/bookings/:id/cancel | Match, untested | 200, ownership, 409 duplicate, past event 400, seats restore once, transaction |

## Stack and database audit

- Express 5, strict TypeScript, noImplicitAny, modular route/controller/service/repository, raw parameterized SQL and native pg.Pool present.
- bcrypt 10, JWT HS256 signed with secret and verified with algorithm restriction; raw and Bearer Authorization accepted. `req.user` type declaration present.
- Central error middleware, AppError, Zod schemas, consistent success/error envelopes present. Unexpected errors do not expose SQL errors or stack traces in responses.
- `users`, `events`, `bookings` schema contains required columns, primary keys, uniqueness, NOT NULL, checks, FK, seat bounds, decimal columns, timestamps and update triggers. `bookings.event_id` ON DELETE CASCADE; confirmed deletion additionally blocked by new trigger. Existing DB actual schema not inspected.
- All API seat-changing operations use transactions, event row locks and rollback. Runtime concurrency and DB integrity must be verified. Existing booking totals use the original price.
- Package lock declares Express 5.3.0 and TypeScript 7.0.2; versions retained as supplied, not installed in this environment. Node 24.x selected to align with current @types/node and deployment target.

## Changes applied

| File(s) | Change |
|---|---|
| `vercel.json`, `.vercelignore` | Express preset, install dev dependencies with npm ci, exclude local secrets/build/dependencies. Native `src/app.ts` default export retained. |
| `.env.example`, `.gitignore` | Safe placeholder environment and ignored .venv/venv/.vercel; original real .env excluded from delivery. |
| `package.json`, `package-lock.json` | Node 24.x pinned, package/lock metadata synchronized, test scripts added. |
| `src/modules/booking/*` | Removed undocumented GET /api/v1/bookings/:id; booking history nested date normalized to UTC ISO without adding fields. If you used the extra endpoint elsewhere, that client must use the specified booking history route instead. |
| `src/modules/event/*`, `src/middleware/validate.middleware.ts` | PATCH checks resource existence and ownership before body validation; reusable validation and inferred update type. |
| `src/config/index.ts` | Missing env throws a clear configuration error instead of explicitly terminating serverless process. |
| `schema.sql` | Atomic schema script and confirmed-event-delete database guard, no reset. Existing schema differences require manual migration if any. |
| `tests/regression.mjs` | Additional runnable contract, date, permission, inventory and cleanup checks. Existing 66-request Postman collection and concurrency script retained. |
| `README.md` | Setup, env table, deployment steps, test steps, all 10 API request/response examples, pending deployment and video links. |

## Verification evidence

| Check | Result |
|---|---|
| Original source reviewed | Completed |
| Required routes found | 10 of 10 |
| Original Postman collection | 66 requests present, not executed |
| TypeScript syntax-only transpilation | 34 files, 0 errors, global TypeScript 5.8.3 (not full typecheck) |
| `node --check tests/regression.mjs` / `tests/concurrency.mjs` | Passed |
| package/lock root metadata | Passed |
| `npm ci --include=dev` | Timed out in audit environment |
| `npm ci --offline --include=dev` | ENOTCACHED: zod tarball missing |
| `npm run build` | Failed TS2688: Node type definitions unavailable due to incomplete installation |
| Full strict typecheck, API, PostgreSQL, concurrency, regression tests | Not verified |
| Public Vercel live deployment | Not performed/verified |
| Public GitHub link | Not verified |
| Git commits | Original ZIP Git history shows 7 commits; assignment recommends at least 10 meaningful commits. No artificial commits created. |
| Interview video | Excluded by instruction; required by assignment for final submission |

## Security and repository hygiene

Original ZIP includes `.env`; its values were not used, printed or copied. Rotate the DB credential and JWT secret before public deployment. The Git index contains 1,489 unrelated `.venv/` files, not included in the clean delivery. Use `git rm -r --cached --ignore-unmatch .venv` in the existing repository. Keep original `.git` history; do not initialize a replacement repository. Inspect Git history for secrets before making public. No GitHub or Vercel changes were made remotely.

## Deployment gate

1. Extract clean ZIP into your existing Git repo, preserve its `.git` and local `.env` (rotate secrets).
2. Node 24: `npm ci --include=dev` → `npm run typecheck` → `npm run build`.
3. Create isolated Neon database/branch, run `schema.sql`, start local API, run all Postman checks, regression and concurrency tests, and verify expired token/rollback/database constraints.
4. Push reviewed code; import existing repo into Vercel, Express preset, Node 24.x, default Express build/output settings. Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` and optional `CORS_ORIGIN`; initialize target database first.
5. On preview deployment, run tests against isolated preview DB. On production, check `/` and `/api/v1/events`, ensure public URL works incognito. Update README with actual live URL and public repository link. User will provide own interview video link.

**Assignment deadline:** ২ ডিসেম্বর ২০২৬, রাত ১১:৫৯ (৬০ নম্বরের deadline), assignment specification অনুযায়ী।

Vercel sources: https://vercel.com/docs/frameworks/backend/express ; https://vercel.com/docs/project-configuration/vercel-json ; https://vercel.com/docs/functions/runtimes/node-js/node-js-versions

## Follow-up: tsup + Vercel CLI (supersedes prior deployment instructions)

Added tsup 8.5.1 as devDependency, requested scripts, src include/exclude settings, ESM-only bundler configuration, default Express handler export with direct-run guard, requested legacy Vercel configuration and dist upload allowlist. Native Express config retained as `vercel.native.json` for Git deployments. ESM only avoids the supplied ESM banner invalidating CJS output. npm registry DNS failed (EAI_AGAIN); original lockfile is not yet synchronized. Run `npm install --include=dev`, `npm run typecheck`, `npm run build`, `npm start`, then CLI deployment as documented in README. Actual build, API runtime tests, and deployment remain unverified.
