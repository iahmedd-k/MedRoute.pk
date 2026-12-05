import { describe, expect, it } from "vitest";
import { accountExportSchema, deleteAccountInputSchema } from "./model";

describe("account privacy schemas", () => {
  it("requires exact DELETE confirmation for account deletion", () => {
    expect(deleteAccountInputSchema.safeParse({ confirmation: "DELETE" }).success).toBe(true);
    expect(deleteAccountInputSchema.safeParse({ confirmation: "delete" }).success).toBe(false);
    expect(deleteAccountInputSchema.safeParse({ confirmation: "" }).success).toBe(false);
  });

  it("validates exported account payload shape", () => {
    const parsed = accountExportSchema.parse({
      exportedAt: "2026-12-05T14:50:00.000Z",
      account: {
        userId: "11111111-1111-4111-8111-111111111111",
        email: "student@medicaltrack.me",
      },
      profile: null,
      plans: [],
      availabilityBlocks: [],
      studySessions: [],
    });

    expect(parsed.account.email).toBe("student@medicaltrack.me");
  });
});
