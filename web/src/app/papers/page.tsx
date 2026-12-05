import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PapersDirectory } from "@/features/papers/components/papers-directory";
import { listPublishedSamplePapers } from "@/features/papers/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function PapersPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading sample papers...</p>
        </main>
      }
    >
      <PublishedPapers />
    </Suspense>
  );
}

async function PublishedPapers() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const papers = await listPublishedSamplePapers(supabase);

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-4xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">
              MEDICALTRACK · SAMPLE &amp; PAST PAPERS
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Official Samples &amp; Exam Guides
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Reviewed directory of official sample papers, exam blueprints, and OSPE guides.
              External links open the issuing authority or reviewed reference directly.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/explore"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Explore
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Planner
            </Link>
          </div>
        </header>

        <PapersDirectory papers={papers} />
      </section>
    </main>
  );
}
