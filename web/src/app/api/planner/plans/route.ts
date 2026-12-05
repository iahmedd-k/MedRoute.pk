import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { createStudyPlanInputSchema } from "@/features/planner/model";
import { createSavedStudyPlan } from "@/features/planner/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "This request origin is not allowed." }, { status: 403 });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "Submit plan details as JSON." }, { status: 415 });
  const supabase = await createSupabaseServerClient(); const user = await getAuthenticatedUser(supabase);
  if (!user) return NextResponse.json({ error: "Sign in before saving a plan." }, { status: 401 });
  let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 }); }
  const parsed = createStudyPlanInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the plan details." }, { status: 400 });
  const plan = await createSavedStudyPlan(supabase, user.id, parsed.data);
  return NextResponse.json({ plan }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
