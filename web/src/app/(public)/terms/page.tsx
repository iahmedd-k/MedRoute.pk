import type { Metadata } from "next";
import Link from "next/link";
import { LegalSections } from "@/components/marketing/legal-sections";
import { MarketingPage } from "@/components/marketing/marketing-page";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "MedicalTrack is an education and planning service. It does not provide clinical advice, eligibility decisions, or guaranteed exam results.",
};

const sections = [
  {
    title: "The service",
    body: "MedicalTrack provides a study planner, a private library, and a public directory of reviewed exam information at medicaltrack.me. Features can change as the product is built. A page that describes a tool is describing the tool as it currently works.",
  },
  {
    title: "Not a clinical or official decision",
    body: "Nothing in the product is clinical advice, a diagnosis, or a treatment recommendation. Nothing in Explore, Papers, Updates, or the merit calculator is an eligibility decision, an application, or a promise of selection or a pass. You confirm dates, fees, centres, and rules with the issuing authority.",
  },
  {
    title: "Your material",
    body: "You keep responsibility for the notes, files, and cards you add. Upload only what you have the right to store. Shared exam pages are published by MedicalTrack after review and remain distinct from your library. Do not treat a specimen layout on the marketing site as your data.",
  },
  {
    title: "Accounts",
    body: "You need an account for plans, files, alerts, and settings. You can export a JSON copy and you can delete the account. Keep the sign-in to yourself. Activity on the account is treated as yours.",
  },
  {
    title: "Acceptable use",
    body: "Use the product for your own study planning. Do not attempt to read another person’s private rows, disrupt the service, or present MedicalTrack output as an official notice.",
  },
  {
    title: "Availability",
    body: "The service is provided as it runs. Study plans depend on the account being reachable. This notice does not promise uninterrupted access.",
  },
];

export default function TermsPage() {
  return (
    <MarketingPage
      kicker="Terms"
      title="Use MedicalTrack as a planner. Keep official decisions with the authority that owns them."
      lede="These terms describe the service as an education and planning product. They sit alongside the privacy notice."
    >
      <LegalSections
        sections={sections}
        closing={
          <p className="text-sm leading-7 text-ink/70">
            See also{" "}
            <Link href="/privacy" className="font-semibold text-pine">
              Privacy
            </Link>{" "}
            and{" "}
            <Link href="/about" className="font-semibold text-pine">
              About
            </Link>
            .
          </p>
        }
      />
    </MarketingPage>
  );
}
