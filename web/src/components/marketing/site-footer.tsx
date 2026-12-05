import Link from "next/link";
import { PrimaryLink } from "@/components/marketing/links";
import { CONTACT_EMAIL, pathways } from "@/components/marketing/site";
import { Wordmark } from "@/components/marketing/wordmark";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/product", label: "The planner" },
      { href: "/how-it-works", label: "How a plan is built" },
      { href: "/pathways", label: "Exam pathways" },
      { href: "/faq", label: "Questions" },
    ],
  },
  {
    title: "Public record",
    links: [
      { href: "/explore", label: "Exam directory" },
      { href: "/papers", label: "Sample papers" },
      { href: "/updates", label: "Updates and merit" },
      { href: "/about", label: "About MedicalTrack" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/sign-up", label: "Create your plan" },
      { href: "/sign-in", label: "Sign in" },
      { href: "/contact", label: "Contact" },
      { href: `mailto:${CONTACT_EMAIL}`, label: CONTACT_EMAIL },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-ink text-paper">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.2fr_2fr]">
        <div>
          <Wordmark tone="paper" />
          <p className="mt-5 max-w-xs text-sm leading-6 text-paper/70">
            A shift-aware study planner for medical learners. Education and planning.
            Official decisions stay with the authority that issues them.
          </p>
          <div className="mt-6">
            <PrimaryLink href="/sign-up" light>
              Create your plan
            </PrimaryLink>
          </div>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-paper/45 uppercase">
                {column.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-sm text-paper/80 transition hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-5 sm:flex-row sm:items-baseline sm:gap-6 sm:px-8">
          <p className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-paper/40 uppercase">
            Pathways
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {pathways.map((pathway) => (
              <li key={pathway.code}>
                <Link
                  href={`/pathways#${pathway.code}`}
                  className="font-mono text-xs text-paper/70 hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
                >
                  {pathway.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-5 text-xs text-paper/50 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© 2026 MedicalTrack</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacy" className="hover:text-paper">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-paper">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-paper">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
