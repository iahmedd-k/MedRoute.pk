# Copilot instructions

Follow the workspace-wide rules in [`AGENTS.md`](../AGENTS.md). Before working, read [`PROJECT_PLAN/execution.md`](../PROJECT_PLAN/execution.md) and [`docs/README.md`](../docs/README.md).

## Required feature workflow

- Work on one setup milestone or product feature at a time.
- Confirm its acceptance criteria in `docs/feature-status.md` before implementation. Keep the change limited to those criteria.
- Complete the feature and run its targeted tests/checks before marking it complete.
- Update `docs/feature-status.md` and any affected documentation with what changed and the actual validation results.
- Do not begin a subsequent feature until the current feature is tested, documented, and finalized. If the user asks for multiple features, process them in order with a test-and-document gate between each; stop at the first blocker.

## MedicalTrack-specific guidance

- The web app is under `web/` and must follow the standard Next.js App Router structure in `AGENTS.md` and `docs/architecture.md` (`src/app/`, `src/features/<feature>/`, `src/components/`, `src/lib/`, `src/types/`, `supabase/`, `tests/`). `MedRouteData/` is the separate scraper/reference corpus; `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx` is the primary structured planning workbook.
- Scraped or workbook data is not automatically approved for publication. Preserve source, source type, version/effective date, review date, reviewer, and publication status when modeling shared content.
- Official facts must be grounded in current official sources. Label secondary material; do not treat it as official curriculum or eligibility guidance.
- Never silently replace a user's curriculum version or delete missed study work.
- Use a separate local-development-only SQLite file for temporary app persistence. Never use or overwrite `MedRouteData/Data/centralized_data/medicaltrack_central.db`, and do not deploy user data until the Supabase migration is complete.
- Keep any future private user data protected by server-side authorization and Supabase RLS. Never expose service-role keys.
- Question-bank content, AI, external integrations, and offline sync are separate later features; do not bundle them into the planner foundation.
