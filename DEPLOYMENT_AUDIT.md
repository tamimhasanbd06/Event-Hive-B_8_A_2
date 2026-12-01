# EventHive — Dependency & Vercel Deployment Audit

**তারিখ:** ১ ডিসেম্বর ২০২৬  
**পর্যালোচনার ভিত্তি:** `EventHive_Tsup_Vercel_CLI.zip` (আগের সংশোধিত সংস্করণ)।  
**Scope:** dependency, type packages, lockfile, runtime/build setup, environment, Vercel. Interview video অন্তর্ভুক্ত নয়।

## ১. সারসংক্ষেপ

- ৩৫টি TypeScript source/declaration file, ৭টি external runtime import, ১৫টি direct dependency/devDependency এবং ১৬৬টি lockfile entry পরীক্ষা করা হয়েছে।
- কোনো undeclared external runtime import বা অনুপস্থিত প্রয়োজনীয় `@types` declaration package manifest-এ পাওয়া যায়নি। Zod এবং dotenv নিজেদের types সরবরাহ করে। Node built-in modules-এর জন্য `@types/node` যথেষ্ট।
- আগের `package.json`-এ tsup ছিল কিন্তু lockfile-এ ছিল না। তাই `npm ci` দিয়ে reproducible clean install নিশ্চিত ছিল না।
- মূল সংস্করণে native Vercel Express deployment নির্বাচন করেছি এবং `tsup`-কে optional workflow হিসেবে সংরক্ষণ করেছি। এটি আগের tsup নির্দেশনা থেকে একটি সচেতন পরিবর্তন; instructor বাধ্যতামূলক করলে README-র optional setup অনুসরণ করুন।
- npm নিজেই offline lockfile পুনর্গঠন করেছে; lockfile হাতে বানানো হয়নি। `npm ci --dry-run --offline --include=dev --ignore-scripts` exit 0।
- বাস্তব package install, strict typecheck, production build, smoke/API tests এবং Vercel deployment সফল বলে দাবি করা যাচ্ছে না। Registry DNS unavailable, offline cache-এ tarball অনুপস্থিত এবং এই environment Node 22.16.0, target Node 24.x।

## ২. Package-by-package inventory

| Package | Locked version | Classification | Audit |
|---|---:|---|---|
| bcrypt | 6.0.0 | Runtime | Declared; @types/bcrypt present; Linux native binding test pending |
| cors | 2.8.6 | Runtime | Declared; @types/cors present |
| dotenv | 18.0.10 | Runtime | Declared; bundled types |
| express | 5.3.0 | Runtime | Declared; Express 5; @types/express 5 present |
| jsonwebtoken | 9.0.3 | Runtime | Declared; @types/jsonwebtoken present |
| pg | 8.23.1 | Runtime | Declared; @types/pg present; optional pg-native not required |
| zod | 4.6.7 | Runtime | Declared; bundled types; tarball unavailable in offline cache |
| @types/bcrypt | 6.0.0 | Dev | Present |
| @types/cors | 2.8.19 | Dev | Present |
| @types/express | 5.0.6 | Dev | Present |
| @types/jsonwebtoken | 9.0.10 | Dev | Present |
| @types/node | 24.19.4 | Dev | Moved from runtime to dev; target Node 24 |
| @types/pg | 8.23.1 | Dev | Present |
| tsx | 4.23.15 | Dev | Present; watch development |
| typescript | 7.0.2 | Dev | Present; strict compilation; actual execution pending |
| tsup (optional, inactive) | 8.5.1 | Optional dev workflow | Earlier lock did not contain it; not active in main build; genuine installation required to enable |

প্রথম ১৫টির version আগের lockfile-এর resolved version থেকে exact pin করা হয়েছে; অযথা major upgrade/downgrade করা হয়নি। Manifest ও lockfile-এর root dependency groups এখন মেলে। ১৬৬টি locked entry-এর integrity metadata আছে (tarball integrity যাচাই installation ছাড়া সম্ভব নয়)। Windows/Linux optional native packages lock-এ রয়েছে; install-এ scripts/optional dependencies বাদ দেওয়া যাবে না। npm audit advisory scan করা যায়নি।

## ৩. সমস্যা এবং সংশোধন

| চিহ্নিত সমস্যা / ঝুঁকি | পরিবর্তন |
|---|---|
| tsup manifest-এ ছিল, lockfile-এ নেই | Native Express main profile; compiler build; tsup config ও legacy deployment আলাদা inactive examples; npm offline lock regeneration |
| Caret ranges থেকে ভবিষ্যতে version drift | আগের resolved version অনুযায়ী exact pin |
| @types/node runtime dependency | devDependencies-এ স্থানান্তর; Vercel install-এ dev অন্তর্ভুক্ত |
| Legacy Vercel config dist/server.js-এর উপর নির্ভরশীল | Active native Express preset, source entry src/app.ts; prebuilt dist upload লাগে না |
| Build script শুধু bundling করত, full type checking বাধ্যতামূলক ছিল না | Native build strict tsc; noEmitOnError; Vercel build gate npm run typecheck |
| Stale dist থেকে বিভ্রান্তি | scripts/clean.mjs, build-এর আগে dist clean |
| Node runtime mismatch | .nvmrc 24 এবং engines.node 24.x |
| Developer-এর জন্য package checks manual ছিল | scripts/check-deps.mjs: import, local path, manifest, required types, version/integrity metadata |
| bcrypt native binding/Express startup smoke test ছিল না | scripts/smoke.mjs: bcrypt, JWT, Zod, pg.Pool export, HTTP status ও validation; কোনো DB write নয় |
| Serverless entry local DB init চালায় না | scripts/check-db.mjs: বাস্তব credentials দিয়ে read-only connection/schema check; 27 required columns |
| Secret বা local build upload ঝুঁকি | .vercelignore excludes .env, node_modules, dist, .git; .env.example preserved |
| পুরোনো README-তে ভুল lock/build workflow | Updated setup, deployment, optional tsup instructions এবং verified/unverified distinction |

`src/`, `schema.sql` ও `tests/` আগের ZIP-এর সঙ্গে byte-for-byte directory diff-এ অপরিবর্তিত। কোনো API route, response structure, validation, auth, business logic বা database schema পরিবর্তন করা হয়নি।

## ৪. বাস্তবে চালানো যাচাই

| পরীক্ষা | ফল |
|---|---|
| `npm install --package-lock-only --offline --ignore-scripts --include=dev --no-audit --no-fund` | Exit 0; lock regenerated |
| `npm ci --dry-run --offline --include=dev --ignore-scripts --no-audit --no-fund` | Exit 0; 166 locked entries; install plan only |
| `node scripts/check-deps.mjs` | PASS: 35 TS files, 7 external runtime imports, 15 direct packages, 166 locked entries |
| Locked entries lacking integrity metadata | 0 |
| Source/declaration syntax / transpile | Global TypeScript 5.8.3, 35 files, 0 syntax/transpile errors; not strict typecheck |
| `node --check` on 6 new/existing mjs scripts | Passed syntax check |
| `npm ci --offline --include=dev --no-audit --no-fund` | Exit 1 ENOTCACHED, Zod 4.6.7 tarball absent |
| Registry connectivity | curl exit 6: Could not resolve host registry.npmjs.org |
| `npm run typecheck` | Exit 2 TS2688 (Node definitions not installed) |
| `npm run build` | Exit 1, dependency/type resolution errors; dist removed |
| Native bcrypt binary test, smoke, DB, API suites | Not executed: dependencies not installed; no isolated DB configured |
| npm audit, remote Vercel deployment | Not verified |

Local runtime is Node v22.16.0; engine warning is expected because target is 24.x. `npm ci --dry-run` does not fetch package binaries or run lifecycle scripts. These results do not certify build/runtime success.

## ৫. Windows PowerShell verification and deployment

1. Extract the ZIP into a clean folder. Keep existing Git history if updating the repo. Remove obsolete root `tsup.config.ts`, `vercel.native.json` if merging into an old directory; the new active configuration replaces legacy `vercel.json`.
2. Install Node 24.x LTS, check `node -v` and `npm -v`. Run these commands from the project root:

```powershell
npm ci --include=dev
npm ls --all
npm run verify
npm audit --omit=dev
```

Stop if installation, dependency audit, typecheck, build or smoke fails. Do not bypass strict checks or run `npm audit fix --force` indiscriminately. Do not ignore an actual vulnerability report.

3. Copy `.env.example` to `.env`; set real pooled PostgreSQL URL, random JWT secret (32+ characters), `JWT_EXPIRES_IN=7d`, local `PORT=5000`. Generate a random secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

4. Apply `schema.sql` to hosted PostgreSQL (Neon/Supabase/Aiven). Backup an existing DB first. Run `npm run check:db`, then `npm start`. Test the 10 endpoints and Postman collection against an isolated database. For mutating tests use a disposable DB and explicit `ALLOW_TEST_WRITES=1` as documented in README.
5. Install current Vercel CLI, log in, link project:

```powershell
npm i -g vercel
vercel login
vercel link
```

6. Vercel project settings: Framework Express; Node 24.x; project root; Install `npm ci --include=dev`; Build `npm run typecheck`; no custom output dir. Remove old legacy dashboard overrides. Add actual DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN and optional CORS_ORIGIN in correct Preview/Production environment. No PORT on Vercel. Preview and Production should ideally use separate databases.
7. Run `vercel`, verify `/` and `/api/v1/events`, authentication and other endpoints, and inspect runtime logs. Then `vercel --prod`. Update README with actual live URL. Do not claim live deploy without actual successful deployment.

## ৬. Optional instructor-required tsup setup

The recommended native edition intentionally does not require tsup, so its lockfile is synchronized. The prior ESM tsup configuration is retained as `deployment/tsup.config.ts.example`. If tsup is mandatory, restore with a network connection:

```powershell
npm install --save-dev --save-exact tsup@8.5.1
Copy-Item deployment/tsup.config.ts.example tsup.config.ts
npm pkg set 'scripts.build=tsup' 'scripts.prebuild=npm run typecheck'
npm ci --include=dev
npm run verify
```

This regenerates lockfile with the genuine dependency graph. Keep native Vercel config even when using tsup locally. If specifically required to deploy legacy dist using CLI, read `deployment/README.md`. That mode requires local build and dist upload, and was not executed here. Do not mix native and legacy configurations.

## ৭. Remaining blockers

Internet-enabled Node 24 install, strict typecheck and production build, actual native bcrypt test, PostgreSQL connectivity, runtime API tests, vulnerability scan, real Preview/Production Vercel deployment, public links and interview video are still pending. No guarantee of zero deployment errors can be given without these checks. The revised package/lockfile and preflight gates address the concrete configuration risks found without inventing successful runtime results.

Official references: https://vercel.com/docs/frameworks/backend/express ; https://vercel.com/docs/project-configuration/vercel-json ; https://vercel.com/docs/package-managers ; https://www.npmjs.com/package/tsup/v/8.5.1
