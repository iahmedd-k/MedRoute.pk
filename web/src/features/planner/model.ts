import { z } from "zod";

export const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Enter a valid calendar date.");

const unixMillisecondsSchema = z.number().int().safe().nonnegative();

export const studyPlanStatusSchema = z.enum(["active", "inactive", "archived"]);
export const availabilityBlockKindSchema = z.enum(["study", "class", "shift", "rest", "busy"]);
export const studySessionStatusSchema = z.enum([
  "planned",
  "completed",
  "partial",
  "missed",
  "deferred",
]);

export const createStudyPlanInputSchema = z.object({
  title: z.string().trim().min(1, "Enter a plan name.").max(120),
  targetDate: dateOnlySchema.nullable().optional(),
});

export const createAvailabilityBlockInputSchema = z
  .object({
    planId: z.string().uuid(),
    title: z.string().trim().min(1, "Enter a block name.").max(120),
    kind: availabilityBlockKindSchema,
    startsAtMs: unixMillisecondsSchema,
    endsAtMs: unixMillisecondsSchema,
  })
  .refine((block) => block.endsAtMs > block.startsAtMs, {
    message: "The block end must be after its start.",
    path: ["endsAtMs"],
  });

export const createStudySessionInputSchema = z.object({
  planId: z.string().uuid(),
  title: z.string().trim().min(1, "Enter a session name.").max(160),
  scheduledAtMs: unixMillisecondsSchema.nullable().optional(),
  plannedDurationMinutes: z.number().int().min(1).max(1440),
});

export const updateStudySessionInputSchema = z.object({
  status: studySessionStatusSchema,
  completedDurationMinutes: z.number().int().min(0).max(1440).optional(),
  scheduledAtMs: unixMillisecondsSchema.nullable().optional(),
  plannedDurationMinutes: z.number().int().min(1).max(1440).optional(),
});

export const studyPlanSchema = z.object({
  id: z.string().uuid(),
  ownerUserId: z.string().min(1).max(255),
  title: z.string(),
  targetDate: dateOnlySchema.nullable(),
  status: studyPlanStatusSchema,
  createdAtMs: unixMillisecondsSchema,
  updatedAtMs: unixMillisecondsSchema,
});

export const availabilityBlockSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  title: z.string(),
  kind: availabilityBlockKindSchema,
  startsAtMs: unixMillisecondsSchema,
  endsAtMs: unixMillisecondsSchema,
  createdAtMs: unixMillisecondsSchema,
});

export const studySessionSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  title: z.string(),
  status: studySessionStatusSchema,
  scheduledAtMs: unixMillisecondsSchema.nullable(),
  plannedDurationMinutes: z.number().int().min(1).max(1440),
  completedDurationMinutes: z.number().int().min(0).max(1440),
  createdAtMs: unixMillisecondsSchema,
  updatedAtMs: unixMillisecondsSchema,
});

export type CreateStudyPlanInput = z.infer<typeof createStudyPlanInputSchema>;
export type CreateAvailabilityBlockInput = z.infer<typeof createAvailabilityBlockInputSchema>;
export type CreateStudySessionInput = z.infer<typeof createStudySessionInputSchema>;
export type UpdateStudySessionInput = z.infer<typeof updateStudySessionInputSchema>;
export type StudyPlan = z.infer<typeof studyPlanSchema>;
export type AvailabilityBlock = z.infer<typeof availabilityBlockSchema>;
export type StudySession = z.infer<typeof studySessionSchema>;
