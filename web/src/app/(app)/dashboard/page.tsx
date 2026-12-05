import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, CalendarDays, Clock3, TrendingUp } from "lucide-react";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { getOnboardingDashboard } from "@/features/onboarding/server/repository";
import { studyStageOptions } from "@/features/onboarding/model";
import { PlannerWorkspace } from "@/features/planner/components/planner-workspace";
import { PlanSwitcher } from "@/features/planner/components/plan-switcher";
import {
  listAvailabilityBlocks,
  listStudySessions,
} from "@/features/planner/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-[#f7faf9] px-5 py-12">
          <p role="status" className="text-sm text-slate-600">
            Loading your workspace...
          </p>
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
  const displayName =
    typeof user.user_metadata.name === "string" && user.user_metadata.name.trim()
      ? user.user_metadata.name.trim()
      : "there";

  return (
    <main className="flex-1 bg-[#f7faf9]">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">
              Your study space
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Welcome back, {displayName}
            </h1>
            <p className="mt-3 text-base leading-7 text-slate-600">
              Keep your plan realistic, focus on the next step, and adjust as your week changes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              <Clock3 aria-hidden="true" className="h-4 w-4" />
              Today&apos;s focus
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link
              href="/calendar"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-teal-300 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              <CalendarDays aria-hidden="true" className="h-4 w-4" />
              View calendar
            </Link>
          </div>
        </header>

        <section
          aria-labelledby="active-plan-heading"
          className="mt-8 overflow-hidden rounded-[1.75rem] border border-teal-900/10 bg-white shadow-sm"
        >
          <div className="grid lg:grid-cols-[1fr_auto]">
            <div className="p-6 sm:p-8">
              <p className="text-sm font-semibold text-teal-800">Active study plan</p>
              <h2
                id="active-plan-heading"
                className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
              >
                {onboarding.activePlan.title}
              </h2>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 px-4 py-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Study stage
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{stageLabel}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 px-4 py-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Personal target
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {onboarding.activePlan.targetDate ?? "No target date set"}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="flex items-center border-t border-slate-100 bg-teal-50/60 p-6 sm:p-8 lg:w-64 lg:border-l lg:border-t-0">
              <div>
                <TrendingUp aria-hidden="true" className="h-6 w-6 text-teal-800" />
                <p className="mt-3 text-sm font-semibold text-slate-950">Small steps add up.</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Your schedule can change as your week does.
                </p>
              </div>
            </div>
          </div>
        </section>

        <PlanSwitcher plans={onboarding.plans} />

        <section aria-labelledby="planner-heading" className="mt-10">
          <h2 id="planner-heading" className="text-2xl font-semibold tracking-tight text-slate-950">
            Your planner
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Organize available study time, shifts, and sessions in one place.
          </p>
          <PlannerWorkspace
            planId={onboarding.activePlan.id}
            targetDate={onboarding.activePlan.targetDate}
            initialBlocks={blocks}
            initialSessions={sessions}
          />
        </section>
      </div>
    </main>
  );
}
