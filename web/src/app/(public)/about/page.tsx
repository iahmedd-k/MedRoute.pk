import { Archive, Clock3, Library, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CloseBand } from "@/components/marketing/close-band";
import { MarketingPage } from "@/components/marketing/marketing-page";

export const metadata: Metadata = {
  title: "About",
  description:
    "MedicalTrack is a shift-aware study planner for medical students and doctors. It keeps public exam facts source-linked and private study material on the account that owns it.",
};

const principles = [
  {
    title: "Availability first",
    body: "A plan starts from classes, duties, leave, and rest. The syllabus does not get to ignore the rota.",
    icon: Clock3,
  },
  {
    title: "Source on the public shelf",
    body: "Shared exam content carries a source, a reviewer, and a review date. Secondary notes do not stand in for an official curriculum.",
    icon: Library,
  },
  {
    title: "Private material stays private",
    body: "Notes, uploads, cards, and plans belong to the account. Row-level security is the boundary, not a label on the screen.",
    icon: Lock,
  },
  {
    title: "History is kept",
    body: "Missed work and archived plans remain. Deletion is an account action in Settings, with an export beside it.",
    icon: Archive,
  },
];

export default function AboutPage() {
  return (
    <MarketingPage
      kicker="About"
      title="MedicalTrack is a study route for people whose weeks are already spoken for."
      lede="It is built for MBBS and BDS students, house officers, postgraduate trainees, and candidates sitting selected international exams. The product lives at medicaltrack.me."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {principles.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.title} className="rounded-xl border border-line bg-white p-6">
              <span className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-paper text-pine">
                <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-ink">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-ink/70">{item.body}</p>
            </article>
          );
        })}
      </div>

      <div className="mt-14 max-w-3xl space-y-4 text-base leading-7 text-ink/75">
        <p>
          Pakistani postgraduate routes in the planner include FCPS, MCPS, IMM, and MD/MS. International
          routes include USMLE, MRCP(UK), PLAB, AMC, and DHA. The detailed FCPS Part-I topic hierarchy
          waits on a reviewed import of the current CPSP curriculum. Until that review exists, the
          public pages stay at pathway level and link out to official sources.
        </p>
        <p>
          Question-bank publishing is a separate medical and rights process. The app does not present
          an open bank of questions. Practice inside an account runs only on items cleared for that
          use. Practice answers are shown only in the feedback or results state for your attempt.
        </p>
        <p>
          MedicalTrack does not give clinical advice, decide eligibility, submit an application, or
          guarantee a result. The PRP merit tool is a calculator for planning. Selection remains an
          official process.
        </p>
      </div>

      <p className="mt-10 text-sm text-ink/60">
        Read the{" "}
        <Link href="/product" className="font-semibold text-pine">
          product notes
        </Link>
        , the{" "}
        <Link href="/privacy" className="font-semibold text-pine">
          privacy notice
        </Link>
        , or{" "}
        <Link href="/contact" className="font-semibold text-pine">
          write to us
        </Link>
        .
      </p>
      <CloseBand
        title="The next useful screen is one session, not the whole syllabus."
        secondaryHref="/how-it-works"
        secondaryLabel="How a plan is built"
      />
    </MarketingPage>
  );
}
