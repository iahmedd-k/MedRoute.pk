import type { Metadata } from "next";
import Link from "next/link";
import { CloseBand } from "@/components/marketing/close-band";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { PathwayBoard } from "@/components/marketing/pathway-board";

export const metadata: Metadata = {
  title: "Pathways",
  description:
    "How MedicalTrack treats MBBS, BDS, FCPS, MCPS, IMM, MD/MS, USMLE, PLAB, MRCP(UK), AMC, and DHA: planning context, not eligibility decisions.",
};

export default function PathwaysPage() {
  return (
    <MarketingPage
      kicker="Pathways"
      title="The route is context for a plan. It is not a decision MedicalTrack makes for you."
      lede="Each pathway below is a way to organise study. Published facts in Explore carry a source and a review. Anything still awaiting that review is kept off the public page."
    >
      <PathwayBoard />
      <p className="mt-10 max-w-2xl text-sm leading-7 text-ink/70">
        The live directory is{" "}
        <Link href="/explore" className="font-semibold text-pine">
          Explore
        </Link>
        . Sample links live under{" "}
        <Link href="/papers" className="font-semibold text-pine">
          Papers
        </Link>
        . Notices and the PRP estimate live under{" "}
        <Link href="/updates" className="font-semibold text-pine">
          Updates
        </Link>
        . If a route is missing there, it has not been published yet.
      </p>
      <CloseBand
        title="Pick a route, then block the hours that are already taken."
        body="A study plan starts only after you choose a target. Eligibility stays with the examining authority."
        secondaryHref="/explore"
        secondaryLabel="Open the directory"
      />
    </MarketingPage>
  );
}
