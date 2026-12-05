"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PrimaryLink } from "@/components/marketing/links";
import { primaryNav } from "@/components/marketing/site";
import { Wordmark } from "@/components/marketing/wordmark";

export function PublicHeader() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [menu, setMenu] = useState({ pathname, open: false });
  const open = menu.pathname === pathname && menu.open;
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu({ pathname, open: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pathname]);

  return (
    <header
      className={
        onHome
          ? "sticky top-0 z-40 border-b border-white/10 bg-[#071c18]/88 text-paper backdrop-blur-md"
          : "sticky top-0 z-40 border-b border-line bg-paper/92 backdrop-blur-md"
      }
    >
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink focus:outline-2 focus:outline-pine"
      >
        Skip to content
      </a>
      <div className={onHome ? "h-0.5 bg-gradient-to-r from-[#e7b5a4] via-[#1e6b5c] to-transparent" : "h-0.5 bg-pine"} />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <Wordmark tone={onHome ? "paper" : "ink"} />
        <nav aria-label="Primary" className="hidden items-center gap-5 xl:flex">
          {primaryNav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  onHome
                    ? `focus-visible:outline-paper ${active ? "text-paper" : "text-paper/65 hover:text-paper"}`
                    : `focus-visible:outline-pine ${active ? "text-ink" : "text-ink/60 hover:text-ink"}`
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-4 xl:flex">
          <Link
            href="/sign-in"
            className={`text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-4 ${
              onHome
                ? "text-paper/75 hover:text-paper focus-visible:outline-paper"
                : "text-ink/75 hover:text-ink focus-visible:outline-pine"
            }`}
          >
            Sign in
          </Link>
          <PrimaryLink href="/sign-up" light={onHome}>
            Start a plan
          </PrimaryLink>
        </div>
        <button
          type="button"
          className={`grid h-10 w-10 place-items-center rounded-md border xl:hidden ${
            onHome ? "border-white/15 bg-white/5 text-paper" : "border-line bg-white text-ink"
          }`}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setMenu({ pathname, open: !open })}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id="mobile-nav"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`overflow-hidden border-t xl:hidden ${onHome ? "border-white/10 bg-[#071c18]" : "border-line"}`}
          >
            <nav aria-label="Mobile" className="flex flex-col px-5 py-3 sm:px-8">
              {primaryNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenu({ pathname, open: false })}
                  className={`border-b py-3 text-sm font-medium last:border-0 ${
                    onHome ? "border-white/10 text-paper" : "border-line text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div className="flex flex-col gap-2 py-4 sm:flex-row">
                <Link
                  href="/sign-in"
                  onClick={() => setMenu({ pathname, open: false })}
                  className={`inline-flex min-h-11 items-center justify-center rounded-md border px-4 text-sm font-semibold ${
                    onHome ? "border-white/20 text-paper" : "border-ink/15"
                  }`}
                >
                  Sign in
                </Link>
                <PrimaryLink href="/sign-up" light={onHome}>
                  Start a plan
                </PrimaryLink>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
