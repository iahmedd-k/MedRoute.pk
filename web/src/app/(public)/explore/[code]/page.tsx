import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { getPublishedExamDetail } from "@/features/explore/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface ExamDetailPageProps {
  params: Promise<{ code: string }>;
}

export const metadata: Metadata = {
  title: "Pathway",
  description:
    "A reviewed exam pathway with its source, topics, and official notices. Eligibility stays with the issuing authority.",
};

export default function ExamDetailPage({ params }: ExamDetailPageProps) {
  return (
    <Suspense
      fallback={
        <MarketingPage kicker="Pathway" title="Loading pathway" lede="Fetching the reviewed record.">
          <p className="text-sm text-ink/60">Loading pathway details…</p>
        </MarketingPage>
      }
    >
      <PublishedExamDetail params={params} />
    </Suspense>
  );
}

async function PublishedExamDetail({ params }: ExamDetailPageProps) {
  await connection();
  const { code } = await params;
  const decodedCode = decodeURIComponent(code);
  const supabase = await createSupabaseServerClient();
  const detail = await getPublishedExamDetail(supabase, decodedCode);

  if (!detail) {
    notFound();
  }

  const { exam, topics, updates } = detail;

  return (
    <MarketingPage kicker={exam.category} title={exam.title} lede={exam.summary}>
      <Link
        href="/explore"
        className="text-sm font-semibold text-pine underline decoration-pine/30 underline-offset-4"
      >
        Back to the directory
      </Link>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink/60">
        <span className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-semibold text-pine">
          {exam.studentLabel}
        </span>
        <span>
          {exam.level} · Version {exam.version}
          {exam.effectiveDate ? ` · Effective ${exam.effectiveDate}` : ""}
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <a
          href={exam.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-pine underline decoration-pine/30 underline-offset-4"
        >
          Official source
        </a>
        {exam.reviewedBy ? <span className="text-ink/55">Reviewed by {exam.reviewedBy}</span> : null}
      </div>

      <p className="mt-5 max-w-3xl rounded-xl border border-line bg-white px-4 py-3 text-sm leading-6 text-ink/70">
        Discovery summary only. Final exam rules, dates, and eligibility are governed by the official
        authority linked above.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
          <h2 className="font-serif text-2xl text-ink">Reviewed topics ({topics.length})</h2>
          {topics.length === 0 ? (
            <p className="mt-3 text-sm leading-6 text-ink/60">
              No reviewed curriculum topics published for this version yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {topics.map((topic) => (
                <li key={topic.id} className="rounded-lg border border-line bg-paper px-3 py-3">
                  <p className="text-sm font-semibold text-ink">{topic.title}</p>
                  <p className="mt-1 text-xs leading-5 text-ink/55">
                    {topic.subjectName}
                    {topic.paper ? ` · ${topic.paper}` : ""}
                    {topic.estimatedMinutes ? ` · ~${topic.estimatedMinutes} min` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
          <h2 className="font-serif text-2xl text-ink">Official updates ({updates.length})</h2>
          {updates.length === 0 ? (
            <p className="mt-3 text-sm leading-6 text-ink/60">No published updates recorded yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {updates.map((upd) => (
                <li key={upd.id} className="rounded-lg border border-line bg-paper p-3">
                  <p className="text-sm font-semibold text-ink">{upd.title}</p>
                  <p className="mt-1 text-xs leading-5 text-ink/65">{upd.summary}</p>
                  <a
                    href={upd.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex text-xs font-semibold text-pine underline decoration-pine/30 underline-offset-4"
                  >
                    Read notice
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="mt-8 max-w-3xl text-sm leading-6 text-ink/60">
        MedicalTrack provides study planning and source-linked pathway notes. It does not decide
        eligibility or submit applications.
      </p>
    </MarketingPage>
  );
}
