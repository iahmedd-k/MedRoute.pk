import { BookOpen, CalendarCheck2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/marketing/wordmark";

interface AuthShellProps {
  mode: "sign-in" | "sign-up";
  title: string;
  subtitle: string;
  footerNote: string;
  children: React.ReactNode;
}

export function AuthShell({
  mode,
  title,
  subtitle,
  footerNote,
  children,
}: AuthShellProps) {
  const isSignUp = mode === "sign-up";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:py-16">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-xl border border-line bg-white shadow-[0_24px_60px_-36px_rgba(20,34,28,0.45)] lg:grid-cols-[1.05fr_1fr]">
        <aside className="flex flex-col justify-between bg-ink p-7 text-paper sm:p-10">
          <div>
            <Wordmark tone="paper" />
            <h2 className="mt-8 font-serif text-3xl leading-tight font-medium text-paper">
              Study plans that leave room for the shift.
            </h2>
            <p className="mt-3 text-sm leading-6 text-paper/70">
              Built around classes, ward duties, and post-call rest. One active plan, unfinished
              work kept in the open.
            </p>
            <ul className="mt-8 space-y-4 text-sm leading-6 text-paper/85">
              <li className="flex items-start gap-3">
                <CalendarCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-paper/70" />
                <span>Protect post-call recovery and place missed minutes without dropping them.</span>
              </li>
              <li className="flex items-start gap-3">
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-paper/70" />
                <span>Keep notes and private files, then practice reviewed MCQs one card at a time.</span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-paper/70" />
                <span>Private rows stay on the account, with export and deletion in Settings.</span>
              </li>
            </ul>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-5 text-xs text-paper/60">
            <Link href="/explore" className="hover:text-paper">
              Exam directory
            </Link>
            <Link href="/papers" className="hover:text-paper">
              Sample papers
            </Link>
            <Link href="/updates" className="hover:text-paper">
              Updates and merit
            </Link>
          </div>
        </aside>

        <section className="flex flex-col justify-between p-7 sm:p-10">
          <div>
            <div className="inline-flex rounded-lg bg-paper p-1 text-xs font-semibold">
              <Link
                href="/sign-in"
                className={`rounded-md px-3.5 py-1.5 transition ${
                  !isSignUp ? "bg-white text-ink shadow-sm" : "text-ink/55 hover:text-ink"
                }`}
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className={`rounded-md px-3.5 py-1.5 transition ${
                  isSignUp ? "bg-white text-ink shadow-sm" : "text-ink/55 hover:text-ink"
                }`}
              >
                Create account
              </Link>
            </div>
            <h1 className="mt-6 font-serif text-3xl leading-tight font-medium text-ink">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-ink/65">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          <p className="mt-7 border-t border-line pt-4 text-xs leading-5 text-ink/50">{footerNote}</p>
        </section>
      </div>
    </main>
  );
}
