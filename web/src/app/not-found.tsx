import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-start justify-center bg-paper px-6 text-ink">
      <p className="font-mono text-[11px] tracking-[0.18em] text-moss uppercase">404</p>
      <h1 className="mt-3 font-serif text-4xl font-medium text-ink">This page is not on the route.</h1>
      <p className="mt-3 text-sm leading-6 text-ink/65">
        The address does not match a public page or a signed-in screen.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-md bg-pine px-4 text-sm font-semibold text-paper hover:bg-[#0c302b]"
      >
        Back to MedicalTrack
      </Link>
    </main>
  );
}
