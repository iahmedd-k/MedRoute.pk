import { describe, expect, it } from "vitest";
import {
  EmailNotConfiguredError,
  emailSendInputSchema,
  readEmailConfig,
} from "./model";

describe("primary email (Resend) model", () => {
  it("resolves standard and fallback environment variable names", () => {
    expect(
      readEmailConfig({
        RESEND_API_KEY: "re_test_123",
        RESEND_FROM_EMAIL: "noreply@medicaltrack.me",
      }),
    ).toEqual({
      apiKey: "re_test_123",
      fromEmail: "noreply@medicaltrack.me",
    });

    expect(
      readEmailConfig({
        resend_api_key: "re_fallback_456",
        FROM_EMAIL: "support@ahmedkhandev.tech",
      }),
    ).toEqual({
      apiKey: "re_fallback_456",
      fromEmail: "support@ahmedkhandev.tech",
    });
  });

  it("throws EmailNotConfiguredError without leaking secrets when keys are missing", () => {
    expect(() => readEmailConfig({ FROM_EMAIL: "support@ahmedkhandev.tech" })).toThrow(
      EmailNotConfiguredError,
    );
    expect(() => readEmailConfig({ RESEND_API_KEY: "re_secret", FROM_EMAIL: "bad" })).toThrow(
      EmailNotConfiguredError,
    );
  });

  it("validates outbound email payloads", () => {
    expect(
      emailSendInputSchema.safeParse({
        to: "student@example.com",
        subject: "MedicalTrack Streak Digest",
        html: "<p>Keep going!</p>",
      }).success,
    ).toBe(true);

    expect(
      emailSendInputSchema.safeParse({
        to: "not-an-email",
        subject: "Subject",
        html: "<p>Body</p>",
      }).success,
    ).toBe(false);
  });
});
