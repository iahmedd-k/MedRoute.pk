"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  Compass,
  FileText,
  Globe2,
  GraduationCap,
  Lock,
  Moon,
  Newspaper,
  PenLine,
  RotateCcw,
  Stethoscope,
  Timer,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { FaqList } from "@/components/marketing/faq-list";
import { PrimaryLink, SecondaryLink } from "@/components/marketing/links";
import { Reveal } from "@/components/marketing/reveal";
import { PlannerStage } from "@/components/marketing/specimen";
import {
  blockKinds,
  capabilities,
  faqs,
  limits,
  pathways,
  sessionStatuses,
  stages,
} from "@/components/marketing/site";

const icons: Record<(typeof capabilities)[number]["key"], LucideIcon> = {
  calendar: CalendarDays,
  today: Timer,
  recovery: RotateCcw,
  progress: TrendingUp,
  alerts: Bell,
  library: BookOpen,
  explore: Compass,
  papers: FileText,
};

const directory = [
  {
    href: "/explore",
    kicker: "Directory",
    title: "Exam and pathway directory",
    body: "Reviewed routes only, each one carrying its source. This is the public record, separate from your private plan.",
    icon: Compass,
  },
  {
    href: "/papers",
    kicker: "Papers",
    title: "Official samples and guides",
    body: "Links to sample papers, blueprints, and OSPE guides. They open at the issuer or a reviewed reference.",
    icon: FileText,
  },
  {
    href: "/updates",
    kicker: "Updates",
    title: "Notices and PRP merit",
    body: "Published official updates, plus a merit calculator that states it is an estimate and not a selection.",
    icon: Newspaper,
  },
];

const method = [
  {
    title: "Set the immovable hours",
    body: "Classes, shifts, leave, rest, and anything else marked busy.",
    icon: Lock,
  },
  {
    title: "Draft into the gaps",
    body: "Duty days stay lighter. Off days can take the longer sessions.",
    icon: PenLine,
  },
  {
    title: "Work one session",
    body: "Today keeps a timer and a single next action.",
    icon: Timer,
  },
  {
    title: "Repair in the open",
    body: "Missed and displaced minutes stay visible until you place them.",
    icon: RotateCcw,
  },
] as const;

const stageIcons: LucideIcon[] = [GraduationCap, Stethoscope, Moon, Globe2];

const promises = [
  { label: "One calendar", detail: "Duty, class, rest, and study share the week." },
  { label: "Work stays owed", detail: "Missed minutes remain until you place them." },
  { label: "Sources stay attached", detail: "Public facts carry a review and a date." },
] as const;

const spans = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-6", "lg:col-span-6", "lg:col-span-3", "lg:col-span-3", "lg:col-span-3", "lg:col-span-3"];

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p
      className={`font-mono text-[11px] font-medium tracking-[0.18em] uppercase ${
        light ? "text-[#d7efe8]" : "text-moss"
      }`}
    >
      {children}
    </p>
  );
}

export function LandingPage() {
  const reduce = useReducedMotion();
  return (
    <main className="flex-1">
      <section className="relative bg-[#071c18] text-paper">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="hero-orb absolute -top-24 right-[-8%] h-[28rem] w-[28rem] rounded-full bg-[#1e6b5c]/45 blur-3xl" />
          <div className="hero-orb absolute bottom-[-6rem] left-[-6%] h-72 w-72 rounded-full bg-[#8a4630]/25 blur-3xl [animation-delay:-8s]" />
          <div
            className="absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(243,240,232,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(243,240,232,0.4) 1px, transparent 1px)",
              backgroundSize: "72px 72px",
              maskImage: "radial-gradient(ellipse at 70% 30%, black, transparent 70%)",
            }}
          />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-24 sm:px-8 sm:pt-16 sm:pb-28 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:pt-20 lg:pb-32">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.16em] text-[#d7efe8] uppercase">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e7b5a4] opacity-70 motion-reduce:animate-none" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-[#e7b5a4]" />
              </span>
              For the hours a rota leaves
            </p>
            <h1 className="mt-6 max-w-xl font-serif text-[2.9rem] leading-[0.94] font-medium tracking-tight text-paper sm:text-6xl lg:text-[4.5rem]">
              Study plans that leave room for{" "}
              <em className="font-medium text-[#f3d7cc]">the shift.</em>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-paper/75">
              Tell MedicalTrack your stage, the exam you are sitting, and the hours that are already
              taken. It drafts sessions into what remains, keeps unfinished work, and warns you when
              a week is too full.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryLink href="/sign-up" light>
                Create your plan
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </PrimaryLink>
              <SecondaryLink href="/explore" onDark>
                Explore the directory
              </SecondaryLink>
            </div>
            <p className="mt-5 text-sm text-paper/60">
              Already registered?{" "}
              <Link
                href="/sign-in"
                className="font-semibold text-paper underline decoration-paper/30 underline-offset-4 hover:decoration-paper"
              >
                Sign in
              </Link>
            </p>
          </Reveal>

          <Reveal delay={0.08} className="relative sm:px-2 sm:pt-4 sm:pb-4">
            <PlannerStage />
            <p className="mt-6 px-1 text-xs leading-5 text-paper/50">
              A specimen day for layout. Your account starts empty, from the stage and rota you enter.
            </p>
          </Reveal>
        </div>

      </section>

      <div className="relative z-10 mx-auto -mt-10 max-w-6xl px-5 sm:px-8">
        <dl className="grid overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-36px_rgba(18,63,56,0.65)] sm:grid-cols-3">
          {promises.map((item) => (
            <div key={item.label} className="border-b border-line px-5 py-5 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0">
              <dt className="font-serif text-2xl text-ink">{item.label}</dt>
              <dd className="mt-1 text-sm leading-6 text-ink/65">{item.detail}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <p className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-ink/40 uppercase">Pathways</p>
          <ul className="flex flex-wrap gap-2">
            {pathways.map((pathway) => (
              <li key={pathway.code}>
                <Link
                  href={`/pathways#${pathway.code}`}
                  className="inline-flex rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink/80 transition hover:border-pine/40 hover:text-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"
                >
                  {pathway.name}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/pathways"
            className="shrink-0 text-sm font-semibold text-pine hover:text-ink sm:ml-auto"
          >
            See how each one is handled
          </Link>
        </div>
      </div>

      <section className="border-b border-line" aria-labelledby="method-title">
        <div className="mx-auto max-w-6xl px-5 pt-16 pb-16 sm:px-8 sm:pt-20 sm:pb-20 lg:pt-24">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <Reveal>
              <Eyebrow>Method</Eyebrow>
              <h2
                id="method-title"
                className="mt-3 font-serif text-4xl leading-[1.02] font-medium text-ink sm:text-6xl"
              >
                The week you can defend.
              </h2>
            </Reveal>
            <Reveal delay={0.05}>
              <p className="max-w-xl text-base leading-7 text-ink/70 lg:pb-2">
                Onboarding asks for a stage and the time that is already committed. Suggested
                sessions land in the gaps. If the load is unrealistic, you see that before you accept
                the plan.
              </p>
            </Reveal>
          </div>
          <ol className="mt-12 border-t border-line">
            {method.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="grid gap-4 border-b border-line py-7 sm:grid-cols-[5.5rem_1fr_auto] sm:items-center sm:gap-8">
                  <span className="font-serif text-5xl leading-none text-pine/20">0{index + 1}</span>
                  <div>
                    <h3 className="font-serif text-3xl leading-tight text-ink">{step.title}</h3>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-ink/65">{step.body}</p>
                  </div>
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-white text-pine">
                    <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
                  </span>
                </li>
              );
            })}
          </ol>
          <Link
            href="/how-it-works"
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-pine underline decoration-pine/30 underline-offset-4"
          >
            Read the four flows
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="border-b border-line bg-white" aria-labelledby="parts-title">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
          <Reveal>
            <Eyebrow>The workspace</Eyebrow>
            <h2
              id="parts-title"
              className="mt-3 max-w-2xl font-serif text-4xl leading-tight font-medium text-ink sm:text-5xl"
            >
              Eight parts of the same plan.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 lg:grid-cols-12">
            {capabilities.map((item, index) => {
              const Icon = icons[item.key];
              const featured = index === 0;
              return (
                <Reveal key={item.key} delay={(index % 4) * 0.04} className={spans[index]}>
                  <motion.article
                    className={`flex h-full flex-col rounded-[1.4rem] border p-5 sm:p-6 ${
                      featured
                        ? "border-transparent bg-[#123f38] text-paper"
                        : "border-line bg-paper text-ink"
                    }`}
                    whileHover={reduce ? undefined : { y: -4 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`grid h-11 w-11 place-items-center rounded-xl ${
                          featured ? "bg-white/10 text-[#d7efe8]" : "bg-white text-pine shadow-sm"
                        }`}
                      >
                        <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
                      </span>
                      <p
                        className={`font-mono text-[10px] tracking-[0.16em] uppercase ${
                          featured ? "text-paper/45" : "text-ink/40"
                        }`}
                      >
                        {item.place}
                      </p>
                    </div>
                    <h3
                      className={`mt-6 font-serif leading-tight font-medium ${
                        featured ? "text-4xl" : "text-2xl"
                      }`}
                    >
                      {item.title}
                    </h3>
                    <p className={`mt-3 flex-1 text-sm leading-6 ${featured ? "text-paper/70" : "text-ink/65"}`}>
                      {item.body}
                    </p>
                    {featured ? (
                      <div className="mt-6 flex h-16 items-end gap-1.5" aria-hidden="true">
                        {[40, 70, 100, 55, 45, 90, 30].map((height, bar) => (
                          <span
                            key={height}
                            className="flex-1 rounded-t-md bg-white/15"
                            style={{ height: `${height}%` }}
                          >
                            <span
                              className={`block w-full rounded-t-md ${bar === 2 || bar === 3 ? "bg-[#e7b5a4]" : "bg-[#7dbaab]"}`}
                              style={{ height: bar === 2 ? "100%" : bar === 3 ? "35%" : "62%" }}
                            />
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </motion.article>
                </Reveal>
              );
            })}
          </div>
          <div className="mt-8">
            <SecondaryLink href="/product">Open the product notes</SecondaryLink>
          </div>
        </div>
      </section>

      <section className="border-b border-line" aria-labelledby="record-title">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14 lg:py-24">
          <div className="relative overflow-hidden rounded-[1.75rem] bg-[#071c18] p-6 text-paper sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 right-0 h-48 w-48 rounded-full bg-[#1e6b5c]/40 blur-3xl"
            />
            <Eyebrow light>What is stored</Eyebrow>
            <h2 id="record-title" className="relative mt-3 font-serif text-4xl leading-tight font-medium sm:text-5xl">
              A small vocabulary, used consistently.
            </h2>
            <p className="relative mt-4 max-w-md text-sm leading-7 text-paper/70">
              Sessions last between one minute and a day. Completed time cannot exceed the time you
              planned. Archiving a plan keeps it. There is no silent delete on study history.
            </p>
            <dl className="relative mt-8">
              {sessionStatuses.map((status) => (
                <div key={status.name} className="grid grid-cols-[7.5rem_1fr] gap-3 border-t border-white/10 py-3">
                  <dt className="text-sm font-semibold text-[#f3d7cc]">{status.name}</dt>
                  <dd className="text-sm leading-6 text-paper/70">{status.meaning}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:pt-4">
            <Eyebrow>Blocks on the calendar</Eyebrow>
            <h3 className="mt-3 font-serif text-4xl leading-tight text-ink">
              Five kinds of time. Nothing is implied.
            </h3>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {blockKinds.map((block, index) => (
                <li key={block.name} className="grid gap-1 py-4 sm:grid-cols-[8.5rem_1fr] sm:items-baseline sm:gap-6">
                  <p className="font-serif text-2xl text-ink">
                    <span className="mr-3 font-mono text-xs tracking-[0.14em] text-moss">0{index + 1}</span>
                    {block.name}
                  </p>
                  <p className="text-sm leading-6 text-ink/65">{block.meaning}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white" aria-labelledby="stages-title">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <Eyebrow>Who it is for</Eyebrow>
            <h2 id="stages-title" className="mt-3 font-serif text-4xl leading-tight font-medium text-ink sm:text-5xl">
              Built around a stage of training.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {stages.map((stage, index) => {
              const Icon = stageIcons[index] ?? GraduationCap;
              return (
                <article
                  key={stage.index}
                  className="group flex h-full flex-col rounded-[1.4rem] border border-line bg-paper p-6 transition duration-300 hover:-translate-y-1 hover:border-pine hover:bg-pine hover:text-paper"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-pine shadow-sm">
                      <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <span className="font-serif text-4xl text-pine/20 transition group-hover:text-paper/25">
                      {stage.index}
                    </span>
                  </div>
                  <h3 className="mt-8 font-serif text-2xl leading-tight">{stage.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-ink/65 transition group-hover:text-paper/75">
                    {stage.body}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#123f38] text-paper" aria-labelledby="directory-title">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#e7b5a4]/15 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
          <Eyebrow light>Public record</Eyebrow>
          <h2 id="directory-title" className="mt-3 max-w-3xl font-serif text-4xl leading-tight font-medium sm:text-5xl">
            Public facts stay source-linked. Your files stay private.
          </h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {directory.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex flex-col rounded-[1.4rem] border border-white/10 bg-white p-6 text-ink transition hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(0,0,0,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-pine text-paper">
                      <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-4 w-4 text-ink/30 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-pine"
                    />
                  </div>
                  <p className="mt-8 font-mono text-[10px] tracking-[0.16em] text-moss uppercase">{item.kicker}</p>
                  <h3 className="mt-2 font-serif text-2xl leading-tight">{item.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-6 text-ink/65">{item.body}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-[#f7f1ec]" aria-labelledby="limits-title">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-[0.18em] text-clay uppercase">Boundary</p>
            <h2 id="limits-title" className="mt-3 font-serif text-4xl leading-tight font-medium text-ink">
              A planner with a short list of jobs it will not take.
            </h2>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {limits.map((item, index) => (
              <li key={item} className="rounded-2xl border border-clay/15 bg-white px-4 py-4 text-sm leading-6 text-ink/80">
                <span className="mb-2 block font-mono text-[10px] tracking-[0.14em] text-clay uppercase">
                  0{index + 1}
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-b border-line" aria-labelledby="faq-title">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.7fr_1.3fr] lg:py-24">
          <div>
            <Eyebrow>Before you start</Eyebrow>
            <h2 id="faq-title" className="mt-3 font-serif text-4xl leading-tight font-medium text-ink">
              Questions worth answering before you open an account.
            </h2>
            <Link href="/faq" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-pine">
              All questions
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <FaqList items={faqs.slice(0, 6)} />
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#071c18] text-paper" aria-labelledby="close-title">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="hero-orb absolute -top-20 right-[-4%] h-80 w-80 rounded-full bg-[#1e6b5c]/40 blur-3xl" />
        </div>
        <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-5 py-20 sm:px-8 sm:py-28">
          <Eyebrow light>Begin</Eyebrow>
          <h2 id="close-title" className="max-w-4xl font-serif text-5xl leading-[0.98] font-medium sm:text-7xl">
            Put the next honest session on the calendar.
          </h2>
          <p className="max-w-xl text-base leading-7 text-paper/70">
            Create an account, name the exam, and block the hours that are not yours. The first
            screen after that is a single piece of work.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <PrimaryLink href="/sign-up" light>
              Create your plan
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </PrimaryLink>
            <SecondaryLink href="/how-it-works" onDark>
              How it works
            </SecondaryLink>
          </div>
        </div>
      </section>
    </main>
  );
}
