import Link from "next/link";

const primaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-pine px-4 text-sm font-semibold text-paper transition hover:bg-[#0c302b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine";

const secondaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-ink/15 bg-white px-4 text-sm font-semibold text-ink transition hover:border-ink/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine";

const lightClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-paper px-4 text-sm font-semibold text-ink transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

export function PrimaryLink({
  href,
  children,
  light = false,
}: {
  href: string;
  children: React.ReactNode;
  light?: boolean;
}) {
  return (
    <Link href={href} className={light ? lightClass : primaryClass}>
      {children}
    </Link>
  );
}

export function SecondaryLink({
  href,
  children,
  onDark = false,
}: {
  href: string;
  children: React.ReactNode;
  onDark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        onDark
          ? "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-paper/25 px-4 text-sm font-semibold text-paper transition hover:border-paper/50 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
          : secondaryClass
      }
    >
      {children}
    </Link>
  );
}
