import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { getOnboardingDashboard } from "@/features/onboarding/server/repository";
import { studyStageOptions } from "@/features/onboarding/model";
import { PlannerWorkspace } from "@/features/planner/components/planner-workspace";
import {
  listAvailabilityBlocks,
  listStudySessions,
} from "@/features/planner/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading your workspace...</p>
        </main>
      }
    >
      <AuthenticatedDashboard />
    </Suspense>
  );
}

async function AuthenticatedDashboard() {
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

  const stageLabel =
    studyStageOptions.find((option) => option.value === onboarding.profile?.studyStage)?.label ??
    "Not sure yet";

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-teal-800">MedicalTrack</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
              Welcome, {typeof user.user_metadata.name === "string" ? user.user_metadata.name : "there"}
            </h1>
            <p className="mt-2 text-slate-600">Signed in as {user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/today"
              className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-medium text-white hover:bg-teal-900"
            >
              Today Focus
            </Link>
            <Link
              href="/calendar"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Calendar
            </Link>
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
              href="/library"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Library
            </Link>
            <Link
              href="/explore"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Explore
            </Link>
            <Link
              href="/papers"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Papers
            </Link>
            <Link
              href="/updates"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Updates &amp; Merit
            </Link>
            <Link
              href="/settings"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Settings
            </Link>
            <SignOutButton />
          </div>
        </header>
        <article className="mt-10 rounded-2xl border border-slate-200 p-6">
          <p className="text-sm font-medium text-slate-500">Your active study plan</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{onboarding.activePlan.title}</h2>
          <p className="mt-3 text-sm text-slate-600">Study stage: {stageLabel}</p>
          <p className="mt-1 text-sm text-slate-600">
            {onboarding.activePlan.targetDate
              ? `Personal target date: ${onboarding.activePlan.targetDate}`
              : "No target date set"}
          </p>
        </article>
        <PlannerWorkspace
          planId={onboarding.activePlan.id}
          targetDate={onboarding.activePlan.targetDate}
          initialBlocks={blocks}
          initialSessions={sessions}
        />
      </section>
    </main>
  );
}
