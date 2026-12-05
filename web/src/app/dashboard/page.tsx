import { connection } from "next/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getLocalAuth } from "@/features/auth/server/auth";
import { getOnboardingDashboard } from "@/features/onboarding/server/repository";
import { studyStageOptions } from "@/features/onboarding/model";
import { openLocalPlannerDatabase } from "@/features/planner/server/local-database";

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
  const auth = await getLocalAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/sign-in");
  }

  const database = openLocalPlannerDatabase();
  let onboarding: ReturnType<typeof getOnboardingDashboard>;
  try {
    onboarding = getOnboardingDashboard(database, session.user.id);
  } finally {
    database.close();
  }
  if (!onboarding.profile) {
    redirect("/onboarding");
  }
  if (!onboarding.activePlan) {
    throw new Error("Onboarding is complete, but this account has no active study plan.");
  }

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
              Welcome, {session.user.name}
            </h1>
            <p className="mt-2 text-slate-600">Signed in as {session.user.email}</p>
          </div>
          <SignOutButton />
        </header>
        <article className="mt-10 rounded-2xl border border-slate-200 p-6">
          <p className="text-sm font-medium text-slate-500">Your first study plan</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{onboarding.activePlan.title}</h2>
          <p className="mt-3 text-sm text-slate-600">Study stage: {stageLabel}</p>
          <p className="mt-1 text-sm text-slate-600">
            {onboarding.activePlan.targetDate
              ? `Personal target date: ${onboarding.activePlan.targetDate}`
              : "No target date set"}
          </p>
        </article>
        <p className="mt-6 rounded-xl bg-teal-50 p-4 text-sm leading-6 text-teal-950">
          Your plan is saved to this local development database. Availability and study-session planning are
          separate upcoming features.
        </p>
        <p className="mt-6 text-xs leading-5 text-slate-500">
          This local SQLite account is for development only. It does not provide production or multi-user privacy.
        </p>
      </section>
    </main>
  );
}
