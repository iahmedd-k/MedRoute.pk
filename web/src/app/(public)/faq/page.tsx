import type { Metadata } from "next";
import { CloseBand } from "@/components/marketing/close-band";
import { FaqList } from "@/components/marketing/faq-list";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { faqs } from "@/components/marketing/site";

export const metadata: Metadata = {
  title: "Questions",
  description:
    "Answers about MedicalTrack plans, missed sessions, streaks, privacy, the PRP merit estimate, and what the product will not decide.",
};

export default function FaqPage() {
  return (
    <MarketingPage
      kicker="Questions"
      title="Straight answers about the planner, the directory, and the account."
      lede="If a fact about an exam is not on Explore with a source, it is not something these pages will invent."
    >
      <FaqList items={faqs} />
      <CloseBand
        title="If the answer is not here, it is not a fact this site will invent."
        primaryHref="/contact"
        primaryLabel="Write to us"
        secondaryHref="/explore"
        secondaryLabel="Exam directory"
      />
    </MarketingPage>
  );
}
