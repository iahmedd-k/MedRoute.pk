# MedicalTrack Web App — Execution Plan

**Status:** Active execution plan. The `web/` scaffold and Supabase Auth/PostgreSQL migration are implemented; database checks and local app configuration pass. The protected-route browser check passes, while the full signup/email-confirmation journey awaits an approved test account. Product features remain gated one at a time.  
**Domain:** `https://medicaltrack.me`  
**Product basis:** `PROJECT_PLAN/MedicalTrack-PK-Final-Execution-Document.md` and `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx`.  
**Initial product:** A responsive, shift-aware study planner. MedicalTrack is an education and planning product, not a source of clinical advice or final exam-eligibility decisions.

## 1. What is in the workspace

- `PROJECT_PLAN/MedicalTrack-PK-Final-Execution-Document.md` defines the product, user flows, requirements, release order, and launch gates.
- `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx` is the primary structured data-planning source. It contains the exam catalogue, official-source register, collection priorities, curriculum model, FCPS Part-I facts, topic intake template, and source governance.
- The spreadsheet says the detailed FCPS Part-I curriculum is not yet available for app use: the controlled topic sheet is empty until imported from the current CPSP e-portal and reviewed. Its FCPS World study maps are secondary references, not an official syllabus.
- `MedRouteData/Data/` is a separate Python website-scraping project and contains scraped pages, documents, and metadata. Treat it as research/reference material, not as the authoritative source for published exam facts or as the web app.
- The Next.js app is under `web/`; Supabase Auth, authenticated onboarding, and the initial PostgreSQL planner schema are implemented. Availability/session data models exist, but their user-facing planning flows remain pending.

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
| Application database | Supabase PostgreSQL with Row Level Security | Current app persistence for profiles, plans, availability blocks, and sessions |
| Authentication | Supabase Auth with `@supabase/ssr` | Cookie-based SSR session handling; local public URL/key configuration and browser verification remain |
| Database migration and verification | Versioned SQL, private migration ledger, `pg` scripts | TLS-verified direct connection; migration and rollback-only two-user RLS test are implemented |
| File storage | Supabase Storage, added when the library upload flow is built | Private user files with per-user authorization policies |
| Hosting | Vercel for the Next.js application after backend migration | Do not deploy SQLite-backed user data to ephemeral/serverless hosting |
| Testing | Vitest for isolated logic; Playwright for critical end-to-end flows | Validate planner rules, access boundaries, and core journeys |
| Code quality | ESLint, TypeScript checks, and formatting via the chosen project formatter | Run consistently in local development and CI |

Dependencies are recorded in `web/package-lock.json`. The temporary SQLite/Better Auth runtime was removed as part of the Supabase migration; existing local SQLite files, if present, remain untouched and are not imported. The app uses Supabase Auth and a publishable key, with RLS as the owner authorization boundary. The server-only PostgreSQL connection URI and CA path are reserved for migrations and verification scripts. The migration added planner tables without changing the existing `chunks` or `documents` tables. Never use or overwrite `MedRouteData/Data/centralized_data/medicaltrack_central.db`, the separate scraper search index. Existing local accounts are not migrated and need to register again.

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
  supabase/
    migrations/            # Versioned app schema and RLS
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
- [x] Add `.env.example` with blank Supabase public and server-only database settings; keep credentials out of source control.
- [x] Defer app schema changes until the separately scoped Supabase migration feature.
- [ ] Set up CI to install from the lockfile and run lint, type-check, unit tests, and build.

**Done when:** a clean checkout can install and run the starter app, all local quality checks pass, CI passes, and no secret is committed.

### Phase 1 — Persistence and data design

- [ ] Define route groups for public pages, authentication, and the authenticated app.
- [x] The original local SQLite persistence foundation was implemented and tested, then removed from runtime during the Supabase migration; existing files are preserved.
- [x] Version the app schema for study plans, one-off availability blocks, and study sessions; keep database-specific code out of planner rules and UI.
- [x] Add focused repository tests and live RLS checks; do not use a destructive reset of persistent user data.
- [x] Keep private app data in Supabase PostgreSQL and enforce owner isolation with RLS before multi-user use.
- [ ] Create a small, explicitly labelled development seed dataset; do not seed unreviewed spreadsheet or scraped facts as published production content.

**Persistence slice complete:** the temporary SQLite phase is historical. The active application persistence boundary is Supabase PostgreSQL; route grouping and development seeds remain separate work.

### Phase 2 — Authentication and onboarding

- [x] The earlier local-development-only auth flow was implemented and tested, then replaced by Supabase Auth with verified server-side users and SSR cookie refresh.
- [x] Collect only the minimum onboarding information needed to build a plan; allow uncertainty and defer optional profile details.
- [x] Let a user choose or create a plan without requiring unreviewed shared curriculum data.

**Status:** Supabase implementation, database checks, local configuration, and unauthenticated protected-route browser check pass. Full signup/email-confirmation and authenticated onboarding/dashboard/sign-out verification awaits an approved test account. Prior local accounts are not migrated.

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
- [x] Replace the temporary SQLite adapter with Supabase PostgreSQL/Auth before multi-user or production deployment.
- [x] Add and test RLS policies for profile, plan, and plan-child data; keep database credentials server-only.
- [ ] Configure the local app URL/publishable key and verify signup, email callback, onboarding, dashboard, sign-out, and protected-route behavior in a browser.
- [ ] Add accessible loading, empty, success, and error states; check keyboard use and small-screen layouts.
- [ ] Add basic monitoring and deployment health checks without logging sensitive user notes or uploaded content.
- [ ] Run launch-gate reviews for source accuracy, privacy, planner recovery, and supported-device behavior.

**Done when:** launch gates in the product execution document pass and operational ownership exists for content reviews, backups, and support.

**Supabase migration progress:** The target schema was inventoried read-only; only existing `chunks` and `documents` tables were present. The versioned migration applied successfully and is idempotent. Live integration checks passed for two distinct user identities, anonymous denial, child-record ownership, and atomic onboarding rollback. Lint, type-check, all unit tests, production build, and the PostgreSQL connection check pass. Safe aliases in the ignored local environment validate correctly. Browser verification confirms `/dashboard` redirects to `/sign-in` when no session exists, and the sign-up form renders. The full account journey remains pending an approved test account because signup may create a persistent user and send a confirmation email.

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
2. Complete the authenticated Supabase signup/email-confirmation/onboarding/dashboard/sign-out browser verification for the current migration feature before starting another feature.
3. Keep planner data in Supabase and enforce RLS; existing local SQLite files remain untouched and no old accounts/data were migrated.
4. Start the spreadsheet-to-database mapping as a controlled, reviewable import task—not a bulk copy of the workbook or scraped corpus.
5. Add export/deletion and pass remaining privacy and launch gates before production use.
6. Deliver one complete planner journey before expanding content coverage or integrations.
