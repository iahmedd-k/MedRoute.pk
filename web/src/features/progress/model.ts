import type { AvailabilityBlock, StudySession } from "../planner/model";

export interface PlanProgressSummary {
  totalSessions: number;
  completedSessions: number;
  partialSessions: number;
  plannedSessions: number;
  missedSessions: number;
  deferredSessions: number;
  totalPlannedMinutes: number;
  totalCompletedMinutes: number;
  completionPercent: number;
  upcomingCount: number;
  overdueCount: number;
  activeStudyDays: number;
  protectedDutyOrRestDays: number;
}

/**
 * Pure domain aggregation of study-plan progress and shift-aware consistency.
 * Does not penalize days covered by `shift` or `rest` availability blocks.
 */
export function computePlanProgress(
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
  nowMs: number,
): PlanProgressSummary {
  let completedSessions = 0;
  let partialSessions = 0;
  let plannedSessions = 0;
  let missedSessions = 0;
  let deferredSessions = 0;
  let totalPlannedMinutes = 0;
  let totalCompletedMinutes = 0;
  let upcomingCount = 0;
  let overdueCount = 0;

  const studyDayKeys = new Set<string>();
  const dutyOrRestDayKeys = new Set<string>();

  for (const block of blocks) {
    if (block.kind === "shift" || block.kind === "rest") {
      dutyOrRestDayKeys.add(new Date(block.startsAtMs).toDateString());
    }
  }

  for (const session of sessions) {
    totalPlannedMinutes += session.plannedDurationMinutes;
    totalCompletedMinutes += session.completedDurationMinutes;

    if (session.completedDurationMinutes > 0) {
      const dayRef = session.scheduledAtMs ?? session.updatedAtMs;
      studyDayKeys.add(new Date(dayRef).toDateString());
    }

    switch (session.status) {
      case "completed":
        completedSessions += 1;
        break;
      case "partial":
        partialSessions += 1;
        break;
      case "planned":
        plannedSessions += 1;
        if (session.scheduledAtMs !== null) {
          if (session.scheduledAtMs < nowMs) {
            overdueCount += 1;
          } else {
            upcomingCount += 1;
          }
        } else {
          upcomingCount += 1;
        }
        break;
      case "missed":
        missedSessions += 1;
        break;
      case "deferred":
        deferredSessions += 1;
        break;
    }
  }

  const completionPercent =
    totalPlannedMinutes > 0
      ? Math.min(100, Math.round((totalCompletedMinutes / totalPlannedMinutes) * 100))
      : 0;

  return {
    totalSessions: sessions.length,
    completedSessions,
    partialSessions,
    plannedSessions,
    missedSessions,
    deferredSessions,
    totalPlannedMinutes,
    totalCompletedMinutes,
    completionPercent,
    upcomingCount,
    overdueCount,
    activeStudyDays: studyDayKeys.size,
    protectedDutyOrRestDays: dutyOrRestDayKeys.size,
  };
}
