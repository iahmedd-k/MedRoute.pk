import Link from "next/link";

export function RouteMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M6 17.5V9.2c0-1.3 1-2.2 2.2-2.2H12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M12 7h3.6c1.3 0 2.4 1.1 2.4 2.4v8.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="7" r="1.35" fill="currentColor" />
      <circle cx="6" cy="17.5" r="1.25" fill="currentColor" />
      <circle cx="18" cy="17.5" r="1.25" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ tone = "ink" }: { tone?: "ink" | "paper" }) {
  const onPaper = tone === "paper";
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 ${
        onPaper ? "focus-visible:outline-paper" : "focus-visible:outline-pine"
      }`}
    >
      <span
        className={`grid h-9 w-9 place-items-center rounded-md ${
          onPaper ? "bg-paper text-pine" : "bg-pine text-paper"
        }`}
      >
        <RouteMark />
      </span>
      <span className="leading-none">
        <span
          className={`block text-[15px] font-semibold tracking-tight ${
            onPaper ? "text-paper" : "text-ink"
          }`}
        >
          MedicalTrack
        </span>
        <span
          className={`mt-1 block font-mono text-[10px] font-medium tracking-[0.16em] uppercase ${
            onPaper ? "text-paper/55" : "text-ink/45"
          }`}
        >
          medicaltrack.me
        </span>
      </span>
    </Link>
  );
}
