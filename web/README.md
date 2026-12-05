# MedicalTrack web app

The MedicalTrack web app is built with Next.js App Router, React, TypeScript, and Tailwind CSS. The workspace-level project map is in `../README.md`; architecture and feature workflow live in `../docs/`.

## Requirements

- Node.js 22 or later
- npm

## Install and run

```powershell
npm install
Copy-Item .env.example .env.local
```

Before starting the app, replace the blank `BETTER_AUTH_SECRET` in `.env.local` with a newly generated random value of at least 32 characters. Keep `BETTER_AUTH_URL` set to `http://localhost:3000`.

```powershell
npm run dev
```

Open `http://localhost:3000`.

## Quality checks

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

The test command permits an empty suite during initial setup. Add focused tests with each feature; do not treat an empty test run as feature coverage.

## Local development authentication, SQLite, and future Supabase

Local email/password authentication uses Better Auth. Copy `.env.example` to `.env.local`, generate a new high-entropy `BETTER_AUTH_SECRET` of at least 32 characters, and keep `BETTER_AUTH_URL` on a loopback address such as `http://localhost:3000`. Do not use real or reused passwords; email verification is not configured.

Authentication and planner records use `better-sqlite3` in `data/medicaltrack-dev.sqlite`, created lazily by server-only code. Local auth accepts only loopback HTTP URLs and refuses production mode. The database must not read or write `../MedRouteData/Data/centralized_data/medicaltrack_central.db`, the separate scraped-reference index. Do not deploy SQLite-backed user data or claim multi-user privacy. Supabase is not connected; migrate authentication and user-owned data to Supabase Auth/PostgreSQL with tested RLS before production or multi-user use. Never commit real credentials; service-role secrets must remain server-only.

### Optional Supabase database connection check

The app does not use Supabase yet. To test a Supabase PostgreSQL connection without migrating or changing app data, put the database URI from your Supabase project's **Connect** settings in `SUPABASE_DB_URL` in the ignored `.env.local`, then run:

```powershell
npm run supabase:check
```

The command loads `.env.local` and `.env` (or uses an already-set process variable), enforces TLS with certificate verification, then runs only `SELECT 1`. It reads `SUPABASE_DB_URL`; a PostgreSQL URI in `SUPABASE_URL` is accepted as a fallback. If verification reports an untrusted certificate chain, download the root certificate from Supabase **Database Settings → SSL Configuration**, set `SUPABASE_DB_CA_CERT` to its local path, and retry. Never disable certificate verification. The command never reads `.env.example`, prints the connection URI, or uses a service-role key. The example file intentionally leaves connection settings blank. Do not commit the real URI or certificate path; rotate the database password if it has been exposed.

## Feature workflow

Implement one feature at a time. Define acceptance criteria, implement, test, update `../docs/feature-status.md`, and finalize before starting another feature. See `../AGENTS.md` and `../.github/copilot-instructions.md`.
