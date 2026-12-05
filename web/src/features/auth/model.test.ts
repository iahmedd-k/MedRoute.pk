import { describe, expect, it } from "vitest";
import { signInInputSchema, signUpInputSchema } from "./model";

describe("Supabase Auth form validation", () => {
  it("normalizes the sign-up email and trims the display name", () => {
    expect(
      signUpInputSchema.parse({
        name: "  Study Learner ",
        email: "  LEARNER@example.com ",
        password: "secure-password",
      }),
    ).toEqual({
      name: "Study Learner",
      email: "learner@example.com",
      password: "secure-password",
    });
  });

  it("rejects short passwords and malformed email addresses", () => {
    expect(
      signUpInputSchema.safeParse({
        name: "Learner",
        email: "not-an-email",
        password: "short",
      }).success,
    ).toBe(false);
    expect(
      signInInputSchema.safeParse({
        email: "learner@example.com",
        password: "",
      }).success,
    ).toBe(false);
  });
});
