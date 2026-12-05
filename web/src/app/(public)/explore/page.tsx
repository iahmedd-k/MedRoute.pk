import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { ExamCatalogList } from "@/features/explore/components/exam-catalog-list";
import { listPublishedExams } from "@/features/explore/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Explore",
  description:
    "Reviewed, source-linked exam pathways. Confirm eligibility and dates with the examining authority.",
};

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <MarketingPage
          kicker="Directory"
          title="Exam & pathway directory"
          lede="Loading reviewed pathways."
        >
          <p className="text-sm text-ink/60">Loading exam pathways…</p>
        </MarketingPage>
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
    <MarketingPage
      kicker="Directory"
      title="Exam & pathway directory"
      lede="Only reviewed, source-linked exam pathways appear here. Confirm eligibility, dates, centres, and fees with the examining authority."
    >
      <ExamCatalogList exams={exams} />
    </MarketingPage>
  );
}
