import { describe, expect, it } from "vitest";
import type { AvailabilityBlock, StudySession } from "./model";
import {
  buildWeeklyReviewSummary,
  findSessionsNeedingRecovery,
  splitRecoveryWork,
  suggestRecoverySlots,
  summarizeRecoveryChoices,
} from "./recovery";

const PLAN_ID = "11111111-1111-4111-8111-111111111111";
const BASE_MS = Date.UTC(2026, 11, 5, 8, 0, 0);
const HOUR = 3_600_000;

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

describe("missed-work recovery", () => {
  it("finds missed, partial, deferred, and shift-conflicted sessions", () => {
    const shift = makeBlock({
      id: "22222222-2222-4222-8222-222222222201",
      title: "Morning Ward",
      kind: "shift",
      startsAtMs: BASE_MS,
      endsAtMs: BASE_MS + 6 * HOUR,
    });

    const missed = makeSession({
      id: "33333333-3333-4333-8333-333333333301",
      title: "Missed Anatomy",
      status: "missed",
      plannedDurationMinutes: 60,
    });
    const partial = makeSession({
      id: "33333333-3333-4333-8333-333333333302",
      title: "Partial Physio",
      status: "partial",
      plannedDurationMinutes: 90,
      completedDurationMinutes: 30,
    });
    const conflicted = makeSession({
      id: "33333333-3333-4333-8333-333333333303",
      title: "Conflicted Pharma",
      status: "planned",
      scheduledAtMs: BASE_MS + 2 * HOUR,
      plannedDurationMinutes: 45,
    });
    const completed = makeSession({
      id: "33333333-3333-4333-8333-333333333304",
      title: "Done Biochem",
      status: "completed",
      plannedDurationMinutes: 60,
      completedDurationMinutes: 60,
    });

    const items = findSessionsNeedingRecovery([shift], [missed, partial, conflicted, completed]);
    expect(items).toHaveLength(3);
    expect(items[0]?.reason).toBe("missed");
    expect(items[1]?.reason).toBe("partial");
    expect(items[1]?.remainingMinutes).toBe(60);
    expect(items[2]?.reason).toBe("shift_overlap");
  });

  it("suggests free study slots while respecting post-shift recovery and existing planned sessions", () => {
    const shift = makeBlock({
      id: "22222222-2222-4222-8222-222222222202",
      title: "Night Call",
      kind: "shift",
      startsAtMs: BASE_MS,
      endsAtMs: BASE_MS + 8 * HOUR, // ends at 16:00; 8h recovery until 24:00 (BASE + 16h)
    });
    const studyTooSoon = makeBlock({
      id: "22222222-2222-4222-8222-222222222203",
      title: "Post-call Window",
      kind: "study",
      startsAtMs: BASE_MS + 9 * HOUR,
      endsAtMs: BASE_MS + 11 * HOUR,
    });
    const studyNextDay = makeBlock({
      id: "22222222-2222-4222-8222-222222222204",
      title: "Next Morning Study",
      kind: "study",
      startsAtMs: BASE_MS + 20 * HOUR,
      endsAtMs: BASE_MS + 23 * HOUR, // 180 min
    });
    const existingSession = makeSession({
      id: "33333333-3333-4333-8333-333333333305",
      title: "Existing Morning Session",
      status: "planned",
      scheduledAtMs: BASE_MS + 20 * HOUR,
      plannedDurationMinutes: 60, // occupies first 60 min
    });

    const slots = suggestRecoverySlots(
      [shift, studyTooSoon, studyNextDay],
      [existingSession],
      60,
      BASE_MS,
    );

    expect(slots).toHaveLength(1);
    expect(slots[0]?.blockTitle).toBe("Next Morning Study");
    expect(slots[0]?.startsAtMs).toBe(BASE_MS + 21 * HOUR);
    expect(slots[0]?.availableMinutes).toBe(120);
  });

  it("splits work only when safe slots cover every remaining minute", () => {
    expect(splitRecoveryWork(90, [
      { startsAtMs: BASE_MS, endsAtMs: BASE_MS + HOUR, availableMinutes: 60, blockTitle: "Morning" },
      { startsAtMs: BASE_MS + HOUR, endsAtMs: BASE_MS + 2 * HOUR, availableMinutes: 30, blockTitle: "Evening" },
    ])).toEqual([
      { startsAtMs: BASE_MS, plannedDurationMinutes: 60, blockTitle: "Morning" },
      { startsAtMs: BASE_MS + HOUR, plannedDurationMinutes: 30, blockTitle: "Evening" },
    ]);
    expect(splitRecoveryWork(91, [{ startsAtMs: BASE_MS, endsAtMs: BASE_MS + HOUR, availableMinutes: 90, blockTitle: "Morning" }])).toEqual([]);
  });

  it("summarizes weekly review metrics and recovery choice counts", () => {
    const done = makeSession({
      id: "33333333-3333-4333-8333-333333333311",
      title: "Completed",
      status: "completed",
      scheduledAtMs: BASE_MS,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 60,
    });
    const missed = makeSession({
      id: "33333333-3333-4333-8333-333333333312",
      title: "Missed",
      status: "missed",
      scheduledAtMs: BASE_MS + 2 * HOUR,
      plannedDurationMinutes: 60,
      completedDurationMinutes: 0,
    });
    const nextWeek = makeSession({
      id: "33333333-3333-4333-8333-333333333313",
      title: "Next Week",
      status: "planned",
      scheduledAtMs: BASE_MS + 7 * 24 * HOUR,
      plannedDurationMinutes: 90,
    });

    const review = buildWeeklyReviewSummary([done, missed, nextWeek], BASE_MS);
    expect(review.plannedMinutes).toBe(120);
    expect(review.completedMinutes).toBe(60);
    expect(review.missedOrPartialMinutes).toBe(60);
    expect(review.upcomingWeekMinutes).toBe(90);
    expect(review.completionRatePercent).toBe(50);

    expect(summarizeRecoveryChoices(["accepted", "edited", "dismissed", "accepted"])).toEqual({
      accepted: 2,
      edited: 1,
      dismissed: 1,
    });
  });
});
