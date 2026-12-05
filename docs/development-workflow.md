# Development workflow

## Local setup

Requirements: a current Node.js LTS release and npm.

```powershell
cd web
npm install
Copy-Item .env.example .env.local
```

Before running the app, set `BETTER_AUTH_SECRET` in `.env.local` to a new random value of at least 32 characters. Generate one with `node -p "require('node:crypto').randomBytes(32).toString('base64url')"` and paste it into the local file. Keep `BETTER_AUTH_URL` on a loopback origin, normally `http://localhost:3000`.

```powershell
npm run dev
```

The planner and local-auth data layer uses `better-sqlite3` with a separate local-only file at `web/data/medicaltrack-dev.sqlite`. It is created when server-side persistence is first opened. Never point app code at the generated scraper corpus database. SQLite-backed user data and local authentication must not be deployed. Supabase Auth, PostgreSQL, and tested RLS are required before production or multi-user use. Never commit real `.env` files or credentials.

## Available checks

Run commands from `web/`:

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

Use the smallest relevant check while implementing, then run all four before finalizing a feature. Browser tests should be added for user journeys where UI behavior or authorization boundaries warrant them.

## Feature gate (required)

For each milestone, in order:

1. Write scope and observable acceptance criteria in `docs/feature-status.md`.
2. Implement only that milestone.
3. Run targeted tests and checks; fix regressions caused by the change.
4. Run the full check set above before finalization.
5. Update the status entry with changed behavior, test results, and remaining limitations.
6. Only then begin the next feature. If blocked, record the failing command and evidence; do not disguise a failure as completion or move on.

## Change hygiene

- Keep changes focused and preserve unrelated files.
- Add tests for behavior, not implementation details.
- Treat generated lockfile changes as part of dependency changes; do not hand-edit them.
- Do not seed unreviewed exam facts or copy the scraped corpus into the application.
