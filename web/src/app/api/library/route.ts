import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { createLibraryItemInputSchema } from "@/features/library/model";
import { createLibraryItem } from "@/features/library/server/repository";
import { createUploadedLibraryItem } from "@/features/library/server/repository";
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

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before saving to your library." }, 401);
  }

  const contentType = request.headers.get("content-type") ?? "";
  let body: unknown;
  try {
    if (contentType.startsWith("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      body = {
        planId: form.get("planId"), itemType: form.get("itemType"), title: form.get("title"),
        subjectName: form.get("subjectName"), contentText: form.get("contentText"), resourceUrl: form.get("resourceUrl"),
      };
      const parsed = createLibraryItemInputSchema.safeParse(body);
      if (!parsed.success) return jsonResponse({ error: parsed.error.issues[0]?.message ?? "Check your library item details." }, 400);
      if (!(file instanceof File)) return jsonResponse({ error: "Choose a PDF or image to upload." }, 400);
      const item = await createUploadedLibraryItem(supabase, user.id, parsed.data, file);
      return jsonResponse({ item }, 201);
    }
    if (!contentType.startsWith("application/json")) return jsonResponse({ error: "Submit JSON or multipart form data." }, 415);
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = createLibraryItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Check your library item details." },
      400,
    );
  }

  const item = await createLibraryItem(supabase, user.id, parsed.data);
  return jsonResponse({ item }, 201);
}
