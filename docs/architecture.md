# Architecture and technology decisions

## Current state

The web app is a Next.js 16 App Router project in `web/`, using React 19, TypeScript strict mode, and Tailwind CSS. Authentication and all user-owned persistence use Supabase Auth and Supabase PostgreSQL with Row Level Security (RLS). Supabase SSR cookies are refreshed by `web/proxy.ts`; server-side route and page access uses verified Supabase users.

The following user-facing and admin-governed modules are implemented in `web/`:
- **Auth & Onboarding:** `/sign-in`, `/sign-up`, `/auth/callback`, `/onboarding` (qualification-aware profile and first-plan setup).
- **Shift-Aware Planner & Calendar:** `/dashboard`, `/today` (focus mode + timer), and `/calendar` (Day, Week, and Month views), with availability/shift blocks, recurring patterns, workload/post-call recovery rules, automatic session generation, and missed-work recovery.
- **Progress, Revision & Alerts:** `/progress` (topic coverage, readiness score, revision queue, weak-topic tracking) and `/alerts` (duty-safe study streaks, burnout warnings, smart alerts, and Resend email digest trigger).
- **Library, Private Uploads, OCR & Study AI:** `/library` (notes, books, links, private Supabase Storage PDF/image uploads, user-triggered OCR via `/api/study-ai/ocr`, inline extracted-text correction via `PATCH /api/library/[id]`, local selected-file passage search, and online-only selected-context Study AI via `/api/study-ai`).
- **Content Governance, Explore, Merit & Papers:** `/admin` (draft/review/publish and validated import), `/explore` and `/explore/[code]`, `/updates` (PRP merit calculator and official updates feed), and `/papers` (official sample and past-paper directory).
- **Privacy & Health:** `/settings` (JSON data export and account deletion) and `/api/health`.
- **Primary Email:** Server-only Resend integration (`web/src/lib/email/`) powering `/api/alerts/email`.

Still pending / not yet completed: Google Calendar/Drive OAuth, offline/PWA sync, full-repo `/practice` MCQ runner (only schema/domain draft exists; untracked draft files currently block full-repo `lint`/`build`), and official CPSP FCPS Part-I curriculum intake.

## Stack

| Concern | Technology | Status |
|---|---|---|
| Web application | Next.js App Router, React, TypeScript strict mode | Implemented |
| Styling | Tailwind CSS | Installed |
| Forms and schemas | React Hook Form, Zod, `@hookform/resolvers` | Installed for feature use |
| Authentication | Supabase Auth with `@supabase/ssr` | Implemented; local config and protected-route browser check pass; full account journey pending |
| Application database | Supabase PostgreSQL with RLS | Planner schema migration applied; owner/child isolation tested |
| Database tooling | `pg`-based connection, migration, and RLS verification scripts | TLS-verified and server-only |
| Icons | Lucide React | Installed |
| Unit tests | Vitest | Installed; 25 test files / 61 unit tests passing |
| Browser tests | Playwright Test | Installed; E2E smoke suite scaffolded (`tests/e2e/`) |
| Transactional email | Resend (`src/lib/email/`) | Implemented (server-only REST adapter + `/api/alerts/email`) |
| Study AI & OCR | Gemini (`gemini-2.5-flash`, server-only) | Implemented for selected-context Study AI and user-triggered OCR |
| Hosting | Vercel (app) | Planned after browser, privacy, and remaining launch checks |
| UI component generator | shadcn/ui | Deferred until a feature needs components |

Dependency versions are recorded in `web/package-lock.json`. Add or configure tooling only when needed by the current feature; do not scaffold speculative subsystems.

## Boundaries and source data

- `web/` contains app code. App data is stored in Supabase PostgreSQL; Better Auth and local SQLite runtime code have been removed.
- App clients use only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never use or expose a service-role key. Private user-data access is enforced by PostgreSQL RLS and server-side authorization.
- `SUPABASE_DB_URL` and optional `SUPABASE_DB_CA_CERT` are server-only inputs to database migration/verification scripts. These scripts require TLS certificate verification and do not print connection details.
- `npm run supabase:migrate` applies ordered SQL files once, tracked in the non-exposed `medicaltrack_internal.schema_migrations` ledger. It takes an advisory lock and does not drop existing tables.
- `npm run supabase:rls-test` creates temporary Auth users and app rows inside a transaction, validates two-user separation and anonymous denial, and rolls everything back.
- Existing local SQLite files, if any, are intentionally left untouched and are not imported. Existing local Better Auth accounts/sessions are not migrated; users must register again.
- `MedRouteData/Data/centralized_data/medicaltrack_central.db` is a generated search index for scraped reference content. It is not the app database and must not be used, overwritten, or bundled as user storage.
- `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx` is the primary structured planning/reference workbook. Maintain its source provenance; do not silently mutate it from app code.
- `PROJECT_PLAN/MedicalTrack-PK-Final-Execution-Document.md` is the product requirements and release source.
- `MedRouteData/Data/` is a separate scraper and corpus. It is research/reference material, not approved app content.
- Shared exam/curriculum content must carry source type, source reference, review status, reviewer, version/effective date, and review date. Official facts must be verified against current official sources.
- Keep user-owned/private data logically separate from admin-reviewed shared content. Any new user-owned Supabase table needs tested RLS before app use.

## Planner data model and ownership

- `public.user_profiles` stores a self-reported study stage and references `auth.users`.
- `public.study_plans` belongs to one Auth user; a partial unique index allows at most one active plan per owner. Archiving retains records.
- `public.availability_blocks` and `public.study_sessions` reference a plan; RLS restricts access through that plan's owner.
- The database grants authenticated users only select/insert/update for these tables. Deletes are intentionally unavailable so study history is not silently discarded.
- Onboarding uses `public.complete_onboarding`, an authenticated, security-invoker PostgreSQL function. Profile and initial plan creation are atomic and the owner is derived from `auth.uid()`, not from a submitted user ID.
- Availability blocks are one-off intervals with kind `study`, `class`, `shift`, `rest`, or `busy`. Start/end values are Unix milliseconds; recurring patterns are deferred.
- New study sessions start as `planned`. The stored status vocabulary is `planned`, `completed`, `partial`, `missed`, and `deferred`; user-driven status transitions are not implemented yet.
- Session duration is stored in minutes and bounded to 1–1440; completed duration cannot exceed planned duration.
- The repository does not delete plans or sessions. Archiving is the available plan lifecycle action; deletion/export is a later privacy feature.

## Intended code organization

```text
web/
  proxy.ts
  src/
    app/             # Thin App Router routes grouped into (public)/, (auth)/, (app)/, (admin)/ + api/
    components/      # Shared presentation components (ui/ and layout/ AppShell & PublicHeader)
    features/        # Feature-sliced domain modules
      account/       # Data export and account deletion (/settings)
      admin/         # Admin import, review, and publish (/admin)
      alerts/        # Streaks, burnout warnings, alerts centre, email digest (/alerts)
      auth/          # Supabase Auth UI and verified server-user access
      explore/       # Public exam & pathway explorer (/explore)
      health/        # Database health probe (/api/health)
      library/       # Personal notes, links, private uploads, OCR correction (/library)
      merit/         # PRP merit calculator & official updates (/updates)
      onboarding/    # Authenticated profile and first-plan setup (/onboarding)
      papers/        # Official sample and past-paper directory (/papers)
      planner/       # Planner rules, recurrence, recovery, generator, /today, /calendar
      progress/      # Topic coverage & readiness dashboard (/progress)
      revision/      # Revision queue & weak-topic tracking
      study-ai/      # Selected-context Study AI, user-triggered OCR, selected-file search
    lib/
      email/         # Server-only Resend transactional email adapter
      supabase/      # Browser/server clients and public environment validation
    types/           # Shared application-wide TypeScript and database types
  supabase/
    migrations/      # Versioned PostgreSQL schema, constraints, RPC, and RLS
    seed/            # Explicitly non-production development seed data
  tests/
    unit/
    integration/
    e2e/
```

Keep domain validation independent of UI and persistence where practical. Do not copy scraped content into the app bundle or publish workbook content before source and rights review.
