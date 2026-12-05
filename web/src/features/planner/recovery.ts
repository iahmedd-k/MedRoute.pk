import type { AvailabilityBlock, StudySession } from "./model";
import { checkSessionPlacement, DEFAULT_POST_SHIFT_RECOVERY_HOURS } from "./rules";

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;

export type RecoveryReason =
  | "missed"
  | "partial"
  | "deferred"
  | "shift_overlap"
  | "post_shift_recovery";

export interface SessionRecoveryItem {
  session: StudySession;
  reason: RecoveryReason;
  reasonLabel: string;
  remainingMinutes: number;
}

export interface RecoverySlotSuggestion {
  startsAtMs: number;
  endsAtMs: number;
  availableMinutes: number;
  blockTitle: string;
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
 * Identify sessions that are missed, partial, deferred, or currently conflicting
 * with a non-study block or post-shift recovery window.
 */
export function findSessionsNeedingRecovery(
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
  postShiftRecoveryHours = DEFAULT_POST_SHIFT_RECOVERY_HOURS,
): SessionRecoveryItem[] {
  const items: SessionRecoveryItem[] = [];

  for (const session of sessions) {
    if (session.status === "completed") {
      continue;
    }

    if (session.status === "missed") {
      items.push({
        session,
        reason: "missed",
        reasonLabel: "Missed session",
        remainingMinutes: session.plannedDurationMinutes,
      });
      continue;
    }

    if (session.status === "partial") {
      const remaining = Math.max(
        1,
        session.plannedDurationMinutes - session.completedDurationMinutes,
      );
      items.push({
        session,
        reason: "partial",
        reasonLabel: `Partial (${remaining} min remaining)`,
        remainingMinutes: remaining,
      });
      continue;
    }

    if (session.status === "deferred") {
      items.push({
        session,
        reason: "deferred",
        reasonLabel: "Deferred session",
        remainingMinutes: session.plannedDurationMinutes,
      });
      continue;
    }

    // status === "planned": check if it overlaps a blocking block or post-shift recovery
    const { overlappingBlocks, recoveryShifts } = checkSessionPlacement(
      blocks,
      session.scheduledAtMs,
      session.plannedDurationMinutes,
      postShiftRecoveryHours,
    );

    if (overlappingBlocks.length > 0) {
      items.push({
        session,
        reason: "shift_overlap",
        reasonLabel: `Overlaps "${overlappingBlocks[0]!.title}"`,
        remainingMinutes: session.plannedDurationMinutes,
      });
    } else if (recoveryShifts.length > 0) {
      items.push({
        session,
        reason: "post_shift_recovery",
        reasonLabel: `Within ${postShiftRecoveryHours}h recovery after "${recoveryShifts[0]!.title}"`,
        remainingMinutes: session.plannedDurationMinutes,
      });
    }
  }

  return items;
}

/**
 * Suggest free intervals inside `study` availability blocks that avoid blocking
 * blocks, post-shift recovery windows, and already-scheduled planned sessions.
 */
export function suggestRecoverySlots(
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
  minDurationMinutes: number,
  nowMs: number,
  postShiftRecoveryHours = DEFAULT_POST_SHIFT_RECOVERY_HOURS,
  limit = 5,
): RecoverySlotSuggestion[] {
  const recoveryWindowMs = postShiftRecoveryHours * MS_PER_HOUR;
  const studyBlocks = blocks
    .filter((b) => b.kind === "study" && b.endsAtMs > nowMs)
    .sort((a, b) => a.startsAtMs - b.startsAtMs);

  const blockingIntervals: Array<{ start: number; end: number }> = [];
  for (const block of blocks) {
    if (block.kind === "study") {
      continue;
    }
    blockingIntervals.push({ start: block.startsAtMs, end: block.endsAtMs });
    if (block.kind === "shift") {
      blockingIntervals.push({
        start: block.endsAtMs,
        end: block.endsAtMs + recoveryWindowMs,
      });
    }
  }

  for (const session of sessions) {
    if (session.status === "planned" && session.scheduledAtMs !== null) {
      blockingIntervals.push({
        start: session.scheduledAtMs,
        end: session.scheduledAtMs + session.plannedDurationMinutes * MS_PER_MINUTE,
      });
    }
  }

  const suggestions: RecoverySlotSuggestion[] = [];
  for (const study of studyBlocks) {
    let freeSegments: Array<{ start: number; end: number }> = [
      { start: Math.max(study.startsAtMs, nowMs), end: study.endsAtMs },
    ];

    for (const busy of blockingIntervals) {
      freeSegments = subtractInterval(freeSegments, busy.start, busy.end);
      if (freeSegments.length === 0) {
        break;
      }
    }

    for (const seg of freeSegments) {
      const availableMinutes = Math.floor((seg.end - seg.start) / MS_PER_MINUTE);
      if (availableMinutes >= Math.max(1, minDurationMinutes)) {
        suggestions.push({
          startsAtMs: seg.start,
          endsAtMs: seg.end,
          availableMinutes,
          blockTitle: study.title,
        });
        if (suggestions.length >= limit) {
          return suggestions;
        }
      }
    }
  }

  return suggestions;
}
