import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import {
  getLatestAttemptId,
  practiceErrorStatus,
  PracticeRepositoryError,
  startAttempt,
} from "@/features/practice/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    return NextResponse.json({ attemptId: await getLatestAttemptId(supabase, user.id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not restore practice attempt." },
      { status: practiceErrorStatus(error) },
    );
  }
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Origin not allowed" }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    const attempt = await startAttempt(supabase, user.id, await request.json());
    return NextResponse.json({ attempt }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof PracticeRepositoryError || error instanceof Error
            ? error.message
            : "Could not start practice attempt.",
      },
      { status: practiceErrorStatus(error) },
    );
  }
}
