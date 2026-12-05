import { describe, expect, it } from "vitest";
import type { AvailabilityBlock, StudySession } from "../planner/model";
import {
  computeStudyStreak,
  DEFAULT_NOTIFICATION_PREFERENCES,
  detectBurnoutAndAlerts,
  isWithinQuietHours,
} from "./model";

const PLAN_ID = "11111111-1111-4111-8111-111111111111";
const DAY = 86_400_000;
const HOUR = 3_600_000;
const TODAY_MS = Date.UTC(2026, 11, 5, 12, 0, 0);

function makeBlock(
  overrides: Partial<AvailabilityBlock> &
    Pick<AvailabilityBlock, "id" | "title" | "kind" | "startsAtMs" | "endsAtMs">,
): AvailabilityBlock {
  return {
    planId: PLAN_ID,
    createdAtMs: TODAY_MS,
    ...overrides,
  };
}

function makeSession(
  overrides: Partial<StudySession> & Pick<StudySession, "id" | "title" | "plannedDurationMinutes">,
): StudySession {
  return {
    planId: PLAN_ID,
    status: "planned",
    scheduledAtMs: null,
    completedDurationMinutes: 0,
    createdAtMs: TODAY_MS,
    updatedAtMs: TODAY_MS,
    ...overrides,
  };
}

describe("study streaks and burnout alerts", () => {
  it("preserves study streak across a hospital shift day", () => {
    // Studied today and 2 days ago; had a shift yesterday
    const shiftYesterday = makeBlock({
      id: "22222222-2222-4222-8222-222222222501",
      title: "24h Call",
      kind: "shift",
      startsAtMs: TODAY_MS - DAY,
      endsAtMs: TODAY_MS - DAY + 12 * HOUR,
    });
    const sessionToday = makeSession({
      id: "66666666-6666-4666-8666-666666666601",
      title: "Today Study",
      status: "completed",
      scheduledAtMs: TODAY_MS,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 60,
    });
    const sessionTwoDaysAgo = makeSession({
      id: "66666666-6666-4666-8666-666666666602",
      title: "Earlier Study",
      status: "completed",
      scheduledAtMs: TODAY_MS - 2 * DAY,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 60,
    });

    const streak = computeStudyStreak(
      [shiftYesterday],
      [sessionToday, sessionTwoDaysAgo],
      TODAY_MS,
    );

    expect(streak.currentStreakDays).toBe(2);
    expect(streak.protectedDutyDays).toBe(1);
  });

  it("triggers burnout risk on 10+ hour combined shift and study day", () => {
    const longShift = makeBlock({
      id: "22222222-2222-4222-8222-222222222502",
      title: "12h Ward Duty",
      kind: "shift",
      startsAtMs: TODAY_MS - 4 * HOUR,
      endsAtMs: TODAY_MS + 8 * HOUR, // 720 min
    });
    const studyOnSameDay = makeSession({
      id: "66666666-6666-4666-8666-666666666603",
      title: "Heavy Revision",
      status: "planned",
      scheduledAtMs: TODAY_MS + 9 * HOUR,
      plannedDurationMinutes: 120,
    });

    const alerts = detectBurnoutAndAlerts(
      [longShift],
      [studyOnSameDay],
      "2026-12-10",
      TODAY_MS,
    );

    expect(alerts.some((a) => a.code === "BURNOUT_RISK")).toBe(true);
    expect(alerts.some((a) => a.code === "TARGET_DATE_PRESSURE")).toBe(true);
  });

  it("evaluates overnight and daytime quiet-hour windows", () => {
    expect(isWithinQuietHours(23, DEFAULT_NOTIFICATION_PREFERENCES)).toBe(true);
    expect(isWithinQuietHours(6, DEFAULT_NOTIFICATION_PREFERENCES)).toBe(true);
    expect(isWithinQuietHours(14, DEFAULT_NOTIFICATION_PREFERENCES)).toBe(false);
    expect(
      isWithinQuietHours(23, { ...DEFAULT_NOTIFICATION_PREFERENCES, quietHoursEnabled: false }),
    ).toBe(false);
  });
});
