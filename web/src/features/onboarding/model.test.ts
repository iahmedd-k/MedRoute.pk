import { describe, expect, it } from "vitest";
import { completeOnboardingInputSchema, updateProfileInputSchema } from "./model";

describe("qualification-aware onboarding validation", () => {
  it("allows an uncertain user to start without unreviewed exam data", () => {
    expect(completeOnboardingInputSchema.safeParse({ studyStage: "unsure", planTitle: "My plan", targetDate: null }).success).toBe(true);
  });
  it("rejects out-of-range private preference values", () => {
    expect(updateProfileInputSchema.safeParse({ studyStage: "mbbs_bds_student", mbbsYear: 6 }).success).toBe(false);
    expect(updateProfileInputSchema.safeParse({ studyStage: "graduate_house_officer", availableHoursPerWeek: 113 }).success).toBe(false);
  });
});
