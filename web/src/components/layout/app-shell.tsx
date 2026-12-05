"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Compass,
  FileText,
  Layers,
  LayoutDashboard,
  Newspaper,
  Settings,
  ShieldCheck,
  Timer,
  TrendingUp,
} from "lucide-react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";

const APP_NAV = [
  { href: "/dashboard", label: "Planner", icon: LayoutDashboard },
  { href: "/today", label: "Today Focus", icon: Timer },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/alerts", label: "Alerts", icon: Bell },
  { href: "/library", label: "Library & AI", icon: BookOpen },
  { href: "/flashcards", label: "MCQ Cards", icon: Layers },
  { href: "/practice", label: "Practice", icon: CheckSquare },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const REF_NAV = [
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/papers", label: "Papers", icon: FileText },
  { href: "/updates", label: "Updates & Merit", icon: Newspaper },
  { href: "/admin", label: "Admin", icon: ShieldCheck },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf9] md:flex-row">
      {/* Desktop sidebar + mobile top header */}
      <aside className="border-b border-slate-200 bg-white md:w-64 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center justify-between px-4 py-3 md:border-b md:border-slate-100 md:px-5 md:py-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 rounded-lg text-base font-semibold tracking-tight text-teal-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
          >
            <span
              aria-hidden="true"
              className="grid h-8 w-8 place-items-center rounded-xl bg-teal-800 text-xs font-bold tracking-normal text-white"
            >
              MT
            </span>
            <span>MedicalTrack</span>
          </Link>
          <div className="md:hidden">
            <SignOutButton />
          </div>
        </div>

        <nav
          aria-label="Study navigation"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:p-3"
        >
          {APP_NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-900"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700`}
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 md:mx-3 md:mt-1 md:border-t-0">
          <p className="hidden px-3 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 md:block">
            Resources
          </p>
          <nav
            aria-label="Resources and administration"
            className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:p-0"
          >
          {REF_NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-900"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700`}
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
          </nav>
        </div>

        <div className="hidden border-t border-slate-100 p-4 md:block">
          <SignOutButton />
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">{children}</div>
    </div>
  );
}
