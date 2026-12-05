import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { updateStudySessionInputSchema } from "@/features/planner/model";
import {
  PlannerDurationRangeError,
  PlannerPlanArchivedError,
  PlannerPlanNotFoundError,
  PlannerSessionNotFoundError,
  updateStudySessionStatus,
} from "@/features/planner/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function jsonResponse(body: object, status: number): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return jsonResponse({ error: "Submit session status details as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before updating study sessions." }, 401);
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = updateStudySessionInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Check your session update details." },
      400,
    );
  }

  try {
    const session = await updateStudySessionStatus(supabase, user.id, id, parsed.data);
    return jsonResponse({ session }, 200);
  } catch (error) {
    if (error instanceof PlannerSessionNotFoundError || error instanceof PlannerPlanNotFoundError) {
      return jsonResponse({ error: error.message }, 404);
    }
    if (error instanceof PlannerPlanArchivedError) {
      return jsonResponse({ error: error.message }, 409);
    }
    if (error instanceof PlannerDurationRangeError) {
      return jsonResponse({ error: error.message }, 400);
    }
    throw error;
  }
}
