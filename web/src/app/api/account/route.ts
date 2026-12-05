import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { deleteAccountInputSchema } from "@/features/account/model";
import {
  deleteUserAccount,
  updateUserProfile,
} from "@/features/account/server/repository";
import { updateProfileInputSchema } from "@/features/onboarding/model";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function jsonResponse(body: object, status: number): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function DELETE(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return jsonResponse({ error: "Submit deletion confirmation as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before deleting your account." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = deleteAccountInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? 'Type "DELETE" to confirm.' },
      400,
    );
  }

  const adminClient = createSupabaseAdminClient();
  await deleteUserAccount(adminClient, user.id);
  await supabase.auth.signOut();

  return jsonResponse({ deleted: true }, 200);
}

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return jsonResponse({ error: "Submit profile updates as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before updating your profile." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = updateProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Check your profile details." },
      400,
    );
  }

  const profile = await updateUserProfile(supabase, user.id, parsed.data);
  return jsonResponse({ profile }, 200);
}
