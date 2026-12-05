import { describe, expect, it } from "vitest";
import {
  buildStudyAiPrompt,
  ocrRequestSchema,
  searchSelectedStudyText,
  studyAiRequestSchema,
} from "./model";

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

  it("supports search_selected_file prompt and local passage search", () => {
    const prompt = buildStudyAiPrompt({
      action: "search_selected_file",
      selectedTitle: "Renal Physiology PDF",
      selectedExcerpt: "Loop diuretics inhibit NKCC2 in the thick ascending limb.",
      userQuestion: "NKCC2 thick ascending",
    });
    expect(prompt.userPrompt).toContain("Locate and quote the most relevant passages");

    const matches = searchSelectedStudyText(
      "Line 1: Proximal tubule reabsorbs bicarbonate.\nLine 2: Loop diuretics inhibit NKCC2 in the thick ascending limb.\nLine 3: Thiazides inhibit NCC.",
      "NKCC2 limb",
    );
    expect(matches).toEqual([
      {
        lineNumber: 2,
        excerpt: "Line 2: Loop diuretics inhibit NKCC2 in the thick ascending limb.",
      },
    ]);

    expect(ocrRequestSchema.safeParse({ itemId: "not-a-uuid" }).success).toBe(false);
    expect(
      ocrRequestSchema.safeParse({ itemId: "11111111-1111-4111-8111-111111111111" }).success,
    ).toBe(true);
  });
});
