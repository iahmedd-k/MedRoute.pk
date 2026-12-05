import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  completeOnboardingInputSchema,
  onboardingResponseSchema,
  userProfileSchema,
  type CompleteOnboardingInput,
  type OnboardingResult,
  type UpdateProfileInput,
  type UserProfile,
} from "../model";
import type { StudyPlan } from "../../planner/model";
import {
  ActiveStudyPlanExistsError,
  listStudyPlans,
} from "../../planner/server/repository";

type OnboardingClient = SupabaseClient<Database>;
const userIdSchema = userProfileSchema.shape.userId;

export class OnboardingAlreadyCompletedError extends Error {
  constructor() {
    super("Onboarding is already complete for this account.");
    this.name = "OnboardingAlreadyCompletedError";
  }
}

function parseProfile(value: unknown): UserProfile {
  return userProfileSchema.parse(value);
}

export async function getUserProfile(
  supabase: OnboardingClient,
  userId: string,
): Promise<UserProfile | null> {
  const validUserId = userIdSchema.parse(userId);
  const { data, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", validUserId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the user profile: ${error.message}`);
  }
  if (!data) {
    return null;
  }
  return parseProfile({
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

export async function completeOnboarding(
  supabase: OnboardingClient,
  input: CompleteOnboardingInput,
): Promise<OnboardingResult> {
  const value = completeOnboardingInputSchema.parse(input);
  const { data, error } = await supabase.rpc("complete_onboarding", {
    p_study_stage: value.studyStage,
    p_plan_title: value.planTitle,
    p_target_date: value.targetDate,
  });

  if (error) {
    if (error.code === "P0001" && error.message === "ONBOARDING_ALREADY_COMPLETED") {
      throw new OnboardingAlreadyCompletedError();
    }
    if (error.code === "P0001" && error.message === "ACTIVE_STUDY_PLAN_EXISTS") {
      throw new ActiveStudyPlanExistsError();
    }
    throw new Error(`Could not complete onboarding: ${error.message}`);
  }

  const result = onboardingResponseSchema.parse(data);
  const { error: profileError } = await supabase
    .from("user_profiles")
    .update({
      target_exam_code: value.targetExamCode ?? null,
      specialty_interest: value.specialtyInterest ?? null,
      mbbs_year: value.mbbsYear ?? null,
      duty_pattern: value.dutyPattern ?? null,
      available_hours_per_week: value.availableHoursPerWeek ?? null,
      resource_preference: value.resourcePreference ?? null,
      updated_at_ms: Date.now(),
    })
    .eq("user_id", result.profile.userId);
  if (profileError) throw new Error(`Could not save study preferences: ${profileError.message}`);
  return { profile: { ...result.profile,
    targetExamCode: value.targetExamCode ?? null,
    specialtyInterest: value.specialtyInterest ?? null,
    mbbsYear: value.mbbsYear ?? null,
    dutyPattern: value.dutyPattern ?? null,
    availableHoursPerWeek: value.availableHoursPerWeek ?? null,
    resourcePreference: value.resourcePreference ?? null }, plan: result.plan };
}

export async function getActiveStudyPlan(
  supabase: OnboardingClient,
  userId: string,
): Promise<StudyPlan | null> {
  const plans = await listStudyPlans(supabase, userId);
  return plans.find((plan) => plan.status === "active") ?? null;
}

export async function updateUserProfile(
  supabase: OnboardingClient,
  userId: string,
  input: UpdateProfileInput,
): Promise<UserProfile> {
  const validUserId = userIdSchema.parse(userId);
  const value = completeOnboardingInputSchema.omit({ planTitle: true, targetDate: true }).parse(input);
  const { data, error } = await supabase
    .from("user_profiles")
    .update({
      study_stage: value.studyStage,
      target_exam_code: value.targetExamCode ?? null,
      specialty_interest: value.specialtyInterest ?? null,
      mbbs_year: value.mbbsYear ?? null,
      duty_pattern: value.dutyPattern ?? null,
      available_hours_per_week: value.availableHoursPerWeek ?? null,
      resource_preference: value.resourcePreference ?? null,
      updated_at_ms: Date.now(),
    })
    .eq("user_id", validUserId)
    .select("*")
    .single();
  if (error) throw new Error(`Could not update your study profile: ${error.message}`);
  return parseProfile({
    userId: data.user_id, studyStage: data.study_stage, targetExamCode: data.target_exam_code,
    specialtyInterest: data.specialty_interest, mbbsYear: data.mbbs_year, dutyPattern: data.duty_pattern,
    availableHoursPerWeek: data.available_hours_per_week, resourcePreference: data.resource_preference,
    createdAtMs: data.created_at_ms, updatedAtMs: data.updated_at_ms,
  });
}

export async function getOnboardingDashboard(
  supabase: OnboardingClient,
  userId: string,
): Promise<{ profile: UserProfile | null; activePlan: StudyPlan | null; plans: StudyPlan[] }> {
  const profile = await getUserProfile(supabase, userId);
  if (!profile) {
    return { profile: null, activePlan: null, plans: [] };
  }

  return {
    profile,
    activePlan: await getActiveStudyPlan(supabase, userId),
    plans: await listStudyPlans(supabase, userId),
  };
}
