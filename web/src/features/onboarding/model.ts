import { z } from "zod";
import { dateOnlySchema, studyPlanSchema } from "../planner/model";

export const studyStageSchema = z.enum([
  "mbbs_bds_student",
  "graduate_house_officer",
  "postgraduate_trainee",
  "international_candidate",
  "unsure",
]);

export const studyStageOptions = [
  { value: "mbbs_bds_student", label: "MBBS/BDS student" },
  { value: "graduate_house_officer", label: "Graduate / house officer" },
  { value: "postgraduate_trainee", label: "Postgraduate trainee" },
  { value: "international_candidate", label: "International exam candidate" },
  { value: "unsure", label: "Not sure yet" },
] as const;

export const completeOnboardingInputSchema = z.object({
  studyStage: studyStageSchema,
  planTitle: z.string().trim().min(1, "Enter a name for your study plan.").max(120),
  targetDate: dateOnlySchema.nullable(),
});

export const userProfileSchema = z.object({
  userId: z.string().trim().min(1).max(255),
  studyStage: studyStageSchema,
  createdAtMs: z.number().int().safe().nonnegative(),
  updatedAtMs: z.number().int().safe().nonnegative(),
});

export const onboardingResponseSchema = z.object({
  profile: userProfileSchema,
  plan: studyPlanSchema,
});

export const onboardingErrorResponseSchema = z.object({
  error: z.string(),
});

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingInputSchema>;
export type UserProfile = z.infer<typeof userProfileSchema>;
export type OnboardingResult = z.infer<typeof onboardingResponseSchema>;
