import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { completeOnboardingInputSchema } from "@/features/onboarding/model";
import {
  OnboardingAlreadyCompletedError,
  completeOnboarding,
  updateUserProfile,
} from "@/features/onboarding/server/repository";
import { ActiveStudyPlanExistsError } from "@/features/planner/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function jsonResponse(body: object, status: number): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return jsonResponse({ error: "This request origin is not allowed." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return jsonResponse({ error: "Submit profile details as JSON." }, 415);
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) return jsonResponse({ error: "Sign in before updating your profile." }, 401);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonResponse({ error: "The request body must be valid JSON." }, 400); }
  const parsed = completeOnboardingInputSchema.omit({ planTitle: true, targetDate: true }).safeParse(body);
  if (!parsed.success) return jsonResponse({ error: parsed.error.issues[0]?.message ?? "Check your profile details." }, 400);
  const profile = await updateUserProfile(supabase, user.id, parsed.data);
  return jsonResponse({ profile }, 200);
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return jsonResponse({ error: "Submit onboarding details as JSON." }, 415);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before completing onboarding." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const input = completeOnboardingInputSchema.safeParse(body);
  if (!input.success) {
    return jsonResponse(
      { error: input.error.issues[0]?.message ?? "Check your onboarding details and try again." },
      400,
    );
  }

  try {
    const result = await completeOnboarding(supabase, input.data);
    return jsonResponse(result, 201);
  } catch (error) {
    if (error instanceof OnboardingAlreadyCompletedError) {
      return jsonResponse({ error: error.message }, 409);
    }
    if (error instanceof ActiveStudyPlanExistsError) {
      return jsonResponse({ error: "Your account already has an active study plan." }, 409);
    }
    throw error;
  }
}
