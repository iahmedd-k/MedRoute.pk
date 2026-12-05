import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { PrpMeritCalculator } from "@/features/merit/components/prp-merit-calculator";
import { listPublishedOfficialUpdates } from "@/features/merit/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Updates",
  description:
    "Reviewed official notices and a PRP merit calculator labelled as a planning estimate, not a selection decision.",
};

export default function UpdatesPage() {
  return (
    <Suspense
      fallback={
        <MarketingPage
          kicker="Updates"
          title="Official notices and a labelled merit estimate"
          lede="Loading reviewed announcements."
        >
          <p className="text-sm text-ink/60">Loading official updates…</p>
        </MarketingPage>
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
    <MarketingPage
      kicker="Updates"
      title="Official notices and a labelled merit estimate"
      lede="Announcements appear here after review, with a link back to the issuer. The merit figure is for planning. It does not decide a PRP seat."
    >
      <div className="space-y-10">
        <p className="rounded-xl border border-clay/25 bg-[#f8f1ec] px-4 py-3 text-sm leading-6 text-clay">
          Merit calculations are planning estimates and never guarantee selection. Verify the current
          official PRP policy and induction rules on{" "}
          <a
            href="https://prp.phf.gop.pk/"
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline decoration-clay/40 underline-offset-4"
          >
            prp.phf.gop.pk
          </a>
          .
        </p>
        <PrpMeritCalculator />

        <section>
          <h2 className="font-serif text-2xl text-ink">
            Reviewed official announcements ({updates.length})
          </h2>
          {updates.length === 0 ? (
            <p className="mt-4 rounded-xl border border-line bg-white px-5 py-6 text-sm leading-6 text-ink/65">
              No published announcements yet. Only reviewed official notices appear here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {updates.map((upd) => (
                <li key={upd.id} className="rounded-xl border border-line bg-white p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink">{upd.title}</h3>
                    {upd.publishedDate ? (
                      <span className="font-mono text-[11px] text-ink/45">{upd.publishedDate}</span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink/70">{upd.summary}</p>
                  <a
                    href={upd.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex text-sm font-semibold text-pine underline decoration-pine/30 underline-offset-4"
                  >
                    Read official source
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </MarketingPage>
  );
}
