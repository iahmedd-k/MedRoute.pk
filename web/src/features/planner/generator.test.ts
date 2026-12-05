import { describe, expect, it } from "vitest";
import type { AvailabilityBlock, StudySession } from "./model";
import { generateStudySessionPlan } from "./generator";

const PLAN_ID = "11111111-1111-4111-8111-111111111111";
const BASE_MS = Date.UTC(2026, 11, 5, 8, 0, 0);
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

describe("automatic study-session generator", () => {
  it("places topics into open study blocks while avoiding post-shift recovery and existing sessions", () => {
    const shift = makeBlock({
      id: "22222222-2222-4222-8222-222222222401",
      title: "Morning Shift",
      kind: "shift",
      startsAtMs: BASE_MS,
      endsAtMs: BASE_MS + 4 * HOUR, // ends +4h; 8h recovery until +12h
    });
    const blockedStudy = makeBlock({
      id: "22222222-2222-4222-8222-222222222402",
      title: "Post-call Study",
      kind: "study",
      startsAtMs: BASE_MS + 6 * HOUR,
      endsAtMs: BASE_MS + 8 * HOUR,
    });
    const openStudy = makeBlock({
      id: "22222222-2222-4222-8222-222222222403",
      title: "Next Morning Study",
      kind: "study",
      startsAtMs: BASE_MS + DAY,
      endsAtMs: BASE_MS + DAY + 3 * HOUR, // 180 min
    });
    const existing = makeSession({
      id: "33333333-3333-4333-8333-333333333401",
      title: "Existing",
      scheduledAtMs: BASE_MS + DAY,
      plannedDurationMinutes: 60, // leaves 120 min
    });

    const result = generateStudySessionPlan(
      [shift, blockedStudy, openStudy],
      [existing],
      {
        planId: PLAN_ID,
        topics: [
          { title: "Brachial Plexus", durationMinutes: 60 },
          { title: "Renal Physiology", durationMinutes: 60 },
          { title: "Extra Topic", durationMinutes: 60 },
        ],
      },
      BASE_MS,
    );

    expect(result.plannedSessions).toHaveLength(2);
    expect(result.plannedSessions[0]?.scheduledAtMs).toBe(BASE_MS + DAY + HOUR);
    expect(result.plannedSessions[1]?.scheduledAtMs).toBe(BASE_MS + DAY + 2 * HOUR);
    expect(result.unscheduledTopics).toHaveLength(1);
    expect(result.warnings).toHaveLength(1);
  });

  it("respects targetDate cutoff", () => {
    const afterTarget = makeBlock({
      id: "22222222-2222-4222-8222-222222222404",
      title: "Too Late",
      kind: "study",
      startsAtMs: BASE_MS + 5 * DAY,
      endsAtMs: BASE_MS + 5 * DAY + 2 * HOUR,
    });

    const result = generateStudySessionPlan(
      [afterTarget],
      [],
      {
        planId: PLAN_ID,
        targetDate: "2026-12-07",
        topics: [{ title: "Pathology Basics", durationMinutes: 60 }],
      },
      BASE_MS,
    );

    expect(result.plannedSessions).toHaveLength(0);
    expect(result.unscheduledTopics).toHaveLength(1);
    expect(result.warnings[0]).toContain("2026-12-07");
  });
});
