import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import {
  LibraryItemNotFoundError,
  deleteLibraryItem,
} from "@/features/library/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function jsonResponse(body: object, status: number): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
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
