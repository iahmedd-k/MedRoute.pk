import {
  Bell,
  BookOpen,
  CalendarDays,
  RotateCcw,
  Timer,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CloseBand } from "@/components/marketing/close-band";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { Reveal } from "@/components/marketing/reveal";
import { SpecimenBoard, WeekLedger } from "@/components/marketing/specimen";
import { blockKinds, capabilities, sessionStatuses } from "@/components/marketing/site";

const noteIcons: Record<string, LucideIcon> = {
  planner: CalendarDays,
  today: Timer,
  recovery: RotateCcw,
  progress: TrendingUp,
  alerts: Bell,
  library: BookOpen,
};

export const metadata: Metadata = {
  title: "Product",
  description:
    "How MedicalTrack plans study around duties: calendar, today focus, recovery, progress, alerts, library, and the public exam directory.",
};

const notes = [
  {
    id: "planner",
    title: "Calendar",
    body: "Day, week, and month sit on MedicalTrack’s own study calendar. Availability is an interval with a kind. Recurring duties and one-off blocks both have a place. The planner suggests lighter work on duty days and deeper work on days that are open. You can keep a plan that the workload check has flagged.",
  },
  {
    id: "today",
    title: "Today",
    body: "Focus mode is one session: an intention, a timer, and a result. Pause and resume stay on that session. A partial result can leave a shorter follow-up instead of pretending the block was finished.",
  },
  {
    id: "recovery",
    title: "Recovery",
    body: "The recovery list picks up missed work, partial work, deferred work, sessions that overlap a shift, and sessions that fall inside the post-call window. Suggested splits place remaining minutes into safe slots. If the slots cannot hold the minutes, the work stays listed.",
  },
  {
    id: "progress",
    title: "Progress and revision",
    body: "Coverage, planned time, completed time, and a revision queue live together. Weak-topic suggestions come from what you marked and from practice results you are allowed to use. You can edit them. Readiness is a summary of that record.",
  },
  {
    id: "alerts",
    title: "Alerts",
    body: "The centre raises burnout risk, target-date pressure, overdue sessions, and schedule warnings. Quiet hours suppress noise. An email digest is sent when you trigger it. Streaks skip days that are already shift or rest.",
  },
  {
    id: "library",
    title: "Library, cards, and practice",
    body: "Notes, links, and private PDF or image uploads belong to your account. You can correct extracted text. Search and study help use the passage you select. Practice presents reviewed MCQs one card at a time; timed attempts reveal answers after submission.",
  },
];

export default function ProductPage() {
  return (
    <MarketingPage
      kicker="Product"
      title="A planner that knows the difference between a shift and a study block."
      lede="MedicalTrack is the signed-in workspace: calendar, today, recovery, progress, alerts, and a private library. The public directory is a separate, reviewed shelf."
    >
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <SpecimenBoard />
        <WeekLedger />
      </div>

      <div className="mt-16 grid gap-10">
        {notes.map((note, index) => {
          const Icon = noteIcons[note.id] ?? CalendarDays;
          return (
          <Reveal key={note.id} delay={index * 0.03}>
            <article id={note.id} className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:p-6 lg:grid-cols-[14rem_1fr]">
              <div className="flex items-center gap-3 lg:flex-col lg:items-start">
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-paper text-pine">
                  <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <p className="font-mono text-[11px] tracking-[0.16em] text-moss uppercase">{note.title}</p>
              </div>
              <p className="max-w-3xl text-base leading-7 text-ink/75">{note.body}</p>
            </article>
          </Reveal>
          );
        })}
      </div>

      <div className="mt-16 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="font-serif text-2xl text-ink">Session status</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {sessionStatuses.map((status) => (
              <li key={status.name} className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6">
                <span className="w-32 shrink-0 text-sm font-semibold text-ink">{status.name}</span>
                <span className="text-sm leading-6 text-ink/65">{status.meaning}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-serif text-2xl text-ink">Block kinds</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {blockKinds.map((block) => (
              <li key={block.name} className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6">
                <span className="w-32 shrink-0 text-sm font-semibold text-ink">{block.name}</span>
                <span className="text-sm leading-6 text-ink/65">{block.meaning}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-16">
        <h2 className="font-serif text-2xl text-ink">Where to open each part</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {capabilities.map((item) => (
            <li key={item.key} className="rounded-xl border border-line bg-white px-4 py-4">
              <p className="text-sm font-semibold text-ink">{item.place}</p>
              <p className="mt-1 text-sm leading-6 text-ink/65">{item.title}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink/60">
          The signed-in app opens from{" "}
          <Link href="/sign-in" className="font-semibold text-pine">
            sign in
          </Link>
          . Public routes stay available without an account:{" "}
          <Link href="/explore" className="font-semibold text-pine">
            Explore
          </Link>
          ,{" "}
          <Link href="/papers" className="font-semibold text-pine">
            Papers
          </Link>
          , and{" "}
          <Link href="/updates" className="font-semibold text-pine">
            Updates
          </Link>
          .
        </p>
      </div>
      <CloseBand
        title="Open an account when the week you can keep is the one you want."
        secondaryHref="/how-it-works"
        secondaryLabel="How it works"
      />
    </MarketingPage>
  );
}
