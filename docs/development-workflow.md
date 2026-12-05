# Development workflow

## Local setup

Requirements: Node.js 22 or later and npm.

```powershell
cd web
npm install
Copy-Item .env.example .env.local
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the ignored environment file for app Auth and Data API requests. For schema work, also set the server-only `SUPABASE_DB_URL` and optional `SUPABASE_DB_CA_CERT`. For server-only Study AI/OCR and Resend email digests, set `GEMINI_API_KEY`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` in your ignored `.env` / `.env.local` file. The app URL is the HTTPS Supabase project API URL; it is not the PostgreSQL connection URI. Never add a service-role key or API secret to client code or browser configuration.
For compatibility, `SUPABASE_PROJECT_URL` and `SUPABASE_PUBLISH_EKY` are accepted aliases; only a recognized publishable/anon key can be exposed. A generic `PROJECT_KEY` is not used.
Set the public values before starting Next.js because `NEXT_PUBLIC_` variables are embedded into the client bundle at build time.

Configure Supabase Auth's redirect allow-list for the local callback URL `http://localhost:3000/auth/callback`. For hosted projects with email confirmation enabled, confirm that the email template redirects to this callback.

```powershell
npm run supabase:check
npm run supabase:migrate
npm run supabase:rls-test
npm run supabase:seed
npm run supabase:seed:catalog
npm run dev
```

`supabase:migrate` applies versioned SQL migrations using a TLS-verified server-side database connection. `supabase:rls-test` verifies two-user row isolation and anonymous denial in a transaction that rolls back. The app itself uses Supabase Auth SSR cookies and the publishable key; PostgreSQL row access is enforced by RLS.

Better Auth and local SQLite runtime code have been removed. Any existing local SQLite files are intentionally left untouched and are not imported. The scraper corpus database remains separate and must never be used for app persistence. Do not copy unreviewed workbook or scraped facts into published content.

## Available checks

Run commands from `web/`:

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

Use the smallest relevant check while implementing, then run all four before finalizing a feature. Browser checks should cover user journeys and authorization boundaries where practical.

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
