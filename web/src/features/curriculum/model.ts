import { z } from "zod";

export const createUserTopicInputSchema = z.object({
  planId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, "Enter a topic name.").max(200),
  subjectName: z.string().trim().min(1).max(120).nullable().optional(),
  estimatedMinutes: z.number().int().min(5).max(1440).nullable().optional(),
});

export const userTopicSchema = createUserTopicInputSchema.extend({
  id: z.string().uuid(), ownerUserId: z.string().uuid(), createdAtMs: z.number().int().nonnegative(), updatedAtMs: z.number().int().nonnegative(),
});
export type CreateUserTopicInput = z.infer<typeof createUserTopicInputSchema>;
export type UserTopic = z.infer<typeof userTopicSchema>;
