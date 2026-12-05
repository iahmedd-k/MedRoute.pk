import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ExamCatalogList } from "@/features/explore/components/exam-catalog-list";
import { listPublishedExams } from "@/features/explore/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading exam pathways...</p>
        </main>
      }
    >
      <PublishedExplore />
    </Suspense>
  );
}

async function PublishedExplore() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const exams = await listPublishedExams(supabase);

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-4xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">MEDICALTRACK · EXPLORE</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Exam &amp; Pathway Directory
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Only reviewed, source-linked exam pathways appear here. Always confirm final
              eligibility and dates directly with the official examining authority.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/papers"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Sample Papers
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Planner
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Home
            </Link>
          </div>
        </header>

        <ExamCatalogList exams={exams} />
      </section>
    </main>
  );
}
