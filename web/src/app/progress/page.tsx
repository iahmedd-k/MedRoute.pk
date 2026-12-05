import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { ProgressOverview } from "@/features/progress/components/progress-overview";
import { getActivePlanProgress } from "@/features/progress/server/repository";
import { RevisionPanel } from "@/features/revision/components/revision-panel";
import { listRevisionItems } from "@/features/revision/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function ProgressPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading your progress...</p>
        </main>
      }
    >
      <AuthenticatedProgress />
    </Suspense>
  );
}

async function AuthenticatedProgress() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    redirect("/sign-in");
  }

  const data = await getActivePlanProgress(supabase, user.id);
  if (!data.hasProfile) {
    redirect("/onboarding");
  }
  if (!data.plan || !data.progress) {
    throw new Error("Onboarding is complete, but this account has no active study plan.");
  }

  const revisionItems = await listRevisionItems(supabase, user.id, data.plan.id);

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">MedicalTrack · Progress</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Study Progress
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
        <ProgressOverview
          planTitle={data.plan.title}
          targetDate={data.plan.targetDate}
          progress={data.progress}
        />
        <RevisionPanel
          planId={data.plan.id}
          sessions={data.sessions}
          initialItems={revisionItems}
        />
      </section>
    </main>
  );
}
