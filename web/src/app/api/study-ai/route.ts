import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { studyAiRequestSchema } from "@/features/study-ai/model";
import {
  StudyAiNotConfiguredError,
  runSelectedContextStudyAi,
} from "@/features/study-ai/server/provider";
import { checkStudyAiRateLimit } from "@/features/study-ai/server/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function jsonResponse(body: object, status: number): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return jsonResponse({ error: "Submit Study AI request as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before using Study AI." }, 401);
  }

  const rate = checkStudyAiRateLimit(user.id);
  if (!rate.allowed) {
    const res = jsonResponse(
      { error: "Study AI rate limit reached. Please wait a few minutes before trying again." },
      429,
    );
    res.headers.set("Retry-After", String(rate.retryAfterSeconds));
    return res;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = studyAiRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Check your Study AI excerpt." },
      400,
    );
  }

  try {
    const result = await runSelectedContextStudyAi(parsed.data);
    return jsonResponse(result, 200);
  } catch (error) {
    if (error instanceof StudyAiNotConfiguredError) {
      return jsonResponse({ error: error.message }, 503);
    }
    return jsonResponse({ error: "Study AI request failed. Please try again." }, 502);
  }
}
