import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import {
  getAttempt,
  practiceErrorStatus,
} from "@/features/practice/server/repository";
import { practiceAttemptIdSchema } from "@/features/practice/model";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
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
    const attempt = await getAttempt(supabase, user.id, parsedAttemptId.data);
    return NextResponse.json({ attempt });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load practice attempt." },
      { status: practiceErrorStatus(error) },
    );
  }
}
