import type { StudySession } from "./model";

export interface TodayProgressSummary {
  totalCount: number;
  completedCount: number;
  remainingCount: number;
  plannedMinutes: number;
  completedMinutes: number;
}

/**
 * Pick the next session to focus on: prefers active `planned` or `partial`
 * sessions with the earliest scheduledAtMs, falling back to unscheduled ones.
 */
export function selectNextFocusSession(
  sessions: readonly StudySession[],
): StudySession | null {
  const candidates = sessions.filter(
    (s) => s.status === "planned" || s.status === "partial",
  );
  if (candidates.length === 0) {
    return null;
  }

  const sorted = [...candidates].sort((a, b) => {
    if (a.scheduledAtMs !== null && b.scheduledAtMs !== null) {
      return a.scheduledAtMs - b.scheduledAtMs;
    }
    if (a.scheduledAtMs !== null) {
      return -1;
    }
    if (b.scheduledAtMs !== null) {
      return 1;
    }
    return a.createdAtMs - b.createdAtMs;
  });

  return sorted[0] ?? null;
}

/**
 * Summarize sessions scheduled for the same UTC/local day as `nowMs` (plus
 * unscheduled active sessions when counting remaining work).
 */
export function computeTodayProgress(
  sessions: readonly StudySession[],
  nowMs: number,
): TodayProgressSummary {
  const targetDay = new Date(nowMs).toDateString();

  const relevant = sessions.filter(
    (s) =>
      (s.scheduledAtMs !== null && new Date(s.scheduledAtMs).toDateString() === targetDay) ||
      (s.scheduledAtMs === null && (s.status === "planned" || s.status === "partial")),
  );

  let completedCount = 0;
  let remainingCount = 0;
  let plannedMinutes = 0;
  let completedMinutes = 0;

  for (const s of relevant) {
    plannedMinutes += s.plannedDurationMinutes;
    completedMinutes += s.completedDurationMinutes;
    if (s.status === "completed") {
      completedCount += 1;
    } else if (s.status === "planned" || s.status === "partial") {
      remainingCount += 1;
    }
  }

  return {
    totalCount: relevant.length,
    completedCount,
    remainingCount,
    plannedMinutes,
    completedMinutes,
  };
}
