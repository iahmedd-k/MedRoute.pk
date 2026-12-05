"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

const days = [
  {
    id: "post-call",
    label: "Post-call",
    date: "Thu 6 Dec",
    headline: "Rest is blocked. One short pass remains.",
    blocks: [
      { time: "08:00–14:00", title: "Rest", detail: "Protected after the night call", tone: "rest" },
      { time: "19:10–19:35", title: "Pharmacology", detail: "Autonomic drugs · one pass · 25 min", tone: "study" },
    ],
    note: "Thursday’s 90-minute block was shortened and kept. The minutes were not dropped.",
    warning: "Heavy week · the plan stays editable",
    chips: ["Rest protected", "25 min kept"],
  },
  {
    id: "off",
    label: "Off day",
    date: "Sat 8 Dec",
    headline: "An open day can hold the deep work.",
    blocks: [
      { time: "09:00–10:30", title: "Anatomy", detail: "Limbs · from your own notes · 90 min", tone: "study" },
      { time: "11:00–11:40", title: "Recall", detail: "Cards you wrote · 40 min", tone: "study" },
      { time: "16:00–17:30", title: "Pathology", detail: "Inflammation · 90 min", tone: "study" },
    ],
    note: "Two sessions that left the duty days were placed here, still attached to the same topics.",
    warning: "Full study day · three sessions, with breaks left in",
    chips: ["Open day", "Deep work placed"],
  },
  {
    id: "duty",
    label: "Night duty",
    date: "Wed 5 Dec",
    headline: "The shift owns the night. Study moves.",
    blocks: [
      { time: "20:00–08:00", title: "Night shift", detail: "Blocked · no session is placed on top", tone: "shift" },
      { time: "08:00–14:00", title: "Post-call rest", detail: "Queued for Thursday morning", tone: "rest" },
    ],
    note: "The deep pathology session moved to Saturday. Today keeps a record of why it moved.",
    warning: "Duty day · lighter work only",
    chips: ["Night blocked", "Study moved"],
  },
] as const;

const toneClass = {
  study: "border-pine/20 bg-pine/5",
  rest: "border-clay/25 bg-[#f8f1ec]",
  shift: "border-ink/10 bg-paper",
} as const;

export function SpecimenBoard() {
  const [active, setActive] = useState<(typeof days)[number]["id"]>("post-call");
  const reduce = useReducedMotion();
  const day = days.find((item) => item.id === active) ?? days[0];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/70 bg-white shadow-[0_30px_80px_-36px_rgba(0,0,0,0.55)]">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div>
          <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-ink/45 uppercase">
            Today · specimen
          </p>
          <p className="mt-1 text-sm font-medium text-ink">House officer · a sitting in view</p>
        </div>
        <p className="font-mono text-xs text-ink/50">{day.date}</p>
      </div>

      <div className="border-b border-line px-3 py-3 sm:px-4" role="tablist" aria-label="Specimen days">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-paper p-1">
          {days.map((item) => {
            const selected = item.id === day.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`specimen-tab-${item.id}`}
                aria-selected={selected}
                aria-controls={`specimen-panel-${item.id}`}
                className={`rounded-md px-2 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine sm:text-sm ${
                  selected ? "bg-white text-ink shadow-sm" : "text-ink/55 hover:text-ink"
                }`}
                onClick={() => setActive(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={day.id}
          role="tabpanel"
          id={`specimen-panel-${day.id}`}
          aria-labelledby={`specimen-tab-${day.id}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="px-4 py-4 sm:px-5"
        >
          <p className="font-serif text-xl leading-snug text-ink">{day.headline}</p>
          <ul className="mt-4 space-y-2">
            {day.blocks.map((block) => (
              <li
                key={`${day.id}-${block.time}`}
                className={`rounded-lg border px-3 py-3 ${toneClass[block.tone]}`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-semibold text-ink">{block.title}</p>
                  <p className="font-mono text-[11px] text-ink/55">{block.time}</p>
                </div>
                <p className="mt-1 text-xs leading-5 text-ink/65">{block.detail}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-6 text-ink/70">{day.note}</p>
          <p className="mt-3 inline-flex rounded-md border border-clay/30 bg-[#f8f1ec] px-2.5 py-1 text-xs font-medium text-clay">
            {day.warning}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const pulse = [
  { day: "Mon", parts: [{ tone: "shift", size: 2 }, { tone: "study", size: 2 }] },
  { day: "Tue", parts: [{ tone: "study", size: 3 }] },
  { day: "Wed", parts: [{ tone: "shift", size: 4 }] },
  { day: "Thu", parts: [{ tone: "rest", size: 3 }, { tone: "study", size: 1 }] },
  { day: "Fri", parts: [{ tone: "study", size: 2 }] },
  { day: "Sat", parts: [{ tone: "study", size: 4 }] },
  { day: "Sun", parts: [{ tone: "study", size: 1 }] },
] as const;

const pulseClass = {
  study: "bg-moss",
  rest: "bg-[#e7b5a4]",
  shift: "bg-ink/20",
} as const;

export function WeekPulse() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/95 p-4 shadow-[0_18px_50px_-28px_rgba(0,0,0,0.55)] backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-ink/45 uppercase">
          Specimen week
        </p>
        <ul className="flex gap-3 text-[11px] text-ink/55">
          <li className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink/25" />
            Duty
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#e7b5a4]" />
            Rest
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-moss" />
            Study
          </li>
        </ul>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-2" aria-hidden="true">
        {pulse.map((column) => (
          <div key={column.day} className="flex flex-col items-center gap-2">
            <div className="flex h-20 w-full flex-col justify-end gap-1 rounded-lg bg-paper px-1.5 py-1.5">
              {column.parts.map((part, index) => (
                <span
                  key={`${column.day}-${part.tone}-${index}`}
                  className={`block w-full rounded-sm ${pulseClass[part.tone]}`}
                  style={{ height: `${part.size * 14}px` }}
                />
              ))}
            </div>
            <span className="font-mono text-[10px] text-ink/50">{column.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const week = {
  days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  rows: [
    { label: "Duty", cells: ["Morning", "—", "Night", "Night", "—", "—", "—"] },
    { label: "Rest", cells: ["—", "—", "—", "Protected", "—", "—", "—"] },
    { label: "Study", cells: ["2 blocks", "3 blocks", "Moved", "25 min", "2 blocks", "Deep", "Review"] },
  ],
};

const dotClass = {
  study: "bg-moss",
  rest: "bg-[#e7b5a4]",
  shift: "bg-ink/35",
} as const;

export function PlannerStage() {
  const [active, setActive] = useState<(typeof days)[number]["id"]>("post-call");
  const reduce = useReducedMotion();
  const day = days.find((item) => item.id === active) ?? days[0];

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="hero-orb pointer-events-none absolute -inset-10 rounded-full bg-[#1e6b5c]/35 blur-3xl"
      />
      <div className="relative overflow-hidden rounded-[1.6rem] border border-white/15 bg-[#0c2420] shadow-[0_40px_90px_-36px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#e7b5a4]" />
            <span className="h-2 w-2 rounded-full bg-white/25" />
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <p className="ml-2 font-mono text-[10px] font-medium tracking-[0.16em] text-paper/55 uppercase">
              Today · specimen
            </p>
          </div>
          <p className="font-mono text-[11px] text-paper/55">{day.date}</p>
        </div>
        <div className="grid lg:grid-cols-[168px_1fr]">
          <div className="border-b border-white/10 px-4 py-4 lg:border-r lg:border-b-0">
            <p className="font-mono text-[10px] tracking-[0.16em] text-paper/40 uppercase">This week</p>
            <ul className="mt-3 space-y-2" aria-hidden="true">
              {pulse.map((column) => (
                <li key={column.day} className="grid grid-cols-[2rem_1fr] items-center gap-2">
                  <span className="font-mono text-[10px] text-paper/45">{column.day}</span>
                  <span className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-white/10">
                    {column.parts.map((part, index) => (
                      <span
                        key={`${column.day}-${part.tone}-${index}`}
                        className={pulseClass[part.tone]}
                        style={{ flex: part.size }}
                      />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <ul className="mt-4 space-y-1.5 text-[11px] text-paper/50">
              <li className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-white/30" /> Duty
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e7b5a4]" /> Rest
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-moss" /> Study
              </li>
            </ul>
          </div>
          <div className="bg-white px-4 py-4 sm:px-5">
            <div className="grid grid-cols-3 gap-1 rounded-full bg-paper p-1" role="tablist" aria-label="Specimen days">
              {days.map((item) => {
                const selected = item.id === day.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`stage-tab-${item.id}`}
                    aria-selected={selected}
                    aria-controls={`stage-panel-${item.id}`}
                    className={`rounded-full px-2 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine sm:text-sm ${
                      selected ? "bg-pine text-paper shadow-sm" : "text-ink/55 hover:text-ink"
                    }`}
                    onClick={() => setActive(item.id)}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={day.id}
                role="tabpanel"
                id={`stage-panel-${day.id}`}
                aria-labelledby={`stage-tab-${day.id}`}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4"
              >
                <p className="font-serif text-[1.65rem] leading-tight text-ink">{day.headline}</p>
                <ul className="mt-4">
                  {day.blocks.map((block, index) => (
                    <li key={`${day.id}-${block.time}`} className="grid grid-cols-[0.75rem_1fr] gap-3">
                      <div className="flex flex-col items-center">
                        <span className={`mt-4 h-2.5 w-2.5 shrink-0 rounded-full ${dotClass[block.tone]}`} />
                        {index < day.blocks.length - 1 ? <span className="mt-1 w-px flex-1 bg-line" /> : null}
                      </div>
                      <div className={`mb-2 rounded-xl border px-3 py-3 ${toneClass[block.tone]}`}>
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-semibold text-ink">{block.title}</p>
                          <p className="font-mono text-[11px] text-ink/50">{block.time}</p>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-ink/65">{block.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm leading-6 text-ink/70">{day.note}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {day.chips.map((chip) => (
          <p
            key={chip}
            className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-paper"
          >
            {chip}
          </p>
        ))}
      </div>
    </div>
  );
}

export function WeekLedger() {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <p className="text-sm font-semibold text-ink">Specimen week</p>
        <p className="font-mono text-[10px] tracking-[0.14em] text-ink/45 uppercase">Not your account</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-ink/45">
              <th className="px-4 py-2 font-medium" scope="col">
                <span className="sr-only">Kind</span>
              </th>
              {week.days.map((day) => (
                <th key={day} className="px-3 py-2 font-mono text-[11px] font-medium" scope="col">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {week.rows.map((row) => (
              <tr key={row.label} className="border-b border-line last:border-0">
                <th className="px-4 py-3 text-left text-xs font-semibold tracking-wide text-ink/55 uppercase" scope="row">
                  {row.label}
                </th>
                {row.cells.map((cell, index) => (
                  <td key={`${row.label}-${week.days[index]}`} className="px-3 py-3 text-ink">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
