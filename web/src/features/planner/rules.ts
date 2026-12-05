import type { AvailabilityBlock, StudySession } from "./model";

export const DEFAULT_POST_SHIFT_RECOVERY_HOURS = 8;
const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;

export type PlannerWarningCode =
  | "BUSY_BLOCK_OVERLAP"
  | "POST_SHIFT_RECOVERY"
  | "WORKLOAD_EXCEEDS_STUDY_CAPACITY";

export interface PlannerWarning {
  code: PlannerWarningCode;
  message: string;
  sessionId?: string;
}

export interface PlanWorkloadSummary {
  totalStudyBlockMinutes: number;
  totalPlannedSessionMinutes: number;
  completedSessionMinutes: number;
  completedCount: number;
  missedCount: number;
  overlapConflicts: Array<{ sessionId: string; sessionTitle: string; blockTitle: string }>;
  postShiftRecoveryWarnings: Array<{ sessionId: string; sessionTitle: string; shiftTitle: string }>;
  workloadExceeded: boolean;
  warnings: PlannerWarning[];
}

const BLOCKING_KINDS = new Set<AvailabilityBlock["kind"]>(["shift", "class", "rest", "busy"]);

function intervalsOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

/**
 * Check whether a candidate study session overlaps a non-study block or falls
 * within the protected post-shift recovery window. Non-blocking by design.
 */
export function checkSessionPlacement(
  blocks: readonly AvailabilityBlock[],
  scheduledAtMs: number | null,
  plannedDurationMinutes: number,
  postShiftRecoveryHours = DEFAULT_POST_SHIFT_RECOVERY_HOURS,
): {
  overlappingBlocks: AvailabilityBlock[];
  recoveryShifts: AvailabilityBlock[];
} {
  if (scheduledAtMs === null) {
    return { overlappingBlocks: [], recoveryShifts: [] };
  }

  const sessionEndMs = scheduledAtMs + plannedDurationMinutes * MS_PER_MINUTE;
  const recoveryWindowMs = postShiftRecoveryHours * MS_PER_HOUR;

  const overlappingBlocks = blocks.filter(
    (block) =>
      BLOCKING_KINDS.has(block.kind) &&
      intervalsOverlap(scheduledAtMs, sessionEndMs, block.startsAtMs, block.endsAtMs),
  );

  const recoveryShifts = blocks.filter(
    (block) =>
      block.kind === "shift" &&
      scheduledAtMs >= block.endsAtMs &&
      scheduledAtMs < block.endsAtMs + recoveryWindowMs,
  );

  return { overlappingBlocks, recoveryShifts };
}

/**
 * Evaluate overall plan capacity, overlaps, and post-shift recovery warnings.
 */
export function evaluatePlanWorkload(
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
  postShiftRecoveryHours = DEFAULT_POST_SHIFT_RECOVERY_HOURS,
): PlanWorkloadSummary {
  const totalStudyBlockMinutes = blocks
    .filter((block) => block.kind === "study")
    .reduce((sum, block) => sum + Math.round((block.endsAtMs - block.startsAtMs) / MS_PER_MINUTE), 0);

  let totalPlannedSessionMinutes = 0;
  let completedSessionMinutes = 0;
  let completedCount = 0;
  let missedCount = 0;

  const overlapConflicts: PlanWorkloadSummary["overlapConflicts"] = [];
  const postShiftRecoveryWarnings: PlanWorkloadSummary["postShiftRecoveryWarnings"] = [];
  const warnings: PlannerWarning[] = [];

  for (const session of sessions) {
    completedSessionMinutes += session.completedDurationMinutes;
    if (session.status === "completed") {
      completedCount += 1;
    } else if (session.status === "missed") {
      missedCount += 1;
    }

    if (session.status === "planned" || session.status === "partial" || session.status === "deferred") {
      totalPlannedSessionMinutes += session.plannedDurationMinutes;

      const { overlappingBlocks, recoveryShifts } = checkSessionPlacement(
        blocks,
        session.scheduledAtMs,
        session.plannedDurationMinutes,
        postShiftRecoveryHours,
      );

      for (const block of overlappingBlocks) {
        overlapConflicts.push({
          sessionId: session.id,
          sessionTitle: session.title,
          blockTitle: block.title,
        });
        warnings.push({
          code: "BUSY_BLOCK_OVERLAP",
          sessionId: session.id,
          message: `"${session.title}" overlaps your ${block.kind} block "${block.title}".`,
        });
      }

      for (const shift of recoveryShifts) {
        postShiftRecoveryWarnings.push({
          sessionId: session.id,
          sessionTitle: session.title,
          shiftTitle: shift.title,
        });
        warnings.push({
          code: "POST_SHIFT_RECOVERY",
          sessionId: session.id,
          message: `"${session.title}" starts within ${postShiftRecoveryHours}h after shift "${shift.title}". Consider resting or moving it.`,
        });
      }
    }
  }

  const workloadExceeded =
    totalPlannedSessionMinutes > 0 && totalPlannedSessionMinutes > totalStudyBlockMinutes;

  if (workloadExceeded) {
    warnings.push({
      code: "WORKLOAD_EXCEEDS_STUDY_CAPACITY",
      message:
        totalStudyBlockMinutes === 0
          ? `You have ${totalPlannedSessionMinutes} min of active sessions scheduled, but no study availability blocks added yet.`
          : `Active planned sessions (${totalPlannedSessionMinutes} min) exceed your study availability (${totalStudyBlockMinutes} min).`,
    });
  }

  return {
    totalStudyBlockMinutes,
    totalPlannedSessionMinutes,
    completedSessionMinutes,
    completedCount,
    missedCount,
    overlapConflicts,
    postShiftRecoveryWarnings,
    workloadExceeded,
    warnings,
  };
}
