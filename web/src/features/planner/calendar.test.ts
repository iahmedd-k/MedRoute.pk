import { describe, expect, it } from "vitest";
import type { AvailabilityBlock, StudySession } from "./model";
import { buildWeekCalendar } from "./calendar";

const PLAN_ID = "11111111-1111-4111-8111-111111111111";
// 2026-12-05 is a Saturday -> Monday of that week is 2026-11-30
const SAT_MS = Date.UTC(2026, 11, 5, 10, 0, 0);

describe("week calendar grouping", () => {
  it("groups blocks and scheduled sessions into Mon-Sun buckets and isolates unscheduled", () => {
    const blocks: AvailabilityBlock[] = [
      {
        id: "22222222-2222-4222-8222-222222222601",
        planId: PLAN_ID,
        title: "Saturday Shift",
        kind: "shift",
        startsAtMs: SAT_MS,
        endsAtMs: SAT_MS + 6 * 3_600_000,
        createdAtMs: SAT_MS,
      },
    ];
    const sessions: StudySession[] = [
      {
        id: "33333333-3333-4333-8333-333333333601",
        planId: PLAN_ID,
        title: "Saturday Evening Study",
        status: "planned",
        scheduledAtMs: SAT_MS + 8 * 3_600_000,
        plannedDurationMinutes: 60,
        completedDurationMinutes: 0,
        createdAtMs: SAT_MS,
        updatedAtMs: SAT_MS,
      },
      {
        id: "33333333-3333-4333-8333-333333333602",
        planId: PLAN_ID,
        title: "Backlog Topic",
        status: "deferred",
        scheduledAtMs: null,
        plannedDurationMinutes: 45,
        completedDurationMinutes: 0,
        createdAtMs: SAT_MS,
        updatedAtMs: SAT_MS,
      },
    ];

    const week = buildWeekCalendar(blocks, sessions, SAT_MS);
    expect(week.days).toHaveLength(7);
    expect(week.days[0]?.dateKey).toBe("2026-11-30"); // Monday
    expect(week.days[5]?.dateKey).toBe("2026-12-05"); // Saturday
    expect(week.days[5]?.blocks).toHaveLength(1);
    expect(week.days[5]?.sessions).toHaveLength(1);
    expect(week.unscheduledSessions).toHaveLength(1);
  });
});
