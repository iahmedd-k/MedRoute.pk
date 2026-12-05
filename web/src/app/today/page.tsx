import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { getOnboardingDashboard } from "@/features/onboarding/server/repository";
import { TodayFocusPanel } from "@/features/planner/components/today-focus-panel";
import {
  listAvailabilityBlocks,
  listStudySessions,
} from "@/features/planner/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function TodayPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading Today view...</p>
        </main>
      }
    >
      <AuthenticatedToday />
    </Suspense>
  );
}

async function AuthenticatedToday() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    redirect("/sign-in");
  }

  const onboarding = await getOnboardingDashboard(supabase, user.id);
  if (!onboarding.profile) {
    redirect("/onboarding");
  }
  if (!onboarding.activePlan) {
    throw new Error("Onboarding is complete, but this account has no active study plan.");
  }

  const [blocks, sessions] = await Promise.all([
    listAvailabilityBlocks(supabase, user.id, onboarding.activePlan.id),
    listStudySessions(supabase, user.id, onboarding.activePlan.id),
  ]);

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">MedicalTrack · Today</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Focus Mode
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/progress"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Progress
            </Link>
            <Link
              href="/alerts"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Alerts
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
        <TodayFocusPanel
          planTitle={onboarding.activePlan.title}
          initialBlocks={blocks}
          initialSessions={sessions}
        />
      </section>
    </main>
  );
}
