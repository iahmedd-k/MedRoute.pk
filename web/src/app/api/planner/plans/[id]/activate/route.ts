import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { activateStudyPlan, PlannerPlanArchivedError, PlannerPlanNotFoundError } from "@/features/planner/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "This request origin is not allowed." }, { status: 403 });
  const supabase = await createSupabaseServerClient(); const user = await getAuthenticatedUser(supabase);
  if (!user) return NextResponse.json({ error: "Sign in before switching plans." }, { status: 401 });
  try { const plan = await activateStudyPlan(supabase, user.id, (await params).id); return NextResponse.json({ plan }, { headers: { "Cache-Control": "private, no-store" } }); }
  catch (error) { const status = error instanceof PlannerPlanNotFoundError ? 404 : 409; const message = error instanceof PlannerPlanNotFoundError || error instanceof PlannerPlanArchivedError ? error.message : "Could not switch plans."; return NextResponse.json({ error: message }, { status }); }
}
