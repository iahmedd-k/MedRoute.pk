# MedicalTrack - Final Execution Document

**Domain:** https://medicaltrack.me

**Tagline:** Your medical study route - MBBS, FCPS, USMLE, PLAB and beyond.  
**Status:** Final product and data-planning specification.  
**Scope:** Question-bank content/data is excluded from the current data collection. The later practice product must be a separate licensed, medically reviewed workstream.

## 1. Product definition

MedicalTrack is an offline-first, shift-aware study companion for medical students and doctors. It helps users understand an exam pathway, organise their own resources, build a realistic plan around classes or hospital duties, revise weak areas, and recover after missed work.

It covers Pakistani MBBS/BDS professional study, Pakistani postgraduate routes including FCPS, MCPS, IMM and MD/MS, plus selected international exams such as USMLE, MRCP(UK), PLAB, AMC and DHA.

MedicalTrack is an education and planning product. It does not give clinical advice, decide official eligibility, submit applications, guarantee an exam result, or distribute copyrighted material without rights.

> Tell MedicalTrack your stage, exam, resources and real availability. It gives you a practical next study step and reshapes the plan when life changes.

## 2. Users and navigation

| User | Main outcome |
|---|---|
| MBBS/BDS student | Curriculum and professional-exam plan around classes and personal books |
| House officer/graduate | Pathway exploration and exam preparation around duties |
| Postgraduate trainee | Recovery-aware preparation around shifts and calls |
| International candidate | Personal resource library and realistic exam plan |
| Content administrator/reviewer | Source-controlled shared data and publication review |

| Product area | Purpose |
|---|---|
| Today | Next action, check-in, focus session and completion |
| My Plan | List/calendar of sessions, shifts, rest, revisions and catch-up |
| Explore | Exams, pathways, official updates, eligibility, samples and calculators |
| Library & Notes | User files, links, images, notes and selected AI help |
| Progress | Coverage, time, streaks, weak areas, readiness and weekly review |
| Alerts | Deadlines, plan changes and relevant notices |
| Settings | Privacy, offline controls, connections, export and deletion |

## 3. Core user flows

### Known-exam onboarding

1. User chooses qualification/stage, exam, target date, subjects/topics and own resources.
2. User adds class timetable, duty hours or full-time-study availability.
3. MedicalTrack suggests editable sessions and shows any non-blocking workload warning.
4. User generates the plan and reaches Today with one first action.

### Pathway-explorer onboarding

1. Graduate, house officer or trainee enters optional status, province and specialty interest.
2. User compares likely routes, official sources and current notices.
3. User saves a route or starts an exam plan only after choosing a target.

### Duty-change recovery

1. User adds or changes a shift, leave day or busy event.
2. MedicalTrack previews affected sessions.
3. User keeps, moves, shortens or defers work.
4. MedicalTrack updates only its own planned sessions and preserves a change record.

## 4. Functional requirements

### F01. Qualification-aware onboarding

- Support MBBS/BDS students, graduates/house officers, trainees, foreign graduates and international-exam candidates.
- Ask only stage-relevant questions and permit “I am not sure”.
- Preserve history when stage changes and allow multiple saved plans with one active plan.

### F02. Curriculum, topics and resources

- Use exam > route/year > subject > chapter > topic > sub-topic hierarchy.
- Store curriculum version, source, effective intake and review state.
- For MBBS/BDS, use one PMDC-approved common core; keep university delivery calendar and user book choices as separate overlays.
- Permit private custom topics/resources without changing shared data.

### F03. Shift-aware planner

- Support morning, evening, night, 24-hour and custom shifts, repeat patterns, classes, leave, rest and busy blocks.
- Protect post-call recovery by default, while allowing user override.
- Plan short revision, focused subtopic and deep-study tasks according to actual slot length.
- Support multiple structured study slots on a full-time-study day.

### F04. Plan generation and recovery

- Generate dated study sessions until the target exam date.
- Give duty days lighter work and off days deeper/catch-up work.
- Never silently delete missed work.
- Offer recovery choices: spread work, use off days, reduce scope, extend target date or leave work unscheduled.
- Warn on an unrealistic workload but never block the user.

### F05. Today, Focus Mode and streaks

- Show next task, relevant alert and optional available-time/energy check-in.
- Provide a timer, pause/resume, session intention and result.
- Track realistic consistency without penalising leave, duty or recovery days.
- Schedule a small follow-up for partial work.

### F06. Revision, weak topics and progress

- Let users mark revision from a task, note, result or manual action.
- Turn missed work, self-ratings and authorised future practice results into editable weak-topic revision suggestions.
- Show coverage, planned/completed time, revision backlog, streaks and readiness.
- Offer weekly review and upcoming-week adjustment after user confirmation.

### F07. Calendar and alerts

- Provide day/week/month MedicalTrack calendar.
- Optionally read Google Calendar events as busy time.
- Maintain a separate visible MedicalTrack Study Plan calendar for app-created sessions.
- Never edit external personal, class or duty events.
- Use one notification centre with quiet hours, reminders and deadline/change alerts.

### F08. Notes, study library and Drive

- Add text notes, photos, scans, links and selected local files.
- Organise content by exam, subject, topic, type and source.
- Optionally connect a visible user-owned Drive folder; request access only to selected files.
- Keep files private and permit offline access to saved notes/selected downloads.

### F09. Study AI and permitted PDF search

- Send only user-selected note/image or smallest relevant text excerpt to AI.
- OCR only after user action and allow extracted-text correction.
- Support explain, summarise, quiz-me, convert-to-plan and search-selected-file actions.
- Keep AI online-only; plans, notes and saved files work offline.

### F10. Exam and pathway explorer

- Show exam purpose, stages, broad eligibility, duration, official sources, notices and officially published samples/papers.
- Never state final eligibility without the current official authority source.
- Store source link, publication date, review date, version and review status with every shared fact.

### F11. FCPS Part-I first detailed pathway

- CPSP is the official authority for current rules, dates, samples, format and detailed curriculum.
- Import the current e-portal curriculum only through a controlled, reviewed hierarchy.
- Use public secondary study maps as general guidance only until official verification.
- Support Paper I common planning and Paper II specialty plans once the official topic hierarchy is reviewed.
- Provide an application readiness checklist and deadline reminders; never apply on a user’s behalf.

### F12. Official updates, calculators and pathway alerts

- Monitor approved official pages for shared public updates.
- Allow users to follow a confirmed official university/exam page personally.
- Enable merit calculators only with a reviewed current official formula.
- Label historic merit as historic and never promise selection.

### F13. Future practice and past-paper capability

- Link practice performance to weak-topic revisions, readiness and plan tasks.
- Link official samples/past papers where published.
- Require rights clearance, medical review, references and topic mapping for MedicalTrack-authored questions.
- Allow external scores without copying third-party questions.

### F14. Accounts, privacy and offline use

- Give users control of account, export, connections, AI use and deletion.
- Keep plans, notes, library links, preferences and progress private by default.
- Make plan, calendar, tasks, progress, notes and selected files usable offline.
- Queue sync safely and show material conflicts before overwrite.

### F15. Admin and source governance

- Only authorised admins may publish shared exam, syllabus, pathway, calculator and resource data.
- Use these source types: Official primary, Official document mirror, Trusted secondary reference, User-provided resource, Admin-curated content and Unverified.
- Official primary data can drive rules and alerts after review.
- Trusted secondary references can support discovery/checklists only, not official eligibility, dates, policy or syllabus.
- Unverified items cannot enter public pages, plans or alerts.
- Record reviewer, source, review date, version and effective date for every shared record.

## 5. Core data model

| Data group | Owner | Key records |
|---|---|---|
| Shared exam/pathway data | Admin | Exam, route, syllabus version, source, update, deadline, sample link |
| Curriculum/topic data | Admin + reviewer | Subject, chapter, topic, competency, duration, revision flags |
| University overlay | University source + admin | Calendar, blocks, local exam dates and format |
| Personal user data | User | Availability, tasks, progress, notes, files, links, preferences |
| Derived private data | MedicalTrack per user | Workload, weak-topic signal, revision suggestion, readiness |
| Audit/governance | Admin | Source type, reviewer, version, approval and publication history |

## 6. Delivery order

### Release 1 - Planner foundation

- Onboarding, active plan, shifts/availability, multi-session planner, Today, Focus Mode, basic revision and offline plan/notes.
- Personal notes, links, photo capture, file library and basic calendar/reminders.

### Release 2 - Trusted academic layer

- FCPS Part-I official curriculum import/review process.
- Official source register, pathways, official updates and FCPS study maps clearly labelled by source type.
- Progress, workload warning, weekly review and weak-topic revision.

### Release 3 - Connected study tools

- Google Calendar, optional Drive, selected-context AI and permitted full-PDF search.
- Reviewed merit calculators and more national/international pathways.

### Release 4 - Practice product

- Official sample/past-paper directory.
- Licensed or MedicalTrack-authored question content after separate medical/rights approval.
- Mocks, mistake review and performance analytics.

## 7. Launch gates

Do not launch a shared exam pathway until:

1. Current official source is registered and dated.
2. Topic hierarchy has a version and medical/editorial approval.
3. Exam dates/deadlines have refresh ownership.
4. Every secondary-source item is visibly labelled.
5. Privacy, export, deletion and offline fundamentals are tested.
6. Planner recovery/workload rules pass tests for night, 24-hour and full-time-study schedules.

## 8. Immediate next data work

1. Obtain an authorised export/transcription of CPSP FCPS Part-I e-portal curriculum.
2. Review and publish the first official FCPS Part-I topic hierarchy.
3. Add medically reviewed topic-duration and revision metadata.
4. Add current FCPS session deadlines, centres and official sample links.
5. Choose the first MBBS/BDS university overlay for local calendar/exam timing.

