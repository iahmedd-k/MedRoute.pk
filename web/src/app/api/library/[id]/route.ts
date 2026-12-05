import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { updateLibraryContentInputSchema } from "@/features/library/model";
import {
  LibraryItemNotFoundError,
  createLibraryFileUrl,
  deleteLibraryItem,
  updateLibraryItemContent,
} from "@/features/library/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function jsonResponse(body: object, status: number): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) return jsonResponse({ error: "Sign in before opening library files." }, 401);
  try {
    const { id } = await context.params;
    const url = await createLibraryFileUrl(supabase, user.id, id);
    return NextResponse.redirect(url, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    if (error instanceof LibraryItemNotFoundError) return jsonResponse({ error: error.message }, 404);
    throw error;
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before deleting library items." }, 401);
  }

  const { id } = await context.params;
  try {
    await deleteLibraryItem(supabase, user.id, id);
    return jsonResponse({ deleted: true }, 200);
  } catch (error) {
    if (error instanceof LibraryItemNotFoundError) {
      return jsonResponse({ error: error.message }, 404);
    }
    throw error;
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return jsonResponse({ error: "Submit library updates as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before updating library items." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = updateLibraryContentInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Check your updated text." },
      400,
    );
  }

  const { id } = await context.params;
  try {
    const item = await updateLibraryItemContent(supabase, user.id, id, parsed.data);
    return jsonResponse({ item }, 200);
  } catch (error) {
    if (error instanceof LibraryItemNotFoundError) {
      return jsonResponse({ error: error.message }, 404);
    }
    throw error;
  }
}
