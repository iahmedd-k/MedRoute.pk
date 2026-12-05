import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import {
  LibraryItemNotFoundError,
  getOwnedLibraryFile,
} from "@/features/library/server/repository";
import { ocrRequestSchema } from "@/features/study-ai/model";
import {
  StudyAiNotConfiguredError,
  runLibraryFileOcr,
} from "@/features/study-ai/server/provider";
import { checkStudyAiRateLimit } from "@/features/study-ai/server/rate-limit";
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
    return jsonResponse({ error: "Submit OCR request as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before running OCR." }, 401);
  }

  const rate = checkStudyAiRateLimit(user.id);
  if (!rate.allowed) {
    const res = jsonResponse(
      { error: "OCR rate limit reached. Please wait a few minutes before trying again." },
      429,
    );
    res.headers.set("Retry-After", String(rate.retryAfterSeconds));
    return res;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = ocrRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Select a valid uploaded file." },
      400,
    );
  }

  try {
    const file = await getOwnedLibraryFile(supabase, user.id, parsed.data.itemId);
    const result = await runLibraryFileOcr({
      itemId: file.id,
      title: file.title,
      mimeType: file.mimeType,
      bytes: file.bytes,
    });
    return jsonResponse(result, 200);
  } catch (error) {
    if (error instanceof LibraryItemNotFoundError) {
      return jsonResponse({ error: error.message }, 404);
    }
    if (error instanceof StudyAiNotConfiguredError) {
      return jsonResponse({ error: error.message }, 503);
    }
    return jsonResponse(
      {
        error:
          error instanceof Error ? error.message : "OCR extraction failed. Please try again.",
      },
      502,
    );
  }
}
