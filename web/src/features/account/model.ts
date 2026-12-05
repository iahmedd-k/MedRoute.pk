import { z } from "zod";
import { userProfileSchema } from "../onboarding/model";
import {
  availabilityBlockSchema,
  studyPlanSchema,
  studySessionSchema,
} from "../planner/model";

export const deleteAccountInputSchema = z.object({
  confirmation: z.literal("DELETE", {
    message: 'Type "DELETE" exactly to confirm permanent account deletion.',
  }),
});

export const accountExportSchema = z.object({
  exportedAt: z.string(),
  account: z.object({
    userId: z.string().uuid(),
    email: z.string().nullable(),
  }),
  profile: userProfileSchema.nullable(),
  plans: z.array(studyPlanSchema),
  availabilityBlocks: z.array(availabilityBlockSchema),
  studySessions: z.array(studySessionSchema),
});

export type DeleteAccountInput = z.infer<typeof deleteAccountInputSchema>;
export type AccountExportPayload = z.infer<typeof accountExportSchema>;
