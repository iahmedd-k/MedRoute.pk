import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  updateProfileInputSchema,
  userProfileSchema,
  type UpdateProfileInput,
  type UserProfile,
} from "@/features/onboarding/model";
import { getUserProfile } from "@/features/onboarding/server/repository";
import {
  listAvailabilityBlocks,
  listStudyPlans,
  listStudySessions,
} from "@/features/planner/server/repository";
import { accountExportSchema, type AccountExportPayload } from "../model";

/**
 * Export all user-owned profile, study plans, availability blocks, and study
 * sessions for the authenticated user.
 */
export async function exportUserAccountData(
  supabase: SupabaseClient<Database>,
  user: { id: string; email?: string | null },
): Promise<AccountExportPayload> {
  const [profile, plans] = await Promise.all([
    getUserProfile(supabase, user.id),
    listStudyPlans(supabase, user.id),
  ]);

  const blocksByPlan = await Promise.all(
    plans.map((plan) => listAvailabilityBlocks(supabase, user.id, plan.id)),
  );
  const sessionsByPlan = await Promise.all(
    plans.map((plan) => listStudySessions(supabase, user.id, plan.id)),
  );

  return accountExportSchema.parse({
    exportedAt: new Date().toISOString(),
    account: {
      userId: user.id,
      email: user.email ?? null,
    },
    profile,
    plans,
    availabilityBlocks: blocksByPlan.flat(),
    studySessions: sessionsByPlan.flat(),
  });
}

/**
 * Update the authenticated user's study stage and personalisation preferences.
 */
export async function updateUserProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
  rawInput: UpdateProfileInput,
): Promise<UserProfile> {
  const input = updateProfileInputSchema.parse(rawInput);

  const { data, error } = await supabase
    .from("user_profiles")
    .update({
      study_stage: input.studyStage,
      target_exam_code: input.targetExamCode ?? null,
      specialty_interest: input.specialtyInterest ?? null,
      mbbs_year: input.mbbsYear ?? null,
      duty_pattern: input.dutyPattern ?? null,
      available_hours_per_week: input.availableHoursPerWeek ?? null,
      resource_preference: input.resourcePreference ?? null,
      updated_at_ms: Date.now(),
    })
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Could not update profile: ${error.message}`);
  }

  return userProfileSchema.parse({
    userId: data.user_id,
    studyStage: data.study_stage,
    targetExamCode: data.target_exam_code,
    specialtyInterest: data.specialty_interest,
    mbbsYear: data.mbbs_year,
    dutyPattern: data.duty_pattern,
    availableHoursPerWeek: data.available_hours_per_week,
    resourcePreference: data.resource_preference,
    createdAtMs: data.created_at_ms,
    updatedAtMs: data.updated_at_ms,
  });
}

/**
 * Permanently delete the user from Supabase Auth, cascading through
 * `user_profiles`, `study_plans`, `availability_blocks`, and `study_sessions`.
 */
export async function deleteUserAccount(
  adminClient: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  const { error } = await adminClient.auth.admin.deleteUser(userId);
  if (error) {
    throw new Error(`Could not delete account: ${error.message}`);
  }
}
