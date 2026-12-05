import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { AdminValidationError } from "@/features/admin/model";
import {
  importDraftGovernanceBatch,
  isAdminEmail,
} from "@/features/admin/server/repository";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ZodError } from "zod";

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
    return jsonResponse({ error: "Submit import batch as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in as an authorized administrator." }, 401);
  }
  if (!isAdminEmail(user.email)) {
    return jsonResponse({ error: "Administrator access is required." }, 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  try {
    const adminClient = createSupabaseAdminClient();
    const summary = await importDraftGovernanceBatch(adminClient, body);
    return jsonResponse({ summary }, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonResponse(
        { error: error.issues[0]?.message ?? "Check your import batch fields." },
        400,
      );
    }
    if (error instanceof AdminValidationError) {
      return jsonResponse({ error: error.message }, 400);
    }
    throw error;
  }
}
