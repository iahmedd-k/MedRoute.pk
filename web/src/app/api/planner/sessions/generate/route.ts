import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import {
  generatePlanInputSchema,
  generateStudySessionPlan,
} from "@/features/planner/generator";
import {
  PlannerPlanArchivedError,
  PlannerPlanNotFoundError,
  createStudySessionsBatch,
  listAvailabilityBlocks,
  listStudySessions,
} from "@/features/planner/server/repository";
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
    return jsonResponse({ error: "Submit generation details as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before generating a study plan." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = generatePlanInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Check your topic list." },
      400,
    );
  }

  try {
    const [blocks, existingSessions] = await Promise.all([
      listAvailabilityBlocks(supabase, user.id, parsed.data.planId),
      listStudySessions(supabase, user.id, parsed.data.planId),
    ]);

    const preview = generateStudySessionPlan(
      blocks,
      existingSessions,
      parsed.data,
      Date.now(),
    );

    if (parsed.data.previewOnly) {
      return jsonResponse({ preview, sessions: [] }, 200);
    }

    const sessions = await createStudySessionsBatch(
      supabase,
      user.id,
      parsed.data.planId,
      preview.plannedSessions,
    );
    return jsonResponse({ preview, sessions }, 201);
  } catch (error) {
    if (error instanceof PlannerPlanNotFoundError) {
      return jsonResponse({ error: error.message }, 404);
    }
    if (error instanceof PlannerPlanArchivedError) {
      return jsonResponse({ error: error.message }, 409);
    }
    throw error;
  }
}
