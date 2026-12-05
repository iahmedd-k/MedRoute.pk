import { describe, expect, it } from "vitest";
import type { StudySession } from "../planner/model";
import { deriveWeakTopicsAndReadiness, type RevisionItem } from "./model";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const PLAN_ID = "22222222-2222-4222-8222-222222222222";
const BASE_MS = Date.UTC(2026, 11, 5, 10, 0, 0);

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

describe("weak-topic tracking & readiness score", () => {
  it("suggests missed/partial sessions not already queued and penalizes backlog", () => {
    const done = makeSession({
      id: "33333333-3333-4333-8333-333333333301",
      title: "Anatomy Done",
      status: "completed",
      plannedDurationMinutes: 60,
      completedDurationMinutes: 60,
    });
    const missed = makeSession({
      id: "33333333-3333-4333-8333-333333333302",
      title: "Renal Pathology",
      status: "missed",
      plannedDurationMinutes: 60,
    });
    const alreadyQueued = makeSession({
      id: "33333333-3333-4333-8333-333333333303",
      title: "Autonomic Pharma",
      status: "partial",
      plannedDurationMinutes: 60,
      completedDurationMinutes: 20,
    });

    const revItem: RevisionItem = {
      id: "44444444-4444-4444-8444-444444444401",
      ownerUserId: USER_ID,
      planId: PLAN_ID,
      sourceSessionId: alreadyQueued.id,
      title: alreadyQueued.title,
      reason: "partial_work",
      confidenceRating: 2,
      status: "pending",
      dueDate: null,
      createdAtMs: BASE_MS,
      updatedAtMs: BASE_MS,
    };

    const assessment = deriveWeakTopicsAndReadiness(
      [done, missed, alreadyQueued],
      [revItem],
    );

    expect(assessment.suggestedWeakTopics).toHaveLength(1);
    expect(assessment.suggestedWeakTopics[0]?.sourceSessionId).toBe(missed.id);
    expect(assessment.pendingRevisionCount).toBe(1);
    // 80/180 = 44% base, minus 2*5=10 penalty => 34
    expect(assessment.readinessScore).toBe(34);
  });
});
