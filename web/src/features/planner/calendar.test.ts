import { describe, expect, it } from "vitest";
import type { AvailabilityBlock, StudySession } from "./model";
import { buildMonthCalendar, buildWeekCalendar, shiftMonthAnchorMs } from "./calendar";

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

  it("builds a Mon-Sun padded month grid and shifts months cleanly", () => {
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
    ];

    // Dec 2026 starts Tue Dec 1 (padded back to Mon Nov 30) and ends Thu Dec 31 (padded to Sun Jan 3) = 35 days
    const month = buildMonthCalendar(blocks, sessions, SAT_MS);
    expect(month.year).toBe(2026);
    expect(month.month).toBe(11);
    expect(month.days).toHaveLength(35);
    expect(month.days[0]?.dateKey).toBe("2026-11-30");
    expect(month.days[0]?.inCurrentMonth).toBe(false);
    expect(month.days[1]?.dateKey).toBe("2026-12-01");
    expect(month.days[1]?.inCurrentMonth).toBe(true);
    expect(month.days[5]?.blocks).toHaveLength(1);
    expect(month.days[5]?.sessions).toHaveLength(1);
    expect(month.days[34]?.dateKey).toBe("2027-01-03");
    expect(month.days[34]?.inCurrentMonth).toBe(false);

    const nextMonth = shiftMonthAnchorMs(SAT_MS, 1);
    expect(new Date(nextMonth).toISOString().slice(0, 10)).toBe("2027-01-01");
  });
});
