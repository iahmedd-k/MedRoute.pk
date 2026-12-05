import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { getOnboardingDashboard } from "@/features/onboarding/server/repository";
import { LibraryWorkspace } from "@/features/library/components/library-workspace";
import { listLibraryItems } from "@/features/library/server/repository";
import { StudyAiPanel } from "@/features/study-ai/components/study-ai-panel";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function LibraryPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading your library...</p>
        </main>
      }
    >
      <AuthenticatedLibrary />
    </Suspense>
  );
}

async function AuthenticatedLibrary() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    redirect("/sign-in");
  }

  const [onboarding, items] = await Promise.all([
    getOnboardingDashboard(supabase, user.id),
    listLibraryItems(supabase, user.id),
  ]);
  if (!onboarding.profile) {
    redirect("/onboarding");
  }

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">MedicalTrack · Library</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Notes &amp; Study Library
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Private to your account. Save personal notes, book editions, and resource links.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Planner
            </Link>
            <SignOutButton />
          </div>
        </header>
        <LibraryWorkspace
          planId={onboarding.activePlan?.id ?? null}
          initialItems={items}
        />
        <div className="mt-8 border-t border-slate-100 pt-8">
          <StudyAiPanel />
        </div>
      </section>
    </main>
  );
}
