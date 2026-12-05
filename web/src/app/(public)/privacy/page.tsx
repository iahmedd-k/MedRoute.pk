import type { Metadata } from "next";
import Link from "next/link";
import { LegalSections } from "@/components/marketing/legal-sections";
import { MarketingPage } from "@/components/marketing/marketing-page";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How MedicalTrack handles accounts, study plans, private files, study help, and email. Export and deletion are available in Settings.",
};

const sections = [
  {
    title: "Account",
    body: "Sign-in is handled by Supabase Auth. The profile stores the stage of training you report and is tied to that account. Server pages check the signed-in user before they show a plan, a library, or settings.",
  },
  {
    title: "Plans, sessions, and alerts",
    body: "Study plans, availability, and sessions are stored in Postgres. Row-level security limits those rows to the owning account. One plan can be active at a time. Archived plans remain until you delete the account. Alerts are computed from your plan. Quiet hours are a preference you set. An email digest is sent only when you trigger it, through the server-side email provider.",
  },
  {
    title: "Files and study help",
    body: "Uploads go to private storage on your account. Extracted text can be corrected by you. Search and study help use the passage you select while you are online. They are not a scan of every file you have saved. Practice attempts and saved MCQ answers are stored as part of your account.",
  },
  {
    title: "Public pages",
    body: "Explore, Papers, and Updates show reviewed shared content. That content is separate from your notes. Viewing it does not add it to your library.",
  },
  {
    title: "Export and deletion",
    body: "Settings can download a JSON copy of the account and can delete the account. Those actions are explicit. Editing a session does not delete history.",
  },
  {
    title: "What this product is for",
    body: "MedicalTrack is an education and planning product. Personal study data is used to run the planner you asked for. It is not an advertising profile, and it is not used to make a clinical or eligibility decision.",
  },
];

export default function PrivacyPage() {
  return (
    <MarketingPage
      kicker="Privacy"
      title="Your plan is account data. The exam directory is not."
      lede="This notice describes how the product is built today. It is the operational privacy description for MedicalTrack, not a certification badge."
    >
      <LegalSections
        sections={sections}
        closing={
          <p className="text-sm leading-7 text-ink/70">
            Questions about a specific account can go through{" "}
            <Link href="/contact" className="font-semibold text-pine">
              Contact
            </Link>
            . Signed-in controls are on the settings page after{" "}
            <Link href="/sign-in" className="font-semibold text-pine">
              sign in
            </Link>
            .
          </p>
        }
      />
    </MarketingPage>
  );
}
