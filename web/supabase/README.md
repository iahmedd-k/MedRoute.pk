# Supabase

The web app uses Supabase Auth with cookie-based SSR sessions and the Supabase Data API for app data. User-owned rows are protected by PostgreSQL RLS; the browser receives only the project's publishable key. Never add a service-role key to app environment variables.

## Local configuration

Set these in ignored `web/.env.local` (or `web/.env`):

- `NEXT_PUBLIC_SUPABASE_URL`: the HTTPS project API URL, not a PostgreSQL URI.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the project's publishable key.
- `SUPABASE_DB_URL`: the server-only PostgreSQL connection URI for schema migrations and RLS tests.
- `SUPABASE_DB_CA_CERT`: optional local path to the trusted PEM root certificate.

In the Supabase Auth URL configuration, allow the local app callback `http://localhost:3000/auth/callback` (and any other local origin you actually use). Hosted projects may require email confirmation; configure the email template to use its `{{ .ConfirmationURL }}` link and ensure the callback URL is allow-listed.
For compatibility, the app also recognizes local aliases `SUPABASE_PROJECT_URL` and `SUPABASE_PUBLISH_EKY`. Only a publishable/anon key is promoted to the public client configuration; generic secret key variables are ignored.

## Database migrations and checks

From `web/`, run:

1. `npm run supabase:check` to verify a TLS-protected PostgreSQL connection.
2. `npm run supabase:migrate` to apply unapplied, versioned SQL files from `supabase/migrations/`.
3. `npm run supabase:rls-test` to run a rollback-only integration test against the configured project.

The migration runner uses a private migration ledger and a PostgreSQL advisory lock. It does not import or delete local SQLite files, scraper databases, or existing Supabase tables. Inspect the migration SQL before applying it to any project. The RLS test temporarily inserts test users and app rows inside a transaction, then rolls everything back.

Database connections always verify TLS. If the certificate chain is untrusted, download the root certificate from Supabase [Database Settings](https://supabase.com/docs/guides/database/connecting-to-postgres#ssl) and set `SUPABASE_DB_CA_CERT`. Do not disable certificate verification. Commands do not print credentials.

Keep development seed data explicit and non-production. Workbook and scraped data are not approved app content by default.
