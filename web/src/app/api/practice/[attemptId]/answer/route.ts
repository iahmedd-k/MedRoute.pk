import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { practiceAttemptIdSchema, saveAnswerInputSchema } from "@/features/practice/model";
import {
  practiceErrorStatus,
  saveAttemptAnswer,
} from "@/features/practice/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { attemptId: rawAttemptId } = await params;
  const parsedAttemptId = practiceAttemptIdSchema.safeParse(rawAttemptId);
  if (!parsedAttemptId.success) {
    return NextResponse.json({ error: "Invalid practice attempt." }, { status: 400 });
  }

  const questionId = new URL(request.url).searchParams.get("questionId");
  const parsedQuestionId = practiceAttemptIdSchema.safeParse(questionId);
  if (!parsedQuestionId.success) {
    return NextResponse.json({ error: "A valid question is required." }, { status: 400 });
  }

  try {
    const body = saveAnswerInputSchema.parse(await request.json());
    const feedback = await saveAttemptAnswer(
      supabase,
      user.id,
      parsedAttemptId.data,
      parsedQuestionId.data,
      body.selectedOptionIndex,
    );
    return NextResponse.json({ ok: true, feedback });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save practice answer." },
      { status: practiceErrorStatus(error) },
    );
  }
}
