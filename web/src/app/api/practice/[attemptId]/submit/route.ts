import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { practiceAttemptIdSchema } from "@/features/practice/model";
import {
  practiceErrorStatus,
  submitAttempt,
} from "@/features/practice/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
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

  try {
    const attempt = await submitAttempt(supabase, user.id, parsedAttemptId.data);
    return NextResponse.json({ attempt });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not submit practice attempt." },
      { status: practiceErrorStatus(error) },
    );
  }
}
