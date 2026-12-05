import { describe, expect, it } from "vitest";
import { buildStudyAiPrompt, studyAiRequestSchema } from "./model";

describe("selected-context study AI model", () => {
  it("builds a non-clinical prompt bounded to the selected excerpt", () => {
    const prompt = buildStudyAiPrompt({
      action: "summarize",
      selectedTitle: "Brachial Plexus",
      selectedExcerpt: "The brachial plexus is formed by the anterior rami of C5 to T1.",
    });

    expect(prompt.systemInstruction).toContain("Never give clinical diagnosis");
    expect(prompt.userPrompt).toContain("Brachial Plexus");
    expect(prompt.userPrompt).toContain("C5 to T1");
  });

  it("rejects excerpts exceeding 4,000 characters or shorter than 10 characters", () => {
    expect(
      studyAiRequestSchema.safeParse({
        action: "explain",
        selectedTitle: "Short",
        selectedExcerpt: "Too short",
      }).success,
    ).toBe(false);

    expect(
      studyAiRequestSchema.safeParse({
        action: "explain",
        selectedTitle: "Long",
        selectedExcerpt: "a".repeat(4001),
      }).success,
    ).toBe(false);
  });
});
