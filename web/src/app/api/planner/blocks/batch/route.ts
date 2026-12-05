import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import {
  expandRecurringBlocks,
  recurringBlocksInputSchema,
} from "@/features/planner/recurrence";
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
    return jsonResponse({ error: "Submit recurring block details as JSON." }, 415);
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

  const parsed = recurringBlocksInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Check your recurring block details." },
      400,
    );
  }

  const expanded = expandRecurringBlocks(parsed.data);

  try {
    const created = [];
    for (const item of expanded) {
      created.push(await createAvailabilityBlock(supabase, user.id, item));
    }
    return jsonResponse({ blocks: created }, 201);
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
