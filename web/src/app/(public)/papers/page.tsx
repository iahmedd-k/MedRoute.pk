import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { PapersDirectory } from "@/features/papers/components/papers-directory";
import { listPublishedSamplePapers } from "@/features/papers/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Papers",
  description:
    "Reviewed links to official sample papers, exam blueprints, and OSPE guides. Each link opens at the issuer or a reviewed reference.",
};

export default function PapersPage() {
  return (
    <Suspense
      fallback={
        <MarketingPage
          kicker="Papers"
          title="Official samples and exam guides"
          lede="Loading the reviewed directory."
        >
          <p className="text-sm text-ink/60">Loading sample papers…</p>
        </MarketingPage>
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
    <MarketingPage
      kicker="Papers"
      title="Official samples and exam guides"
      lede="A reviewed directory of official sample papers, blueprints, and OSPE guides. External links open the issuing authority or a reviewed reference. MedicalTrack does not host a copied question bank."
    >
      <PapersDirectory papers={papers} />
    </MarketingPage>
  );
}
