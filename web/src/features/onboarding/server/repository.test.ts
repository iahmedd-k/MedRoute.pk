import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ZodError } from "zod";
import { createStudyPlan, listStudyPlans, ActiveStudyPlanExistsError } from "../../planner/server/repository";
import { openLocalPlannerDatabase, type LocalDatabase } from "../../planner/server/local-database";
import {
  completeOnboarding,
  getActiveStudyPlan,
  getUserProfile,
  OnboardingAlreadyCompletedError,
} from "./repository";

describe("onboarding repository", () => {
  let database: LocalDatabase | undefined;
  let testDirectory: string | undefined;

  beforeEach(() => {
    testDirectory = mkdtempSync(join(tmpdir(), "medicaltrack-onboarding-"));
    database = openLocalPlannerDatabase(join(testDirectory, "onboarding.sqlite"));
  });

  function getDatabase(): LocalDatabase {
    if (!database) {
      throw new Error("Test database is not initialized.");
    }
    return database;
  }

  afterEach(() => {
    if (database?.open) {
      database.close();
    }
    if (testDirectory) {
      rmSync(testDirectory, { recursive: true, force: true });
    }
  });

  it("saves a self-reported stage and the first active plan", () => {
    const result = completeOnboarding(getDatabase(), "user-a", {
      studyStage: "unsure",
      planTitle: "My first study plan",
      targetDate: null,
    });

    expect(result.profile.studyStage).toBe("unsure");
    expect(result.plan.title).toBe("My first study plan");
    expect(result.plan.targetDate).toBeNull();
    expect(getUserProfile(getDatabase(), "user-a")).toEqual(result.profile);
    expect(getActiveStudyPlan(getDatabase(), "user-a")).toEqual(result.plan);
    expect(listStudyPlans(getDatabase(), "user-a")).toEqual([result.plan]);
  });

  it("isolates profiles and active plans by owner and rejects duplicate onboarding", () => {
    const first = completeOnboarding(getDatabase(), "user-a", {
      studyStage: "mbbs_bds_student",
      planTitle: "First user's plan",
      targetDate: "2027-04-06",
    });
    const second = completeOnboarding(getDatabase(), "user-b", {
      studyStage: "international_candidate",
      planTitle: "Second user's plan",
      targetDate: null,
    });

    expect(getActiveStudyPlan(getDatabase(), "user-a")).toEqual(first.plan);
    expect(getActiveStudyPlan(getDatabase(), "user-b")).toEqual(second.plan);
    expect(getUserProfile(getDatabase(), "user-a")).toEqual(first.profile);
    expect(getUserProfile(getDatabase(), "user-b")).toEqual(second.profile);
    expect(() =>
      completeOnboarding(getDatabase(), "user-a", {
        studyStage: "unsure",
        planTitle: "Duplicate",
        targetDate: null,
      }),
    ).toThrow(OnboardingAlreadyCompletedError);
  });

  it("validates before writing and rolls back profile creation when plan creation conflicts", () => {
    expect(() =>
      completeOnboarding(getDatabase(), "invalid-user", {
        studyStage: "unsure",
        planTitle: " ",
        targetDate: "not-a-date",
      }),
    ).toThrow(ZodError);
    expect(getUserProfile(getDatabase(), "invalid-user")).toBeNull();

    createStudyPlan(getDatabase(), "user-c", { title: "Existing active plan" });
    expect(() =>
      completeOnboarding(getDatabase(), "user-c", {
        studyStage: "graduate_house_officer",
        planTitle: "Replacement plan",
        targetDate: null,
      }),
    ).toThrow(ActiveStudyPlanExistsError);

    expect(getUserProfile(getDatabase(), "user-c")).toBeNull();
    expect(getActiveStudyPlan(getDatabase(), "user-c")?.title).toBe("Existing active plan");
  });
});
