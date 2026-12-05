import "server-only";

import type { LocalDatabase } from "../../planner/server/local-database";
import type { StudyPlan } from "../../planner/model";
import {
  createStudyPlan,
  listStudyPlans,
} from "../../planner/server/repository";
import {
  completeOnboardingInputSchema,
  onboardingResponseSchema,
  userProfileSchema,
  type CompleteOnboardingInput,
  type OnboardingResult,
  type UserProfile,
} from "../model";

type UserProfileRow = {
  userId: string;
  studyStage: string;
  createdAtMs: number;
  updatedAtMs: number;
};

const userIdSchema = userProfileSchema.shape.userId;

export class OnboardingAlreadyCompletedError extends Error {
  constructor() {
    super("Onboarding is already complete for this account.");
    this.name = "OnboardingAlreadyCompletedError";
  }
}

export function getUserProfile(
  database: LocalDatabase,
  userId: string,
): UserProfile | null {
  const validUserId = userIdSchema.parse(userId);
  const row = database
    .prepare<[string], UserProfileRow>(
      `SELECT
        user_id AS userId,
        study_stage AS studyStage,
        created_at_ms AS createdAtMs,
        updated_at_ms AS updatedAtMs
      FROM user_profiles
      WHERE user_id = ?`,
    )
    .get(validUserId);

  return row ? userProfileSchema.parse(row) : null;
}

export function completeOnboarding(
  database: LocalDatabase,
  userId: string,
  input: CompleteOnboardingInput,
): OnboardingResult {
  const validUserId = userIdSchema.parse(userId);
  const value = completeOnboardingInputSchema.parse(input);
  const now = Date.now();

  const result = database.transaction((): OnboardingResult => {
    if (getUserProfile(database, validUserId)) {
      throw new OnboardingAlreadyCompletedError();
    }

    database
      .prepare<[string, string, number, number]>(
        `INSERT INTO user_profiles (user_id, study_stage, created_at_ms, updated_at_ms)
        VALUES (?, ?, ?, ?)`,
      )
      .run(validUserId, value.studyStage, now, now);

    const plan = createStudyPlan(database, validUserId, {
      title: value.planTitle,
      targetDate: value.targetDate,
    });
    const profile = getUserProfile(database, validUserId);
    if (!profile) {
      throw new Error("Onboarding profile was not saved.");
    }
    return onboardingResponseSchema.parse({ profile, plan });
  })();

  return result;
}

export function getActiveStudyPlan(
  database: LocalDatabase,
  userId: string,
): StudyPlan | null {
  return listStudyPlans(database, userId).find((plan) => plan.status === "active") ?? null;
}

export function getOnboardingDashboard(
  database: LocalDatabase,
  userId: string,
): { profile: UserProfile | null; activePlan: StudyPlan | null } {
  const profile = getUserProfile(database, userId);
  return {
    profile,
    activePlan: profile ? getActiveStudyPlan(database, userId) : null,
  };
}
