import { connection } from "next/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getLocalAuth } from "@/features/auth/server/auth";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";
import { getUserProfile } from "@/features/onboarding/server/repository";
import { openLocalPlannerDatabase } from "@/features/planner/server/local-database";

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading onboarding...</p>
        </main>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}

async function OnboardingContent() {
  await connection();
  const auth = await getLocalAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/sign-in");
  }

  const database = openLocalPlannerDatabase();
  try {
    if (getUserProfile(database, session.user.id)) {
      redirect("/dashboard");
    }
  } finally {
    database.close();
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-sm font-semibold text-teal-800">MEDICALTRACK · FIRST SETUP</p>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">
          Start with a plan that feels manageable.
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Tell us where you are in your studies and name your first plan. You can skip the target date or choose
          “Not sure yet”.
        </p>
        <div className="mt-8">
          <OnboardingForm />
        </div>
        <p className="mt-6 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-500">
          Your stage is self-reported. The target date is for personal planning only and is not an official exam
          deadline.
        </p>
      </section>
    </main>
  );
}
