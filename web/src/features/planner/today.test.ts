import { describe, expect, it } from "vitest";
import type { StudySession } from "./model";
import { computeTodayProgress, selectNextFocusSession } from "./today";

const PLAN_ID = "11111111-1111-4111-8111-111111111111";
const BASE_MS = Date.UTC(2026, 11, 5, 9, 0, 0);
const HOUR = 3_600_000;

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

describe("today focus helpers", () => {
  it("selects the earliest scheduled planned/partial session before unscheduled ones", () => {
    const completed = makeSession({
      id: "44444444-4444-4444-8444-444444444401",
      title: "Already Done",
      status: "completed",
      scheduledAtMs: BASE_MS,
      plannedDurationMinutes: 45,
      completedDurationMinutes: 45,
    });
    const unscheduled = makeSession({
      id: "44444444-4444-4444-8444-444444444402",
      title: "Unscheduled",
      status: "planned",
      scheduledAtMs: null,
      plannedDurationMinutes: 30,
    });
    const later = makeSession({
      id: "44444444-4444-4444-8444-444444444403",
      title: "Later Today",
      status: "planned",
      scheduledAtMs: BASE_MS + 4 * HOUR,
      plannedDurationMinutes: 60,
    });
    const earliest = makeSession({
      id: "44444444-4444-4444-8444-444444444404",
      title: "Next Up",
      status: "partial",
      scheduledAtMs: BASE_MS + HOUR,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 20,
    });

    const next = selectNextFocusSession([completed, unscheduled, later, earliest]);
    expect(next?.id).toBe(earliest.id);
  });

  it("computes today's planned and completed minutes", () => {
    const s1 = makeSession({
      id: "44444444-4444-4444-8444-444444444405",
      title: "Morning Block",
      status: "completed",
      scheduledAtMs: BASE_MS,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 60,
    });
    const s2 = makeSession({
      id: "44444444-4444-4444-8444-444444444406",
      title: "Afternoon Block",
      status: "planned",
      scheduledAtMs: BASE_MS + 3 * HOUR,
      plannedDurationMinutes: 45,
    });
    const nextWeek = makeSession({
      id: "44444444-4444-4444-8444-444444444407",
      title: "Next Week",
      status: "planned",
      scheduledAtMs: BASE_MS + 7 * 24 * HOUR,
      plannedDurationMinutes: 90,
    });

    const progress = computeTodayProgress([s1, s2, nextWeek], BASE_MS);
    expect(progress.totalCount).toBe(2);
    expect(progress.completedCount).toBe(1);
    expect(progress.remainingCount).toBe(1);
    expect(progress.plannedMinutes).toBe(105);
    expect(progress.completedMinutes).toBe(60);
  });
});
