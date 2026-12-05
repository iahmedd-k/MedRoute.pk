import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { createAvailabilityBlockInputSchema } from "@/features/planner/model";
import {
  PlannerPlanArchivedError,
  PlannerPlanNotFoundError,
  createAvailabilityBlock,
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
    return jsonResponse({ error: "Submit availability block details as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before adding availability blocks." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = createAvailabilityBlockInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Check your availability block details." },
      400,
    );
  }

  try {
    const block = await createAvailabilityBlock(supabase, user.id, parsed.data);
    return jsonResponse({ block }, 201);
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
