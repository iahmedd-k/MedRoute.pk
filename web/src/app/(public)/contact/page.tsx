import type { Metadata } from "next";
import { ContactForm } from "@/components/marketing/contact-form";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { CONTACT_EMAIL } from "@/components/marketing/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to MedicalTrack about the planner, a pathway, or your account.",
};

export default function ContactPage() {
  return (
    <MarketingPage
      kicker="Contact"
      title="Write with the exam, the stage, and the question."
      lede="Account export and deletion live in Settings after you sign in. This page is for everything else, and it does not store the message."
    >
      <div className="grid gap-10 lg:grid-cols-[1fr_16rem]">
        <ContactForm />
        <aside className="space-y-6 text-sm leading-6 text-ink/70">
          <div>
            <p className="font-mono text-[10px] tracking-[0.16em] text-ink/40 uppercase">Email</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="mt-2 block font-semibold text-ink">
              {CONTACT_EMAIL}
            </a>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-[0.16em] text-ink/40 uppercase">Useful to include</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>Stage of training</li>
              <li>Exam, if you have chosen one</li>
              <li>Whether the question is about a plan, a file, or a public page</li>
            </ul>
          </div>
          <p>
            For an eligibility or date question, check the authority named on the Explore page before
            you write. MedicalTrack cannot confirm it for you.
          </p>
        </aside>
      </div>
    </MarketingPage>
  );
}
