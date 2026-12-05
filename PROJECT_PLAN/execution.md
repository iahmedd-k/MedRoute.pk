# MedicalTrack Web App — Execution Plan

**Status:** Active execution plan. The `web/` scaffold and baseline stack are established; product features are still gated one at a time.  
**Domain:** `https://medicaltrack.me`  
**Product basis:** `PROJECT_PLAN/MedicalTrack-PK-Final-Execution-Document.md` and `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx`.  
**Initial product:** A responsive, shift-aware study planner. MedicalTrack is an education and planning product, not a source of clinical advice or final exam-eligibility decisions.

## 1. What is in the workspace

- `PROJECT_PLAN/MedicalTrack-PK-Final-Execution-Document.md` defines the product, user flows, requirements, release order, and launch gates.
- `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx` is the primary structured data-planning source. It contains the exam catalogue, official-source register, collection priorities, curriculum model, FCPS Part-I facts, topic intake template, and source governance.
- The spreadsheet says the detailed FCPS Part-I curriculum is not yet available for app use: the controlled topic sheet is empty until imported from the current CPSP e-portal and reviewed. Its FCPS World study maps are secondary references, not an official syllabus.
- `MedRouteData/Data/` is a separate Python website-scraping project and contains scraped pages, documents, and metadata. Treat it as research/reference material, not as the authoritative source for published exam facts or as the web app.
- The Next.js app is scaffolded under `web/`; planner data schema v2, a local SQLite repository, local-development-only authentication, and authenticated onboarding with first-plan creation are implemented. Availability/session planning and the Supabase migration remain pending.

## 2. First release boundary

Build the **planner foundation** first:

1. A user can create an account, complete minimal onboarding, and start one editable study plan.
2. The user can set study availability, classes, duties/shifts, rest, and a target date.
3. The user can create and manage sessions, see today's next action, mark work complete or partial, and recover missed work without silently losing it.
4. The user can track basic topic coverage and progress.
5. Personal plans and notes are private, with a usable export and account-deletion path.

Do not make question-bank ingestion, copied past papers, AI, calendar/Drive integrations, complex offline sync, or a full public exam catalogue a prerequisite for this first release. Add those only in later phases after the data, privacy, and rights requirements are satisfied.

## 3. Recommended technology stack

| Area | Recommendation | Use |
|---|---|---|
| Web framework | Next.js App Router with React and TypeScript (`strict`) | Responsive web app, server-rendered public content, authenticated app routes, and server-side actions/handlers |
| Styling and components | Tailwind CSS with shadcn/ui | Consistent responsive interface; keep components accessible and project-owned |
| Forms and validation | React Hook Form + Zod | Validate user input at both form and server boundaries |
| Temporary local database | SQLite in a separate app-owned local file | Local development persistence only; keep it separate from the scraper/reference database |
| Future database | Supabase PostgreSQL | Replace the temporary SQLite persistence before production or multi-user deployment |
| Local development authentication | Better Auth email/password with the local SQLite file | Implemented for loopback development only; disabled in production |
| Future hosted authentication | Supabase Auth with `@supabase/ssr` | Cookie-based hosted session handling; required with the later Supabase migration |
| File storage | Supabase Storage, added when the library upload flow is built | Private user files with per-user authorization policies |
| Hosting | Vercel for the Next.js application after backend migration | Do not deploy SQLite-backed user data to ephemeral/serverless hosting |
| Testing | Vitest for isolated logic; Playwright for critical end-to-end flows | Validate planner rules, access boundaries, and core journeys |
| Code quality | ESLint, TypeScript checks, and formatting via the chosen project formatter | Run consistently in local development and CI |

The web scaffold and dependencies are recorded in `web/package-lock.json`. Planner schema v2, a server-only SQLite repository, local-development-only Better Auth, and authenticated onboarding are implemented using `web/data/medicaltrack-dev.sqlite`. Onboarding creates a self-reported profile and one active plan atomically; the repository scopes plans and planner items by the session-derived owner. The v1-to-v2 migration preserves old plans as unassigned. Local authentication accepts only loopback HTTP URLs and refuses production mode. The database must not use or overwrite `MedRouteData/Data/centralized_data/medicaltrack_central.db`, which is a generated search index for scraped reference content. Keep domain behavior independent of SQLite so persistence can later be replaced with Supabase. Do not deploy or store shared user data on the temporary SQLite setup. When Supabase is introduced, keep service-role credentials server-only, use the publishable key in browser code only where appropriate, and enable/test RLS for user-owned tables.

### Suggested initial app layout

```text
web/
  src/
    app/                  # App Router routes and layouts
    components/           # Shared UI
    features/             # Planner, onboarding, progress, account
    lib/
      supabase/           # Browser and server clients
      validation/         # Shared Zod schemas
  data/                    # Local-only SQLite file; ignored by version control
  supabase/
    migrations/            # Added during the later Supabase migration
  tests/
```

Keep the existing `MedRouteData/` scraper and `PROJECT_PLAN/` source materials separate from deployable app code. Do not copy scraped content into the app bundle.

## 4. Data and content rules

1. **Workbook-first:** Use `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx` as the primary structured planning/reference source for data requirements and initial records. Preserve the workbook; do not make manual app edits that silently become a competing source of truth.
2. **Review before publication:** Before moving workbook rows into Supabase, map each relevant sheet to a documented schema, validate required fields and source links, and record reviewer, source type, version/effective date, review date, and publication status.
3. **Official vs secondary:** Only verified official-primary material can power official rules, dates, eligibility descriptions, or alerts. Label secondary references clearly and limit them to discovery or general guidance. Scraped content is not verified merely because it exists locally.
4. **Curriculum versioning:** Keep canonical PMDC curriculum separate from university delivery overlays and personal resources. Keep prior versions and preserve users' selected versions; never silently migrate a plan.
5. **FCPS Part-I:** Do not publish a detailed topic plan from the empty intake sheet or infer official topics from FCPS World, coaching material, or books. Import the current CPSP e-portal hierarchy through a controlled process and obtain medical/editorial review first. Until then, show only appropriately labelled high-level discovery information and verified source links.
6. **No MCQ bank in this workstream:** The inventory and product brief exclude question-bank content. Store official sample/past-paper links and metadata only when publication is permitted; licensed or MedicalTrack-authored questions require a separate rights and medical-review workstream.
7. **No automatic eligibility decisions:** Show source-linked information and checklists; send candidates to the responsible authority for final requirements.

### Suggested initial domain records

- Shared and admin-reviewed: `exam`, `exam_version`, `source`, `curriculum_version`, `subject`, `topic`, `official_update`, and `publication_review`.
- Private to a user: `profile`, `availability_block`, `shift`, `study_plan`, `plan_session`, `topic_progress`, `note`, and later `user_file`.
- Keep public/shared content and private planner data in distinct tables or clearly isolated schemas. Add foreign keys, useful uniqueness constraints, timestamps, and version/effective-date fields where applicable.

These are starting concepts, not a final migration. Confirm field definitions and ownership against the workbook and product requirements before creating production tables.

## 5. Execution phases

### Phase 0 — Confirm scope and prepare the project

- [ ] Confirm the first target users and one initial planning route; do not try to populate every listed exam before the planner works.
- [x] Create a `web/` Next.js App Router + TypeScript project and initialize the lockfile.
- [x] Install the baseline app, validation, Supabase-client, and test dependencies; add lint/type-check/test/build scripts and document local setup.
- [x] Add `.env.example` with local authentication variable names and no credentials; keep real credentials out of source control.
- [ ] Defer Supabase project provisioning and CLI setup until the planned SQLite-to-Supabase migration feature.
- [ ] Set up CI to install from the lockfile and run lint, type-check, unit tests, and build.

**Done when:** a clean checkout can install and run the starter app, all local quality checks pass, CI passes, and no secret is committed.

### Phase 1 — Local persistence and data design

- [ ] Define route groups for public pages, authentication, and the authenticated app.
- [x] Define a narrow server-only persistence boundary and a separate local SQLite database file for development; do not reuse the scraper corpus database.
- [x] Design and version the first app schema for study plans, one-off availability blocks, and study sessions; keep database-specific code out of planner rules and UI.
- [x] Add focused persistence and validation tests using isolated temporary databases. Do not use a destructive reset of the persistent local app database in normal operation.
- [x] Keep local SQLite development single-user/local-only. Do not claim cloud privacy, multi-user isolation, or production readiness before Supabase/RLS is implemented.
- [ ] Create a small, explicitly labelled development seed dataset; do not seed unreviewed spreadsheet or scraped facts as published production content.

**Persistence slice complete:** a clean local SQLite database initializes repeatably, persistence behavior has focused tests, and the app does not connect to the reference corpus DB. Route grouping and development seeds remain separate work.

### Phase 2 — Authentication and onboarding

- [x] Implement local-development-only sign-up/sign-in, sign-out, server-validated sessions, protected routes, and clear error states. Hosted auth remains a later Supabase migration.
- [x] Collect only the minimum onboarding information needed to build a plan; allow uncertainty and defer optional profile details.
- [x] Let a user choose or create a plan without requiring unreviewed shared curriculum data.

**Status:** Complete and tested. Browser smoke checks covered the sign-up-to-onboarding-to-dashboard flow, the duplicate-submission conflict, an unauthenticated redirect, and a 390px viewport. Local SQLite auth and planner data do not satisfy production or multi-user requirements.

**Done when:** account and onboarding journeys work on desktop and mobile, and unauthenticated access is handled consistently.

### Phase 3 — Planner MVP

- [ ] Build availability, classes, shift patterns, rest days, target date, and editable study sessions.
- [ ] Implement planner rules as isolated, typed domain functions so they can be unit tested independently of UI and database code.
- [ ] Support Today, plan list/calendar views, session completion/partial completion, and user-directed recovery after missed work.
- [ ] Show workload warnings without blocking the user. Protect post-call recovery by default and allow user override.
- [ ] Add basic topic coverage and progress summaries.

**Done when:** representative morning/evening/night/24-hour shifts, rest days, full-time study, and missed-session recovery pass tests and a user can complete the end-to-end planner flow.

### Phase 4 — Content import and trusted Explore

- [ ] Map workbook sheets to normalized import templates and validate IDs, required values, dates, duplicate records, source URLs, and status values.
- [ ] Add an admin-only draft/review/publish workflow with audit history; published shared data must retain provenance and version.
- [ ] Register official authorities and review cadence from the workbook before turning on update monitoring.
- [ ] Select the first content route and complete its official-source review. For FCPS Part-I, obtain and review the current CPSP e-portal curriculum before publishing a topic hierarchy.
- [ ] Build Explore pages and official-update alerts only from approved, current records.

**Done when:** each published statement has a source, review status, reviewer, and applicable version/date, and draft/unverified records are unavailable to normal users.

### Phase 5 — Supabase migration, privacy, and launch readiness

- [ ] Add export and account deletion, with clear handling of private files and connected services.
- [ ] Replace the temporary SQLite adapter with Supabase PostgreSQL/Auth before multi-user or production deployment.
- [ ] Test RLS and server-side authorization for every private-data operation; ensure secrets never reach browser bundles or logs.
- [ ] Add accessible loading, empty, success, and error states; check keyboard use and small-screen layouts.
- [ ] Add basic monitoring and deployment health checks without logging sensitive user notes or uploaded content.
- [ ] Run launch-gate reviews for source accuracy, privacy, planner recovery, and supported-device behavior.

**Done when:** launch gates in the product execution document pass and operational ownership exists for content reviews, backups, and support.

### Later releases — only after the MVP

- **Trusted academic layer:** reviewed syllabus/topic data, source register, official updates, pathways, workload review, and weak-topic suggestions.
- **Connected tools:** calendar/Drive connections, selected-context AI, and permitted PDF search, each with explicit user consent and privacy review.
- **Practice product:** official sample/past-paper directory and a separately approved licensed or authored question bank.
- **Offline/PWA:** introduce deliberate offline storage and sync-conflict behavior after the online data model and privacy boundaries are stable; do not imply offline capability before it is tested.

## 6. Verification checklist

- [ ] Fresh install, local development, build, and CI work from documented steps.
- [ ] TypeScript strict checks, lint, unit tests, and end-to-end tests pass.
- [ ] RLS policies are tested with at least two distinct user identities.
- [ ] Planner tests cover shifts, rest/recovery, no available slot, target-date pressure, partial completion, and missed work.
- [ ] Import tests reject missing provenance, invalid statuses/dates, duplicate IDs, and unreviewed content marked for publication.
- [ ] Published official content links to the correct authority and records a review/effective date.
- [ ] Export/deletion and privacy requirements are tested before public launch.

## 7. Immediate next actions

1. Confirm this scope and choose the first target route; the existing product brief makes the planner the first release and FCPS Part-I the first detailed pathway, but its official topic hierarchy still needs source access and review.
2. The local-only SQLite planner foundation, local development authentication, and onboarding/initial plan creation are complete; continue with the next separately scoped planner feature in Phase 3.
3. Keep planner data local and single-user until the later Supabase migration, without implying cloud privacy or multi-user support.
4. Start the spreadsheet-to-database mapping as a controlled, reviewable import task—not a bulk copy of the workbook or scraped corpus.
5. Migrate to Supabase, including authentication and RLS, before multi-user or production use.
6. Deliver one complete planner journey before expanding content coverage or integrations.
