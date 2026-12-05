import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FlashcardWorkspace } from "@/features/flashcards/components/flashcard-workspace";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { practiceAttemptIdSchema } from "@/features/practice/model";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type FlashcardsPageProps = {
  searchParams: Promise<{ attemptId?: string | string[] }>;
};

export default function FlashcardsPage({ searchParams }: FlashcardsPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">Loading MCQ cards...</main>
      }
    >
      <AuthenticatedFlashcards searchParams={searchParams} />
    </Suspense>
  );
}

async function AuthenticatedFlashcards({ searchParams }: FlashcardsPageProps) {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect("/sign-in");

  const query = await searchParams;
  const parsedAttemptId = practiceAttemptIdSchema.safeParse(query.attemptId);
  const attemptId =
    query.attemptId === undefined
      ? null
      : parsedAttemptId.success
        ? parsedAttemptId.data
        : "invalid";

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-5xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link href="/practice" className="text-sm font-medium text-teal-800 hover:underline">
          ← Practice setup
        </Link>
        <p className="mt-5 text-sm font-semibold text-teal-800">MedicalTrack · MCQ cards</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">One question at a time</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Answer and navigate through your selected practice attempt. Your answers are saved as you go.
        </p>
        <FlashcardWorkspace
          key={attemptId ?? "active-attempt"}
          attemptId={attemptId}
        />
      </section>
    </main>
  );
}
