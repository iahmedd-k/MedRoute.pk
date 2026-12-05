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
  targetExamCode: z.string().trim().max(40).nullable().optional(),
  specialtyInterest: z.string().trim().max(100).nullable().optional(),
  mbbsYear: z.number().int().min(1).max(5).nullable().optional(),
  dutyPattern: z.enum(["none", "regular", "rotating", "on_call", "other"]).nullable().optional(),
  availableHoursPerWeek: z.number().int().min(1).max(112).nullable().optional(),
  resourcePreference: z.enum(["books", "videos", "questions", "mixed", "unsure"]).nullable().optional(),
});

export const updateProfileInputSchema = completeOnboardingInputSchema
  .omit({ planTitle: true, targetDate: true })
  .strict();

export const userProfileSchema = z.object({
  userId: z.string().uuid(),
  studyStage: studyStageSchema,
  targetExamCode: z.string().nullable().optional().default(null),
  specialtyInterest: z.string().nullable().optional().default(null),
  mbbsYear: z.number().int().nullable().optional().default(null),
  dutyPattern: z.string().nullable().optional().default(null),
  availableHoursPerWeek: z.number().int().nullable().optional().default(null),
  resourcePreference: z.string().nullable().optional().default(null),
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
export type UpdateProfileInput = z.infer<typeof updateProfileInputSchema>;
export type StudyStage = z.infer<typeof studyStageSchema>;
export type UserProfile = z.infer<typeof userProfileSchema>;
export type OnboardingResult = z.infer<typeof onboardingResponseSchema>;
