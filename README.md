# MedicalTrack

**Domain:** `https://medicaltrack.me`

MedicalTrack is a study-planning product for medical students and doctors. The current implementation is the web application in `web/`; the product scope and feature sequence are documented in [`PROJECT_PLAN/execution.md`](PROJECT_PLAN/execution.md).

## Workspace map

- `web/` — Next.js App Router application.
- `docs/` — architecture, development workflow, and feature completion records.
- `PROJECT_PLAN/` — product plan and primary structured data-planning workbook.
- `MedRouteData/` — separate Python website scraper and collected reference material; not the web application or an automatically trusted content source.

## Start the web app

```powershell
cd web
npm install
npm run dev
```

See [`web/README.md`](web/README.md) for environment setup and [`docs/development-workflow.md`](docs/development-workflow.md) for checks and the feature-by-feature completion gate.

## Contributor instructions

Read [`AGENTS.md`](AGENTS.md) and [`.github/copilot-instructions.md`](.github/copilot-instructions.md) before making changes.
