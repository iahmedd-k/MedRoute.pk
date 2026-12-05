import { describe, expect, it } from "vitest";
import type { AvailabilityBlock, StudySession } from "./model";
import { checkSessionPlacement, evaluatePlanWorkload } from "./rules";

const PLAN_ID = "11111111-1111-4111-8111-111111111111";
const BASE_MS = Date.UTC(2026, 11, 5, 8, 0, 0); // 08:00 UTC
const HOUR = 3_600_000;
const MIN = 60_000;

function makeBlock(
  overrides: Partial<AvailabilityBlock> & Pick<AvailabilityBlock, "id" | "title" | "kind" | "startsAtMs" | "endsAtMs">,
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

describe("planner domain rules", () => {
  it("flags overlap with shift/class/busy blocks without blocking", () => {
    const shift = makeBlock({
      id: "22222222-2222-4222-8222-222222222221",
      title: "Ward Morning Shift",
      kind: "shift",
      startsAtMs: BASE_MS,
      endsAtMs: BASE_MS + 6 * HOUR,
    });

    const placement = checkSessionPlacement([shift], BASE_MS + 2 * HOUR, 60);
    expect(placement.overlappingBlocks).toHaveLength(1);
    expect(placement.overlappingBlocks[0]?.id).toBe(shift.id);
  });

  it("flags post-shift recovery window within 8 hours after a shift ends", () => {
    const nightShift = makeBlock({
      id: "22222222-2222-4222-8222-222222222222",
      title: "Night Call",
      kind: "shift",
      startsAtMs: BASE_MS,
      endsAtMs: BASE_MS + 12 * HOUR,
    });
    const sessionRightAfter = makeSession({
      id: "33333333-3333-4333-8333-333333333331",
      title: "Pathology Revision",
      scheduledAtMs: BASE_MS + 13 * HOUR,
      plannedDurationMinutes: 60,
    });

    const summary = evaluatePlanWorkload([nightShift], [sessionRightAfter]);
    expect(summary.postShiftRecoveryWarnings).toHaveLength(1);
    expect(summary.warnings.some((w) => w.code === "POST_SHIFT_RECOVERY")).toBe(true);
  });

  it("warns when planned session minutes exceed study availability blocks", () => {
    const studyBlock = makeBlock({
      id: "22222222-2222-4222-8222-222222222223",
      title: "Evening Study Slot",
      kind: "study",
      startsAtMs: BASE_MS + 10 * HOUR,
      endsAtMs: BASE_MS + 11 * HOUR, // 60 min
    });
    const longSession = makeSession({
      id: "33333333-3333-4333-8333-333333333332",
      title: "Anatomy Deep Study",
      scheduledAtMs: BASE_MS + 10 * HOUR,
      plannedDurationMinutes: 90,
    });

    const summary = evaluatePlanWorkload([studyBlock], [longSession]);
    expect(summary.totalStudyBlockMinutes).toBe(60);
    expect(summary.totalPlannedSessionMinutes).toBe(90);
    expect(summary.workloadExceeded).toBe(true);
    expect(summary.warnings.some((w) => w.code === "WORKLOAD_EXCEEDS_STUDY_CAPACITY")).toBe(true);
  });

  it("counts completed sessions without counting them toward remaining planned load", () => {
    const studyBlock = makeBlock({
      id: "22222222-2222-4222-8222-222222222224",
      title: "Morning Study",
      kind: "study",
      startsAtMs: BASE_MS,
      endsAtMs: BASE_MS + 2 * HOUR,
    });
    const doneSession = makeSession({
      id: "33333333-3333-4333-8333-333333333333",
      title: "Pharmacology Review",
      status: "completed",
      scheduledAtMs: BASE_MS,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 60,
    });
    const plannedSession = makeSession({
      id: "33333333-3333-4333-8333-333333333334",
      title: "Physiology MCQs",
      status: "planned",
      scheduledAtMs: BASE_MS + 60 * MIN,
      plannedDurationMinutes: 45,
    });

    const summary = evaluatePlanWorkload([studyBlock], [doneSession, plannedSession]);
    expect(summary.completedCount).toBe(1);
    expect(summary.completedSessionMinutes).toBe(60);
    expect(summary.totalPlannedSessionMinutes).toBe(45);
    expect(summary.workloadExceeded).toBe(false);
  });
});
