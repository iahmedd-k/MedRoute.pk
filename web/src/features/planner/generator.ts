import { z } from "zod";
import {
  dateOnlySchema,
  type AvailabilityBlock,
  type CreateStudySessionInput,
  type StudySession,
} from "./model";
import { DEFAULT_POST_SHIFT_RECOVERY_HOURS } from "./rules";

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export const generateTopicInputSchema = z.object({
  title: z.string().trim().min(1, "Enter a topic name.").max(160),
  durationMinutes: z.number().int().min(15).max(480),
});

export const generatePlanInputSchema = z.object({
  planId: z.string().uuid(),
  topics: z.array(generateTopicInputSchema).min(1, "Add at least one topic.").max(30),
  targetDate: dateOnlySchema.nullable().optional(),
  previewOnly: z.boolean().optional(),
});

export type GenerateTopicInput = z.infer<typeof generateTopicInputSchema>;
export type GeneratePlanInput = z.infer<typeof generatePlanInputSchema>;

export interface GeneratedPlanPreview {
  plannedSessions: CreateStudySessionInput[];
  unscheduledTopics: GenerateTopicInput[];
  warnings: string[];
}

function subtractInterval(
  intervals: Array<{ start: number; end: number }>,
  cutStart: number,
  cutEnd: number,
): Array<{ start: number; end: number }> {
  const next: Array<{ start: number; end: number }> = [];
  for (const seg of intervals) {
    if (cutEnd <= seg.start || cutStart >= seg.end) {
      next.push(seg);
      continue;
    }
    if (cutStart > seg.start) {
      next.push({ start: seg.start, end: cutStart });
    }
    if (cutEnd < seg.end) {
      next.push({ start: cutEnd, end: seg.end });
    }
  }
  return next;
}

/**
 * Generate non-overlapping study sessions from `topics` inside open `study`
 * availability blocks up to `targetDate`, respecting blocking blocks and
 * post-shift recovery windows.
 */
export function generateStudySessionPlan(
  blocks: readonly AvailabilityBlock[],
  existingSessions: readonly StudySession[],
  rawInput: GeneratePlanInput,
  nowMs: number,
  postShiftRecoveryHours = DEFAULT_POST_SHIFT_RECOVERY_HOURS,
): GeneratedPlanPreview {
  const input = generatePlanInputSchema.parse(rawInput);
  const recoveryWindowMs = postShiftRecoveryHours * MS_PER_HOUR;

  const targetCutoffMs = input.targetDate
    ? new Date(`${input.targetDate}T00:00:00.000Z`).getTime() + MS_PER_DAY
    : Number.POSITIVE_INFINITY;

  const busyIntervals: Array<{ start: number; end: number }> = [];
  for (const block of blocks) {
    if (block.kind === "study") {
      continue;
    }
    busyIntervals.push({ start: block.startsAtMs, end: block.endsAtMs });
    if (block.kind === "shift") {
      busyIntervals.push({
        start: block.endsAtMs,
        end: block.endsAtMs + recoveryWindowMs,
      });
    }
  }

  for (const session of existingSessions) {
    if (session.status === "planned" && session.scheduledAtMs !== null) {
      busyIntervals.push({
        start: session.scheduledAtMs,
        end: session.scheduledAtMs + session.plannedDurationMinutes * MS_PER_MINUTE,
      });
    }
  }

  const freeSlots: Array<{ start: number; end: number }> = [];
  const studyBlocks = blocks
    .filter((b) => b.kind === "study" && b.endsAtMs > nowMs && b.startsAtMs < targetCutoffMs)
    .sort((a, b) => a.startsAtMs - b.startsAtMs);

  for (const study of studyBlocks) {
    let segs: Array<{ start: number; end: number }> = [
      {
        start: Math.max(study.startsAtMs, nowMs),
        end: Math.min(study.endsAtMs, targetCutoffMs),
      },
    ];
    for (const busy of busyIntervals) {
      segs = subtractInterval(segs, busy.start, busy.end);
      if (segs.length === 0) {
        break;
      }
    }
    for (const seg of segs) {
      if (seg.end > seg.start) {
        freeSlots.push(seg);
      }
    }
  }

  const plannedSessions: CreateStudySessionInput[] = [];
  const unscheduledTopics: GenerateTopicInput[] = [];
  const warnings: string[] = [];

  for (const topic of input.topics) {
    const neededMs = topic.durationMinutes * MS_PER_MINUTE;
    let placed = false;

    for (let i = 0; i < freeSlots.length; i += 1) {
      const slot = freeSlots[i]!;
      if (slot.end - slot.start >= neededMs) {
        plannedSessions.push({
          planId: input.planId,
          title: topic.title,
          scheduledAtMs: slot.start,
          plannedDurationMinutes: topic.durationMinutes,
        });
        slot.start += neededMs;
        if (slot.end - slot.start < 15 * MS_PER_MINUTE) {
          freeSlots.splice(i, 1);
        }
        placed = true;
        break;
      }
    }

    if (!placed) {
      unscheduledTopics.push(topic);
    }
  }

  if (unscheduledTopics.length > 0) {
    warnings.push(
      `${unscheduledTopics.length} topic(s) could not fit into your current study availability${input.targetDate ? ` before ${input.targetDate}` : ""}. Add more study blocks or reduce durations.`,
    );
  }

  return { plannedSessions, unscheduledTopics, warnings };
}
