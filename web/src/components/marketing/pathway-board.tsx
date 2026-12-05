"use client";

import { Globe2, GraduationCap, Stethoscope, type LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { pathways } from "@/components/marketing/site";

const groups: readonly {
  id: string;
  title: string;
  note: string;
  icon: LucideIcon;
  codes: readonly string[];
}[] = [
  {
    id: "students",
    title: "During the degree",
    note: "The week is built beside lectures, using the books you already own.",
    icon: GraduationCap,
    codes: ["MBBS", "BDS"],
  },
  {
    id: "postgraduate",
    title: "After graduation",
    note: "Duties, leave, and calls stay on the calendar with the sitting you chose.",
    icon: Stethoscope,
    codes: ["FCPS", "MCPS", "IMM", "MD/MS"],
  },
  {
    id: "international",
    title: "A sitting outside Pakistan",
    note: "The planner follows your hours. Rules stay with the issuing body.",
    icon: Globe2,
    codes: ["USMLE", "PLAB", "MRCP", "AMC", "DHA"],
  },
];

export function PathwayBoard() {
  const reduce = useReducedMotion();

  return (
    <div className="space-y-12">
      {groups.map((group) => {
        const Icon = group.icon;
        const items = group.codes
          .map((code) => pathways.find((pathway) => pathway.code === code))
          .filter((pathway) => pathway !== undefined);

        return (
          <section key={group.id} aria-labelledby={`pathway-group-${group.id}`}>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-white text-pine">
                <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <div>
                <h2 id={`pathway-group-${group.id}`} className="text-lg font-semibold text-ink">
                  {group.title}
                </h2>
                <p className="mt-1 max-w-xl text-sm leading-6 text-ink/65">{group.note}</p>
              </div>
            </div>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {items.map((pathway) => (
                <li key={pathway.code} id={pathway.code} className="scroll-mt-24">
                  <motion.article
                    className="flex h-full flex-col rounded-xl border border-line bg-white p-5"
                    whileHover={reduce ? undefined : { y: -3 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-mono text-xs font-medium tracking-[0.14em] text-pine uppercase">
                        {pathway.code}
                      </p>
                      <p className="text-[11px] font-medium tracking-wide text-ink/45 uppercase">
                        {pathway.audience}
                      </p>
                    </div>
                    <h3 className="mt-3 font-serif text-2xl text-ink">{pathway.name}</h3>
                    <p className="mt-2 flex-1 text-sm leading-6 text-ink/70">{pathway.summary}</p>
                  </motion.article>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
