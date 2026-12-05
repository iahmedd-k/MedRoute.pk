export const CONTACT_EMAIL = "hello@medicaltrack.me";

export const primaryNav = [
  { href: "/product", label: "Product" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pathways", label: "Pathways" },
  { href: "/explore", label: "Explore" },
  { href: "/papers", label: "Papers" },
  { href: "/updates", label: "Updates" },
] as const;

export const pathways = [
  {
    code: "MBBS",
    name: "MBBS",
    audience: "Students",
    summary:
      "A professional-exam plan beside the class timetable, using the books and notes you already own.",
  },
  {
    code: "BDS",
    name: "BDS",
    audience: "Students",
    summary:
      "The same planning model as MBBS: lectures, your own resources, and a week that can be redrawn.",
  },
  {
    code: "FCPS",
    name: "FCPS",
    audience: "Graduates and trainees",
    summary:
      "A sitting planned around duties. A detailed Part-I topic tree is published only after the current CPSP curriculum is reviewed.",
  },
  {
    code: "MCPS",
    name: "MCPS",
    audience: "Graduates and trainees",
    summary:
      "Pathway notes and a personal plan. Dates, centres, and eligibility stay with the examining authority.",
  },
  {
    code: "IMM",
    name: "IMM",
    audience: "Trainees",
    summary:
      "Intermediate training milestones placed around calls, leave, and the hours that are actually free.",
  },
  {
    code: "MD/MS",
    name: "MD / MS",
    audience: "Trainees",
    summary:
      "A longer postgraduate route with one active plan and older plans kept on record.",
  },
  {
    code: "USMLE",
    name: "USMLE",
    audience: "International candidates",
    summary:
      "Your own library and a dated plan. Confirm every requirement with the issuing body.",
  },
  {
    code: "PLAB",
    name: "PLAB",
    audience: "International candidates",
    summary:
      "Personal resources, sample links that have been reviewed, and sessions sized to the hours you have.",
  },
  {
    code: "MRCP",
    name: "MRCP(UK)",
    audience: "International candidates",
    summary:
      "A study calendar for a sitting you choose. MedicalTrack does not submit applications or decide eligibility.",
  },
  {
    code: "AMC",
    name: "AMC",
    audience: "International candidates",
    summary:
      "Keep the route, the official links, and your notes in one place while the plan follows your week.",
  },
  {
    code: "DHA",
    name: "DHA",
    audience: "International candidates",
    summary:
      "A planning workspace for the exam you select. Official rules remain on the authority’s own pages.",
  },
] as const;

export const capabilities = [
  {
    key: "calendar",
    place: "Calendar",
    title: "One week for duty and study",
    body: "Classes, shifts, rest, busy time, and study sit on the same calendar. Post-call recovery is protected unless you override it.",
  },
  {
    key: "today",
    place: "Today",
    title: "One next session",
    body: "Today shows the next task, a timer, and a way to mark the work completed, partial, or missed.",
  },
  {
    key: "recovery",
    place: "Recovery",
    title: "Missed work stays owed",
    body: "A missed, partial, or displaced session remains. Split the minutes across safe slots, or leave them unscheduled on purpose.",
  },
  {
    key: "progress",
    place: "Progress",
    title: "Coverage you can edit",
    body: "See planned time against completed time, a revision queue, and weak topics. Readiness is a working view, not a verdict.",
  },
  {
    key: "alerts",
    place: "Alerts",
    title: "Warnings that respect the rota",
    body: "Burnout risk, date pressure, overdue work, and schedule clashes. Streaks hold across shift and rest days. Quiet hours are yours to set.",
  },
  {
    key: "library",
    place: "Library",
    title: "Private notes and selected help",
    body: "Notes, links, and private uploads stay on your account. Study help and search run on the passage you select.",
  },
  {
    key: "explore",
    place: "Explore",
    title: "Reviewed pathways only",
    body: "The public directory lists exam routes after review, with the source attached. Confirm dates and eligibility with the authority.",
  },
  {
    key: "papers",
    place: "Papers & merit",
    title: "Samples and a labelled estimate",
    body: "Official sample links open at the issuer. The PRP merit figure is a planning estimate. It does not decide selection.",
  },
] as const;

export const stages = [
  {
    index: "01",
    title: "MBBS and BDS students",
    body: "Build the week around lectures and the books you chose. Shared curriculum stays separate from your university calendar.",
  },
  {
    index: "02",
    title: "House officers and graduates",
    body: "Compare a route, then start a plan only after you pick a target. Duties and leave stay visible beside the study.",
  },
  {
    index: "03",
    title: "Postgraduate trainees",
    body: "Night, evening, morning, and 24-hour calls change the plan. Deep work moves to the hours that can hold it.",
  },
  {
    index: "04",
    title: "International candidates",
    body: "USMLE, PLAB, MRCP(UK), AMC, and DHA use the same planner: your library, your availability, and source-linked public notes.",
  },
] as const;

export const flows = [
  {
    index: "01",
    title: "Start from a known exam",
    summary: "You already know the sitting. The plan should fit the life around it.",
    steps: [
      "Choose a stage, an exam, a target date, and the subjects you intend to cover. “I am not sure” is an allowed answer.",
      "Block classes, duty hours, leave, and rest. Full-time study days can hold more than one session.",
      "Read the drafted sessions. A heavy week raises a warning. The warning does not lock the plan.",
      "Open Today. The first action is a single session, not the whole syllabus.",
    ],
  },
  {
    index: "02",
    title: "Start from a pathway",
    summary: "You are choosing a route before you commit to a calendar.",
    steps: [
      "Enter what you know: status, and if you want, a province or a specialty interest.",
      "Read reviewed routes, official sources, and current notices in Explore and Updates.",
      "Save the comparison. A study plan starts only after you choose a target.",
    ],
  },
  {
    index: "03",
    title: "Change a duty",
    summary: "The rota moved. The study should move in the open.",
    steps: [
      "Add or edit a shift, a leave day, or a busy block.",
      "See which sessions collide with the duty or with the post-call rest window.",
      "Keep, shorten, split, or defer the work. Remaining minutes are not dropped quietly.",
      "MedicalTrack updates its own planned sessions and keeps the record of the change.",
    ],
  },
  {
    index: "04",
    title: "Close a week",
    summary: "Progress is a review, not a score you cannot touch.",
    steps: [
      "Mark what was completed, partial, or missed. Partial work can leave a shorter follow-up.",
      "Read coverage, the revision queue, and any burnout or date-pressure alert.",
      "Adjust the coming week yourself. Streaks stay intact on days covered by shift or rest.",
    ],
  },
] as const;

export const faqs = [
  {
    q: "Which exams can I plan?",
    a: "Pakistani MBBS and BDS study, postgraduate routes including FCPS, MCPS, IMM, and MD/MS, and selected international exams: USMLE, MRCP(UK), PLAB, AMC, and DHA. A detailed FCPS Part-I topic tree is published only after the current CPSP curriculum has been reviewed.",
  },
  {
    q: "What happens when I miss a session?",
    a: "The session stays on the record as missed, partial, or deferred. You can split the remaining minutes into open slots, narrow the work, move the target date, or leave it unscheduled. It is not deleted in the background.",
  },
  {
    q: "Does a busy rota break a streak?",
    a: "No. Days covered by a shift or rest block are protected. The streak measures study on days that were actually available.",
  },
  {
    q: "Can I keep more than one plan?",
    a: "Yes. One plan is active. When you archive a plan, the record remains. Study history is not thrown away to tidy the screen.",
  },
  {
    q: "Is there a public question bank?",
    a: "No. The signed-in practice runner shows reviewed MCQs one card at a time; timed attempts reveal answers after submission. Official sample papers are links, not a copied bank.",
  },
  {
    q: "Who can read my notes and files?",
    a: "Your account. Private rows are enforced with Postgres row-level security. Study help sends the passage you select. It does not receive your whole library.",
  },
  {
    q: "Can I take my data with me?",
    a: "Settings includes a JSON export of your account and a way to delete it. Deletion is an action you take. It is not a side effect of editing a plan.",
  },
  {
    q: "Does the merit calculator decide a PRP seat?",
    a: "No. The figure is a planning estimate from the rules you are reading. Selection, policy, and induction stay with the official PRP notice.",
  },
  {
    q: "Will MedicalTrack tell me I am eligible?",
    a: "No. Explore and Updates point at reviewed sources. Eligibility, centres, fees, and deadlines have to be confirmed with the examining or employing authority.",
  },
  {
    q: "Does it give clinical advice?",
    a: "No. MedicalTrack is an education and planning product. It does not advise on patients, submit applications, or promise an exam result.",
  },
] as const;

export const sessionStatuses = [
  { name: "Planned", meaning: "Still ahead of you." },
  { name: "Completed", meaning: "The session was finished." },
  { name: "Partial", meaning: "Some of the minutes remain, and a shorter follow-up can be scheduled." },
  { name: "Missed", meaning: "The slot passed. The work is still owed." },
  { name: "Deferred", meaning: "You moved it on purpose." },
] as const;

export const blockKinds = [
  { name: "Study", meaning: "Time you are giving to the plan." },
  { name: "Class", meaning: "Lectures and teaching that are already fixed." },
  { name: "Shift", meaning: "Morning, evening, night, 24-hour, or a custom duty." },
  { name: "Rest", meaning: "Protected recovery, including the window after a call." },
  { name: "Busy", meaning: "Anything else that cannot hold a session." },
] as const;

export const limits = [
  "Clinical advice stays outside the product.",
  "Eligibility, applications, and exam results stay with you and the authority.",
  "PRP merit is a planning estimate, labelled as one.",
  "Public exam facts are published with a source, a reviewer, and a review date.",
  "Your uploads remain private to your account.",
  "A warning about workload never blocks you from keeping a plan.",
] as const;
