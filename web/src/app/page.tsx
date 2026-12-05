import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-16">
      <section className="w-full max-w-4xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-14">
        <p className="text-sm font-semibold tracking-wide text-teal-800">MEDICALTRACK</p>
        <h1 className="mt-6 max-w-2xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
          A study plan that fits real life.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
          Build a practical route through medical study around classes, duties, and the time you actually have.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link
            className="rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white transition hover:bg-teal-900"
            href="/sign-up"
          >
            Create account
          </Link>
          <Link
            className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-800 transition hover:bg-slate-50"
            href="/sign-in"
          >
            Sign in
          </Link>
          <Link
            className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-800 transition hover:bg-slate-50"
            href="/explore"
          >
            Explore exams
          </Link>
        </div>
        <p className="mt-8 text-xs leading-5 text-slate-500">
          Your account and private study plan are managed with Supabase.
        </p>
      </section>
    </main>
  );
}
