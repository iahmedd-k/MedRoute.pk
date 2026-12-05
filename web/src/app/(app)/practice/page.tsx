import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { PracticeWorkspace } from "@/features/practice/components/practice-workspace";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function PracticePage() {
  return (
    <Suspense
      fallback={<main className="flex flex-1 items-center justify-center">Loading practice...</main>}
    >
      <AuthenticatedPractice />
    </Suspense>
  );
}

async function AuthenticatedPractice() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect("/sign-in");

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link href="/dashboard" className="text-sm font-medium text-teal-800 hover:underline">
          ← Planner
        </Link>
        <p className="mt-5 text-sm font-semibold text-teal-800">MedicalTrack · Practice</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">MCQ practice</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Select a mode and question count. Timed attempts keep answers hidden until submission.
        </p>
        <PracticeWorkspace />
      </section>
    </main>
  );
}
