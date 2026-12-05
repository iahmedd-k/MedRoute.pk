import { NextResponse } from "next/server";
import { getLocalAuth, getLocalAuthConfiguration } from "@/features/auth/server/auth";
import {
  completeOnboardingInputSchema,
} from "@/features/onboarding/model";
import {
  OnboardingAlreadyCompletedError,
  completeOnboarding,
} from "@/features/onboarding/server/repository";
import { openLocalPlannerDatabase } from "@/features/planner/server/local-database";
import { ActiveStudyPlanExistsError } from "@/features/planner/server/repository";

export async function POST(request: Request) {
  const configuration = getLocalAuthConfiguration();
  if (request.headers.get("origin") !== configuration.baseURL) {
    return NextResponse.json({ error: "This request origin is not allowed." }, { status: 403 });
  }

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ error: "Submit onboarding details as JSON." }, { status: 415 });
  }

  const auth = await getLocalAuth();
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.json({ error: "Sign in before completing onboarding." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  const input = completeOnboardingInputSchema.safeParse(body);
  if (!input.success) {
    return NextResponse.json(
      { error: input.error.issues[0]?.message ?? "Check your onboarding details and try again." },
      { status: 400 },
    );
  }

  const database = openLocalPlannerDatabase();
  try {
    const result = completeOnboarding(database, session.user.id, input.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof OnboardingAlreadyCompletedError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof ActiveStudyPlanExistsError) {
      return NextResponse.json(
        { error: "Your account already has an active study plan." },
        { status: 409 },
      );
    }
    throw error;
  } finally {
    database.close();
  }
}
