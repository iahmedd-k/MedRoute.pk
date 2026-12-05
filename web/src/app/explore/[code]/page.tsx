import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getPublishedExamDetail } from "@/features/explore/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface ExamDetailPageProps {
  params: Promise<{ code: string }>;
}

export default function ExamDetailPage({ params }: ExamDetailPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading pathway details...</p>
        </main>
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
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-4xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <Link href="/explore" className="text-sm font-medium text-teal-800 hover:underline">
          ← Back to Explore
        </Link>

        <header className="mt-5 border-b border-slate-100 pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-900">
              {exam.studentLabel}
            </span>
            <span className="text-xs text-slate-500">
              {exam.category} · Version {exam.version}
              {exam.effectiveDate ? ` · Effective ${exam.effectiveDate}` : ""}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            {exam.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{exam.level}</p>
          <p className="mt-4 text-sm leading-6 text-slate-700">{exam.summary}</p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <a
              href={exam.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-teal-800 hover:underline"
            >
              Official / Source Reference ↗
            </a>
            {exam.reviewedBy && <span>Reviewed by: {exam.reviewedBy}</span>}
          </div>
        </header>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-950">
              Reviewed Topics ({topics.length})
            </h2>
            {topics.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No reviewed curriculum topics published for this version yet.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {topics.map((topic) => (
                  <li
                    key={topic.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                  >
                    <p className="font-medium text-slate-900">{topic.title}</p>
                    <p className="text-xs text-slate-500">
                      {topic.subjectName}
                      {topic.paper ? ` · ${topic.paper}` : ""}
                      {topic.estimatedMinutes ? ` · ~${topic.estimatedMinutes} min` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-950">
              Official Updates ({updates.length})
            </h2>
            {updates.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No published updates recorded yet.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {updates.map((upd) => (
                  <li key={upd.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm">
                    <p className="font-medium text-slate-900">{upd.title}</p>
                    <p className="mt-1 text-xs text-slate-600">{upd.summary}</p>
                    <a
                      href={upd.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs font-semibold text-teal-800 hover:underline"
                    >
                      Read notice ↗
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <p className="mt-8 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">
          MedicalTrack provides study planning and source-linked pathway guidance only. It does
          not decide official exam eligibility or submit applications.
        </p>
      </section>
    </main>
  );
}
