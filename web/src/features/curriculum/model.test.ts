import { describe, expect, it } from "vitest";
import { createUserTopicInputSchema } from "./model";
describe("private curriculum overlay", () => {
  it("accepts a personal topic without an official curriculum link", () => expect(createUserTopicInputSchema.safeParse({ title: "Cardiology review" }).success).toBe(true));
  it("rejects unrealistic duration", () => expect(createUserTopicInputSchema.safeParse({ title: "Review", estimatedMinutes: 2 }).success).toBe(false));
});
