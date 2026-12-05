import { CalendarClock, Compass, ListChecks, Route, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import { CloseBand } from "@/components/marketing/close-band";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { Reveal } from "@/components/marketing/reveal";
import { flows } from "@/components/marketing/site";

const flowIcons: Record<(typeof flows)[number]["index"], LucideIcon> = {
  "01": Compass,
  "02": Route,
  "03": CalendarClock,
  "04": ListChecks,
};

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How a MedicalTrack plan is started, how a duty change is handled, and how a week is closed without deleting missed work.",
};

export default function HowItWorksPage() {
  return (
    <MarketingPage
      kicker="How it works"
      title="Four flows. The same rule in each: show the change before you keep it."
      lede="You can arrive with an exam already chosen, or with a route still undecided. Either way the planner waits for your availability before it drafts a session."
    >
      <ol className="space-y-14">
        {flows.map((flow) => {
          const Icon = flowIcons[flow.index];
          return (
          <Reveal key={flow.index}>
            <li className="grid gap-6 border-t border-line pt-8 lg:grid-cols-[16rem_1fr]">
              <div>
                <span className="grid h-11 w-11 place-items-center rounded-lg border border-line bg-white text-pine">
                  <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <p className="mt-4 font-serif text-4xl text-pine/75">{flow.index}</p>
                <h2 className="mt-3 text-xl font-semibold text-ink">{flow.title}</h2>
                <p className="mt-2 text-sm leading-6 text-ink/65">{flow.summary}</p>
              </div>
              <ol className="space-y-3">
                {flow.steps.map((step, index) => (
                  <li key={step} className="grid grid-cols-[2rem_1fr] gap-3 rounded-xl border border-line bg-white px-4 py-4">
                    <span className="font-mono text-xs text-ink/40">{index + 1}</span>
                    <p className="text-sm leading-6 text-ink/80">{step}</p>
                  </li>
                ))}
              </ol>
            </li>
          </Reveal>
          );
        })}
      </ol>
      <CloseBand
        title="The first session is supposed to be small enough to finish."
        secondaryHref="/product"
        secondaryLabel="Product notes"
      />
    </MarketingPage>
  );
}
