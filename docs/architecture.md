# Architecture and technology decisions

## Current state

The web application is a Next.js App Router project in `web/`, using React, TypeScript, and Tailwind CSS. Local-development-only authentication, authenticated onboarding, and creation of the first owner-scoped study plan are implemented. Availability and study-session planning remain future features.

## Stack

| Concern | Technology | Status |
|---|---|---|
| Web application | Next.js App Router, React, TypeScript strict mode | Installed |
| Styling | Tailwind CSS | Installed |
| Forms and schemas | React Hook Form, Zod, `@hookform/resolvers` | Installed for feature use |
| Temporary local database | SQLite via `better-sqlite3` | Implemented for local development only; schema version 2 |
| Future backend | Supabase PostgreSQL; Supabase JS and `@supabase/ssr` | Client packages and an optional server-side connection check are present; no app queries or project configured; migration is deferred |
| Local development authentication | Better Auth email/password | Implemented with the local SQLite file; loopback-only and disabled in production |
| Icons | Lucide React | Installed |
| Unit tests | Vitest | Installed; feature tests are added with features |
| Browser tests | Playwright Test | Installed; browser binaries/configuration are added when the first browser journey needs coverage |
| Hosting | Vercel (app) | Planned only after SQLite-backed app data is migrated to Supabase; SQLite is not a production/serverless store |
| UI component generator | shadcn/ui | Deferred until the first UI feature needs components |

Dependency versions are recorded in `web/package-lock.json`. The scaffold currently uses ESLint 9 because the installed Next.js ESLint plugins have not declared ESLint 10 compatibility. Add or configure tooling only when needed by the current feature; do not scaffold speculative subsystems.

## Boundaries and source data

- `web/` contains application code. Temporary planner and local-auth persistence use `web/data/medicaltrack-dev.sqlite`, ignored by version control; SQLite code is server-only and disabled in production.
- Local email/password auth uses Better Auth. `BETTER_AUTH_SECRET` and a loopback-only `BETTER_AUTH_URL` are required for local auth. This is a development convenience, not production authentication or a multi-user privacy boundary; email verification is not configured.
- `npm run supabase:check` is an optional local-only diagnostic that reads `SUPABASE_DB_URL` (or a PostgreSQL URI in `SUPABASE_URL`) from `.env.local`, `.env`, or the process environment and executes `SELECT 1` over TLS with certificate verification. For a project-specific root CA, set `SUPABASE_DB_CA_CERT` to its local PEM path. It does not configure app queries or migrate storage. Keep the URI and certificate path out of `.env.example`, source control, and browser code.
- `MedRouteData/Data/centralized_data/medicaltrack_central.db` is a generated SQLite search index for scraped reference content. It is not the app database and must not be used, overwritten, or bundled as user storage.
- `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx` is the primary structured planning/reference workbook. Maintain its source provenance; do not silently mutate it from app code.
- `PROJECT_PLAN/MedicalTrack-PK-Final-Execution-Document.md` is the product requirements and release source.
- `MedRouteData/Data/` is a separate scraper and corpus. It is research/reference material, not approved app content.
- Shared exam/curriculum content must carry source type, source reference, review status, reviewer, version/effective date, and review date. Official facts must be verified against current official sources.
- Keep user-owned/private data logically separate from admin-reviewed shared content. Temporary SQLite is local-only and not a multi-user privacy boundary. Any user-owned Supabase table must have tested RLS policies before use.

## Planner data model and ownership (schema v2)

- A plan is `active` or `archived`; SQLite permits at most one active plan per owner. Archiving retains its records.
- New plans have an `owner_user_id` from the server-validated Better Auth session. Planner repository operations require an owner ID and scope plan listing, creation, archiving, and child-item access to plans owned by that user.
- `user_profiles` stores the self-reported study stage for users who complete onboarding. The profile and initial plan are inserted atomically.
- The v1-to-v2 migration preserves existing plans with a null owner. They remain unassigned and do not appear in authenticated owner-scoped queries; the migration never assigns legacy data to a user.
- Availability blocks are one-off intervals with kind `study`, `class`, `shift`, `rest`, or `busy`. Start/end values are Unix milliseconds; recurring patterns are deferred.
- New study sessions start as `planned`. The stored status vocabulary is `planned`, `completed`, `partial`, `missed`, and `deferred`; user-driven status transitions are not implemented yet.
- Session duration is stored in minutes and bounded to 1–1440; completed duration cannot exceed planned duration.
- The repository does not delete plans or sessions. Archiving is the available plan lifecycle action; deletion/export is a later privacy feature.

## Intended code organization

```text
web/
  src/
    app/             # Thin routes, layouts, error.tsx, not-found.tsx, API handlers
    components/      # Shared presentation components (ui/ and layout/)
    features/        # Feature-sliced domain modules (auth/, planner/, etc.)
      auth/          # Local development authentication UI and server configuration
      onboarding/    # Authenticated profile and first-plan setup
      planner/       # Planner schemas and server-only SQLite repository
    lib/             # Shared infrastructure (utils.ts, validation/, supabase/)
    types/           # Shared application-wide TypeScript types
  data/              # Local-only app SQLite file; ignored by version control
  supabase/
    migrations/      # Added with the future Supabase migration
    seed/            # Explicitly non-production development seed data
  tests/
    unit/            # Vitest pure domain tests
    integration/     # DB / RLS / server-action tests
    e2e/             # Playwright end-to-end tests
```

Keep domain rules independent of UI and persistence where practical, so the SQLite adapter can be replaced without rewriting planner behavior. The planner persistence tests use temporary database files and do not touch the persistent app DB or the scraper corpus DB.
