import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { dateOnlySchema } from "@/features/planner/model";
import {
  ActiveStudyPlanArchiveError,
  archiveStudyPlan,
  PlannerPlanArchivedError,
  PlannerPlanNotFoundError,
  updateStudyPlanTargetDate,
} from "@/features/planner/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updatePlanTargetSchema = z.object({
  targetDate: dateOnlySchema.nullable(),
});

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "This request origin is not allowed." }, { status: 403 });
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) return NextResponse.json({ error: "Sign in before archiving a plan." }, { status: 401 });
  try {
    const plan = await archiveStudyPlan(supabase, user.id, (await params).id);
    return NextResponse.json({ plan }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const status = error instanceof PlannerPlanNotFoundError ? 404 : 409;
    const message = error instanceof PlannerPlanNotFoundError || error instanceof ActiveStudyPlanArchiveError ? error.message : "Could not archive the plan.";
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "This request origin is not allowed." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return NextResponse.json({ error: "Sign in before updating a plan." }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }
  const parsed = updatePlanTargetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check target date format (YYYY-MM-DD)." },
      { status: 400 },
    );
  }
  try {
    const plan = await updateStudyPlanTargetDate(
      supabase,
      user.id,
      (await params).id,
      parsed.data.targetDate,
    );
    return NextResponse.json({ plan }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const status =
      error instanceof PlannerPlanNotFoundError
        ? 404
        : error instanceof PlannerPlanArchivedError
          ? 409
          : 400;
    const message = error instanceof Error ? error.message : "Could not update target date.";
    return NextResponse.json({ error: message }, { status });
  }
}
