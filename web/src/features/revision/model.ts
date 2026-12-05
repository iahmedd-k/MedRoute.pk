import { z } from "zod";
import { dateOnlySchema, type StudySession } from "../planner/model";

export const revisionReasonSchema = z.enum([
  "missed_work",
  "partial_work",
  "low_confidence",
  "manual",
]);

export const revisionStatusSchema = z.enum([
  "pending",
  "scheduled",
  "completed",
  "dismissed",
]);

export const createRevisionInputSchema = z.object({
  planId: z.string().uuid(),
  sourceSessionId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, "Enter a topic to revise.").max(160),
  reason: revisionReasonSchema,
  confidenceRating: z.number().int().min(1).max(5).nullable().optional(),
  dueDate: dateOnlySchema.nullable().optional(),
});

export const updateRevisionInputSchema = z.object({
  status: revisionStatusSchema,
  confidenceRating: z.number().int().min(1).max(5).nullable().optional(),
});

export const revisionItemSchema = z.object({
  id: z.string().uuid(),
  ownerUserId: z.string().uuid(),
  planId: z.string().uuid(),
  sourceSessionId: z.string().uuid().nullable(),
  title: z.string(),
  reason: revisionReasonSchema,
  confidenceRating: z.number().int().min(1).max(5).nullable(),
  status: revisionStatusSchema,
  dueDate: dateOnlySchema.nullable(),
  createdAtMs: z.number().int().nonnegative(),
  updatedAtMs: z.number().int().nonnegative(),
});

export type CreateRevisionInput = z.infer<typeof createRevisionInputSchema>;
export type UpdateRevisionInput = z.infer<typeof updateRevisionInputSchema>;
export type RevisionItem = z.infer<typeof revisionItemSchema>;

export interface SuggestedWeakTopic {
  sourceSessionId: string;
  title: string;
  reason: "missed_work" | "partial_work";
}

export interface ReadinessAssessment {
  readinessScore: number; // 0-100
  pendingRevisionCount: number;
  completedRevisionCount: number;
  suggestedWeakTopics: SuggestedWeakTopic[];
}

/**
 * Derive suggested weak-topic revision items from missed/partial sessions and
 * compute a 0-100 readiness score from completion ratio and pending backlog.
 */
export function deriveWeakTopicsAndReadiness(
  sessions: readonly StudySession[],
  revisionItems: readonly RevisionItem[],
): ReadinessAssessment {
  const existingSessionIds = new Set(
    revisionItems
      .map((r) => r.sourceSessionId)
      .filter((id): id is string => id !== null),
  );

  const suggestedWeakTopics: SuggestedWeakTopic[] = [];
  let totalPlanned = 0;
  let totalCompleted = 0;

  for (const session of sessions) {
    totalPlanned += session.plannedDurationMinutes;
    totalCompleted += session.completedDurationMinutes;

    if (
      (session.status === "missed" || session.status === "partial") &&
      !existingSessionIds.has(session.id)
    ) {
      suggestedWeakTopics.push({
        sourceSessionId: session.id,
        title: session.title,
        reason: session.status === "missed" ? "missed_work" : "partial_work",
      });
    }
  }

  const pendingRevisionCount = revisionItems.filter(
    (r) => r.status === "pending" || r.status === "scheduled",
  ).length;
  const completedRevisionCount = revisionItems.filter(
    (r) => r.status === "completed",
  ).length;

  const baseCompletion =
    totalPlanned > 0 ? Math.round((totalCompleted / totalPlanned) * 100) : 0;
  const backlogPenalty = Math.min(30, (pendingRevisionCount + suggestedWeakTopics.length) * 5);
  const revisionBonus = Math.min(10, completedRevisionCount * 2);
  const readinessScore = Math.max(
    0,
    Math.min(100, baseCompletion - backlogPenalty + revisionBonus),
  );

  return {
    readinessScore,
    pendingRevisionCount,
    completedRevisionCount,
    suggestedWeakTopics,
  };
}
