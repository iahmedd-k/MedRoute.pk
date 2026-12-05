import { z } from "zod";
import type { AvailabilityBlock, StudySession } from "../planner/model";
import { evaluatePlanWorkload } from "../planner/rules";

const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;

export type AlertSeverity = "high" | "medium" | "info";

export interface PlannerAlert {
  id: string;
  code:
    | "BURNOUT_RISK"
    | "TARGET_DATE_PRESSURE"
    | "OVERDUE_SESSIONS"
    | "SCHEDULE_WARNING";
  severity: AlertSeverity;
  title: string;
  message: string;
  actionHref: string;
  actionLabel: string;
}

export interface StudyStreakSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  protectedDutyDays: number;
}

function toUtcDayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Compute consecutive active study days ending today (or yesterday),
 * preserving the streak across days covered by `shift` or `rest` blocks.
 */
export function computeStudyStreak(
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
  nowMs: number,
): StudyStreakSummary {
  const studyDays = new Set<string>();
  const protectedDays = new Set<string>();

  for (const block of blocks) {
    if (block.kind === "shift" || block.kind === "rest") {
      protectedDays.add(toUtcDayKey(block.startsAtMs));
    }
  }

  for (const session of sessions) {
    if (session.completedDurationMinutes > 0) {
      const refMs = session.scheduledAtMs ?? session.updatedAtMs;
      studyDays.add(toUtcDayKey(refMs));
    }
  }

  if (studyDays.size === 0) {
    return {
      currentStreakDays: 0,
      longestStreakDays: 0,
      protectedDutyDays: protectedDays.size,
    };
  }

  const todayKey = toUtcDayKey(nowMs);
  const yesterdayKey = toUtcDayKey(nowMs - MS_PER_DAY);

  // Calculate current streak walking backward up to 90 days
  let currentStreakDays = 0;
  let cursorMs = studyDays.has(todayKey)
    ? nowMs
    : studyDays.has(yesterdayKey) || protectedDays.has(todayKey)
      ? nowMs
      : 0;

  if (cursorMs > 0) {
    for (let i = 0; i < 90; i += 1) {
      const key = toUtcDayKey(cursorMs);
      if (studyDays.has(key)) {
        currentStreakDays += 1;
      } else if (protectedDays.has(key)) {
        // Duty/rest day does not break streak, and does not inflate study count
      } else if (i === 0 && key === todayKey) {
        // Today not finished yet; check yesterday
      } else {
        break;
      }
      cursorMs -= MS_PER_DAY;
    }
  }

  // Compute longest study-day run across sorted active + protected days
  const allKeys = Array.from(new Set([...studyDays, ...protectedDays])).sort();
  let longestStreakDays = currentStreakDays;
  let running = 0;
  let prevDayMs: number | null = null;

  for (const key of allKeys) {
    const dayMs = new Date(`${key}T00:00:00.000Z`).getTime();
    if (prevDayMs !== null && dayMs - prevDayMs > MS_PER_DAY) {
      running = 0;
    }
    if (studyDays.has(key)) {
      running += 1;
      if (running > longestStreakDays) {
        longestStreakDays = running;
      }
    }
    prevDayMs = dayMs;
  }

  return {
    currentStreakDays,
    longestStreakDays,
    protectedDutyDays: protectedDays.size,
  };
}

/**
 * Detect burnout risk, target-date pressure, overdue work, and schedule conflicts.
 */
export function detectBurnoutAndAlerts(
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
  targetDate: string | null,
  nowMs: number,
): PlannerAlert[] {
  const alerts: PlannerAlert[] = [];
  const workload = evaluatePlanWorkload(blocks, sessions);

  // 1. Burnout check: >= 600 min (10h) combined shift + planned/completed study on any day,
  // or >= 3 missed/partial sessions in the last 7 days
  const dailyMinutes = new Map<string, number>();
  for (const block of blocks) {
    if (block.kind === "shift") {
      const key = toUtcDayKey(block.startsAtMs);
      const mins = Math.round((block.endsAtMs - block.startsAtMs) / MS_PER_MINUTE);
      dailyMinutes.set(key, (dailyMinutes.get(key) ?? 0) + mins);
    }
  }
  for (const session of sessions) {
    if (session.scheduledAtMs !== null && session.status !== "missed") {
      const key = toUtcDayKey(session.scheduledAtMs);
      dailyMinutes.set(
        key,
        (dailyMinutes.get(key) ?? 0) + session.plannedDurationMinutes,
      );
    }
  }

  const heavyDays = Array.from(dailyMinutes.values()).filter((m) => m >= 600).length;
  const recentStruggleCount = sessions.filter(
    (s) =>
      (s.status === "missed" || s.status === "partial") &&
      s.updatedAtMs >= nowMs - 7 * MS_PER_DAY,
  ).length;

  if (heavyDays > 0 || recentStruggleCount >= 3) {
    alerts.push({
      id: "burnout-risk",
      code: "BURNOUT_RISK",
      severity: "high",
      title: "Burnout & heavy-load warning",
      message:
        heavyDays > 0
          ? `You have ${heavyDays} day(s) with 10+ hours of combined hospital duty and study. Protect post-call rest and lighten non-off days.`
          : `${recentStruggleCount} sessions were missed or partial in the past 7 days. Consider reducing daily scope or deferring non-urgent items.`,
      actionHref: "/dashboard",
      actionLabel: "Adjust planner",
    });
  }

  // 2. Target date pressure
  if (targetDate) {
    const targetMs = new Date(`${targetDate}T00:00:00.000Z`).getTime();
    const daysLeft = Math.ceil((targetMs - nowMs) / MS_PER_DAY);
    if (daysLeft >= 0 && daysLeft <= 14 && workload.workloadExceeded) {
      alerts.push({
        id: "target-pressure",
        code: "TARGET_DATE_PRESSURE",
        severity: "high",
        title: `Target date in ${daysLeft} day(s)`,
        message: `Planned study (${workload.totalPlannedSessionMinutes} min) exceeds your scheduled study availability (${workload.totalStudyBlockMinutes} min) before ${targetDate}.`,
        actionHref: "/dashboard",
        actionLabel: "Review capacity",
      });
    }
  }

  // 3. Overdue planned sessions
  const overdueCount = sessions.filter(
    (s) => s.status === "planned" && s.scheduledAtMs !== null && s.scheduledAtMs < nowMs,
  ).length;
  if (overdueCount > 0) {
    alerts.push({
      id: "overdue-sessions",
      code: "OVERDUE_SESSIONS",
      severity: "medium",
      title: `${overdueCount} overdue study session(s)`,
      message: "Mark them complete, partial, or move them into an upcoming open study slot.",
      actionHref: "/today",
      actionLabel: "Open Today Focus",
    });
  }

  // 4. Existing overlap / post-shift warnings
  for (let i = 0; i < workload.warnings.length; i += 1) {
    const w = workload.warnings[i]!;
    alerts.push({
      id: `sched-${i}`,
      code: "SCHEDULE_WARNING",
      severity: w.code === "POST_SHIFT_RECOVERY" ? "medium" : "info",
      title: w.code === "POST_SHIFT_RECOVERY" ? "Post-shift recovery" : "Schedule notice",
      message: w.message,
      actionHref: "/dashboard",
      actionLabel: "Open Planner",
    });
  }

  return alerts;
}

export const notificationPreferencesSchema = z.object({
  inAppAlerts: z.boolean(),
  emailDigestEnabled: z.boolean(),
  quietHoursEnabled: z.boolean(),
  quietStartHour: z.number().int().min(0).max(23),
  quietEndHour: z.number().int().min(0).max(23),
});

export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  inAppAlerts: true,
  emailDigestEnabled: true,
  quietHoursEnabled: true,
  quietStartHour: 22,
  quietEndHour: 7,
};

/**
 * Check whether `localHour` (0-23) falls inside the user's configured quiet hours.
 * Supports overnight windows (e.g. 22:00 to 07:00).
 */
export function isWithinQuietHours(
  localHour: number,
  prefs: NotificationPreferences,
): boolean {
  if (!prefs.quietHoursEnabled) return false;
  if (prefs.quietStartHour === prefs.quietEndHour) return false;
  if (prefs.quietStartHour < prefs.quietEndHour) {
    return localHour >= prefs.quietStartHour && localHour < prefs.quietEndHour;
  }
  return localHour >= prefs.quietStartHour || localHour < prefs.quietEndHour;
}
