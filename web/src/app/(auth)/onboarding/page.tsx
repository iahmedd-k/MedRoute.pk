import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";
import { getUserProfile } from "@/features/onboarding/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center px-5 py-12">
          <p className="text-sm text-ink/60">Loading onboarding…</p>
        </main>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}

async function OnboardingContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    redirect("/sign-in");
  }

  if (await getUserProfile(supabase, user.id)) {
    redirect("/dashboard");
  }

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-12">
      <section className="w-full max-w-xl rounded-xl border border-line bg-white p-7 shadow-[0_24px_60px_-36px_rgba(20,34,28,0.45)] sm:p-9">
        <p className="font-mono text-[11px] font-medium tracking-[0.18em] text-moss uppercase">
          First plan
        </p>
        <h1 className="mt-4 font-serif text-4xl leading-tight font-medium text-ink">
          Start with a plan that feels manageable.
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink/65">
          Tell us where you are in your studies and name your first plan. You can skip the target date or choose
          “Not sure yet”.
        </p>
        <div className="mt-8">
          <OnboardingForm />
        </div>
        <p className="mt-6 border-t border-line pt-5 text-xs leading-5 text-ink/50">
          Your stage is self-reported. The target date is for personal planning only and is not an official exam
          deadline.
        </p>
      </section>
    </main>
  );
}
