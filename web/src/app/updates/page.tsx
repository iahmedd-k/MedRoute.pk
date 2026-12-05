import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PrpMeritCalculator } from "@/features/merit/components/prp-merit-calculator";
import { listPublishedOfficialUpdates } from "@/features/merit/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function UpdatesPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading official updates...</p>
        </main>
      }
    >
      <PublishedUpdates />
    </Suspense>
  );
}

async function PublishedUpdates() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const updates = await listPublishedOfficialUpdates(supabase);

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-4xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">
              MEDICALTRACK · UPDATES &amp; MERIT
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Official Updates &amp; Merit Calculator
            </h1>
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

        <div className="mt-8 space-y-8">
          <PrpMeritCalculator />

          <section>
            <h2 className="text-base font-semibold text-slate-950">
              Reviewed Official Announcements ({updates.length})
            </h2>
            {updates.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                No published announcements yet. Only admin-reviewed official notices appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {updates.map((upd) => (
                  <li
                    key={upd.id}
                    className="rounded-2xl border border-slate-200 p-4 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-slate-950">{upd.title}</h3>
                      {upd.publishedDate && (
                        <span className="text-xs text-slate-500">{upd.publishedDate}</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-slate-600">{upd.summary}</p>
                    <a
                      href={upd.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs font-semibold text-teal-800 hover:underline"
                    >
                      Read official source ↗
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
