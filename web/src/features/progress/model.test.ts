import { describe, expect, it } from "vitest";
import type { AvailabilityBlock, StudySession } from "../planner/model";
import { computePlanProgress } from "./model";

const PLAN_ID = "11111111-1111-4111-8111-111111111111";
const BASE_MS = Date.UTC(2026, 11, 5, 10, 0, 0);
const HOUR = 3_600_000;
const DAY = 86_400_000;

function makeBlock(
  overrides: Partial<AvailabilityBlock> &
    Pick<AvailabilityBlock, "id" | "title" | "kind" | "startsAtMs" | "endsAtMs">,
): AvailabilityBlock {
  return {
    planId: PLAN_ID,
    createdAtMs: BASE_MS,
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
    createdAtMs: BASE_MS,
    updatedAtMs: BASE_MS,
    ...overrides,
  };
}

describe("progress summary calculation", () => {
  it("computes completion percent, status counts, overdue vs upcoming, and duty/study days", () => {
    const shift = makeBlock({
      id: "22222222-2222-4222-8222-222222222301",
      title: "24h Ward Call",
      kind: "shift",
      startsAtMs: BASE_MS - DAY,
      endsAtMs: BASE_MS,
    });
    const completed = makeSession({
      id: "55555555-5555-4555-8555-555555555501",
      title: "Pathology Review",
      status: "completed",
      scheduledAtMs: BASE_MS - 2 * HOUR,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 60,
    });
    const partial = makeSession({
      id: "55555555-5555-4555-8555-555555555502",
      title: "Anatomy Upper Limb",
      status: "partial",
      scheduledAtMs: BASE_MS + HOUR,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 30,
    });
    const overdue = makeSession({
      id: "55555555-5555-4555-8555-555555555503",
      title: "Overdue Pharmacology",
      status: "planned",
      scheduledAtMs: BASE_MS - HOUR,
      plannedDurationMinutes: 60,
    });
    const upcoming = makeSession({
      id: "55555555-5555-4555-8555-555555555504",
      title: "Upcoming Physiology",
      status: "planned",
      scheduledAtMs: BASE_MS + 2 * HOUR,
      plannedDurationMinutes: 60,
    });

    const summary = computePlanProgress(
      [shift],
      [completed, partial, overdue, upcoming],
      BASE_MS,
    );

    expect(summary.totalSessions).toBe(4);
    expect(summary.completedSessions).toBe(1);
    expect(summary.partialSessions).toBe(1);
    expect(summary.plannedSessions).toBe(2);
    expect(summary.totalPlannedMinutes).toBe(240);
    expect(summary.totalCompletedMinutes).toBe(90);
    expect(summary.completionPercent).toBe(38);
    expect(summary.overdueCount).toBe(1);
    expect(summary.upcomingCount).toBe(1);
    expect(summary.activeStudyDays).toBe(1);
    expect(summary.protectedDutyOrRestDays).toBe(1);
  });
});
