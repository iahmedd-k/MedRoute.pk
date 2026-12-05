# Supabase

No Supabase project or application schema is configured yet. Local development authentication currently uses Better Auth and the separate local SQLite file; it is not production-ready or a multi-user privacy boundary. Supabase Auth and PostgreSQL are required before production or multi-user use.

For an optional connectivity check only, set `SUPABASE_DB_URL` in the ignored `web/.env.local` or `web/.env` from the project's **Connect** settings, then run `npm run supabase:check` from `web/`. A PostgreSQL URI in `SUPABASE_URL` is accepted as a fallback. This performs `SELECT 1`; it does not migrate data or connect app features. TLS certificate verification is always enabled. If the certificate chain is untrusted, download the root certificate from Supabase [Database Settings](https://supabase.com/docs/guides/database/connecting-to-postgres#ssl) and set `SUPABASE_DB_CA_CERT` to its local path. Do not disable certificate verification. The command never reads `.env.example` or prints credentials. Keep the database URL secret and rotate its password if it has been exposed.

Add versioned migrations here when a Supabase data-model feature is approved. Every user-owned table must have reviewed and tested Row Level Security policies before application code uses it.

Keep development seed data explicit and non-production. Do not copy unreviewed workbook or scraped data into production tables.
