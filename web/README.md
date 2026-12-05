# MedicalTrack web app

The MedicalTrack web app uses Next.js App Router, React, TypeScript, Tailwind CSS, Supabase Auth, and Supabase PostgreSQL. The workspace map is in `../README.md`; architecture and feature workflow live in `../docs/`.

## Requirements

- Node.js 22 or later
- npm

## Install and configure

```powershell
npm install
Copy-Item .env.example .env.local
```

Set the following in the ignored `.env.local` file:

- `NEXT_PUBLIC_SUPABASE_URL`: the HTTPS project API URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the project's publishable key.
- `SUPABASE_DB_URL`: the server-only PostgreSQL connection URI for migrations and RLS verification.
- `SUPABASE_DB_CA_CERT`: optional local path to the project's trusted PEM root certificate.

Do not use the PostgreSQL URI as the app URL. Never add a service-role key to app environment settings or paste secrets into chat. Configure the Supabase Auth redirect allow-list to include `http://localhost:3000/auth/callback` (and any other local callback origin you use).
For compatibility with an existing local `.env`, `SUPABASE_PROJECT_URL` and `SUPABASE_PUBLISH_EKY` are accepted as aliases for the two public settings. The app validates that the key is publishable/anon before exposing it to the client; a generic `PROJECT_KEY` is never read.
Set the public values before starting Next.js; `NEXT_PUBLIC_` settings are embedded into the client bundle at build time.

Before starting the app, apply the schema and verify its policies:

```powershell
npm run supabase:check
npm run supabase:migrate
npm run supabase:rls-test
npm run dev
```

Open `http://localhost:3000`. If Supabase email confirmation is enabled, new users must confirm their email before signing in.

## Quality checks

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

The test command permits an empty suite during initial setup. Add focused tests with each feature; do not treat an empty test run as feature coverage.

## Data and privacy boundary

The app uses Supabase Auth and the Supabase Data API with a publishable key and per-request SSR cookies. PostgreSQL RLS is the authorization boundary for user profiles, plans, availability blocks, and study sessions. The direct database URL and CA certificate are used only by server-side migration/verification scripts. No service-role key is used by the app.

Better Auth and the app's SQLite runtime have been removed. Existing SQLite files, if present, are intentionally left untouched and are not imported. The scraper/reference database at `../MedRouteData/Data/centralized_data/medicaltrack_central.db` is a separate corpus and is never used for app persistence.

The migration does not copy local users or data. Existing local-auth users must register again. Shared workbook or scraped data is not automatically approved app content.

## Feature workflow

Implement one feature at a time. Define acceptance criteria, implement, test, update `../docs/feature-status.md`, and finalize before starting another feature. See `../AGENTS.md` and `../.github/copilot-instructions.md`.
