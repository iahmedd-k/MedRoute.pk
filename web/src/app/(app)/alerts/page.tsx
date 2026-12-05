import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { AlertsPanel } from "@/features/alerts/components/alerts-panel";
import { getAlertsAndStreak } from "@/features/alerts/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function AlertsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading alerts...</p>
        </main>
      }
    >
      <AuthenticatedAlerts />
    </Suspense>
  );
}

async function AuthenticatedAlerts() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    redirect("/sign-in");
  }

  const data = await getAlertsAndStreak(supabase, user.id);
  if (!data.hasProfile) {
    redirect("/onboarding");
  }
  if (!data.plan || !data.streak) {
    throw new Error("Onboarding is complete, but this account has no active study plan.");
  }

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">MedicalTrack · Alerts</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Streaks &amp; Alerts
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/today"
              className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-medium text-white hover:bg-teal-900"
            >
              Today Focus
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Planner
            </Link>
            <SignOutButton />
          </div>
        </header>
        <AlertsPanel
          planTitle={data.plan.title}
          streak={data.streak}
          alerts={data.alerts}
        />
      </section>
    </main>
  );
}
