# Agent instructions

These rules apply to every human or AI coding agent working in this workspace.

## Work one feature at a time

1. Read `PROJECT_PLAN/execution.md`, `docs/README.md`, and the relevant feature notes before changing code.
2. Select one feature or setup milestone. State its scope and acceptance criteria in the relevant documentation before implementation.
3. Implement only that scope. Do not start a later feature in the same pass.
4. Run the smallest relevant tests, then the required quality checks. Fix failures caused by the change.
5. Mark the feature complete only after its acceptance criteria and tests pass. Record the implementation and test results in `docs/feature-status.md` and update related documentation.
6. If blocked or a test fails for an unrelated baseline reason, record the evidence and stop before moving to another feature.

## Project conventions

- The web application lives in `web/`. Keep the existing `MedRouteData/` scraper and `PROJECT_PLAN/` source material separate.
- Use TypeScript strict mode, existing project conventions, and clear feature-oriented modules. Avoid `any`, speculative abstractions, and unrelated refactors.
- Validate untrusted input at the boundary and surface actionable errors; do not silently swallow errors.
- Keep secrets out of source, logs, browser bundles, and documentation. Never expose Supabase service-role credentials to client code.
- The temporary app database is local-development-only SQLite in a separate app-owned file. Never use or overwrite `MedRouteData/Data/centralized_data/medicaltrack_central.db`; it is generated scraper/search data. Do not deploy app/user data on SQLite or claim multi-user privacy before the Supabase migration and tested RLS.
- Enforce authorization in the data layer. Every user-owned Supabase table must have reviewed Row Level Security policies before it is used.
- Treat workbook content and scraped files as source material, not automatically approved product content. Preserve provenance and distinguish official sources from secondary references.
- Never infer or publish official exam rules, eligibility, or curriculum from secondary material. Publicly accessible question-bank/MCQ research may be stored in the isolated local store (`MedRouteData/Data/mcq_bank_isolated/`) for internal analysis, but must pass medical and rights review before publishing to `web/` or `medicaltrack.me`.
- Make precise changes, preserve unrelated work, and do not run destructive cleanup or overwrite source data.
- Product brand and primary domain: **MedicalTrack** (`medicaltrack.me`).

## Full-stack Next.js structure (required)

Every feature in `web/` must follow the standard structure below (see `docs/architecture.md`):

- `web/src/app/` — Thin App Router routes, layouts, `error.tsx`, `not-found.tsx`, and API handlers only. Keep business logic and database queries out of `app/`.
- `web/src/features/<feature>/` — Feature-sliced domain modules (`model.ts`, `components/`, `client/`, `server/`). Put server-only persistence in `server/` and keep domain logic testable independently of Next.js.
- `web/src/components/` — Genuinely shared UI only (`ui/` primitives and `layout/` shells).
- `web/src/lib/` — Shared infrastructure (`utils.ts`, `validation/`, `supabase/` when configured).
- `web/src/types/` — Shared application-wide TypeScript types.
- `web/supabase/` — Versioned `migrations/` and non-production `seed/` scripts.
- `web/tests/` — `unit/`, `integration/`, and `e2e/` test suites (alongside feature-colocated unit tests).

## Completion report

At the end of a feature, report the scope completed, files/docs updated, tests and checks run, and anything intentionally deferred. Do not claim a check passed unless it was run.
