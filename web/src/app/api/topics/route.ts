import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { createUserTopicInputSchema } from "@/features/curriculum/model";
import { createUserTopic } from "@/features/curriculum/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "This request origin is not allowed." }, { status: 403 });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "Submit topic details as JSON." }, { status: 415 });
  const supabase = await createSupabaseServerClient(); const user = await getAuthenticatedUser(supabase);
  if (!user) return NextResponse.json({ error: "Sign in before creating a private topic." }, { status: 401 });
  let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 }); }
  const input = createUserTopicInputSchema.safeParse(body);
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message ?? "Check the topic details." }, { status: 400 });
  const topic = await createUserTopic(supabase, user.id, input.data);
  return NextResponse.json({ topic }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
