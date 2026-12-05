import { describe, expect, it } from "vitest";
import { getSupabasePublicConfiguration } from "./config";

describe("Supabase public configuration", () => {
  it("requires the project URL and publishable key", () => {
    expect(() => getSupabasePublicConfiguration({})).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
  });

  it("accepts an HTTPS project URL and returns only public client settings", () => {
    expect(
      getSupabasePublicConfiguration({
        NEXT_PUBLIC_SUPABASE_URL: "https://example-project.supabase.co/",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      }),
    ).toEqual({
      url: "https://example-project.supabase.co",
      publishableKey: "sb_publishable_test",
    });
  });

  it("supports the existing local Supabase variable names", () => {
    expect(
      getSupabasePublicConfiguration({
        SUPABASE_PROJECT_URL: "https://example-project.supabase.co",
        SUPABASE_PUBLISH_EKY: "sb_publishable_test",
      }),
    ).toEqual({
      url: "https://example-project.supabase.co",
      publishableKey: "sb_publishable_test",
    });
  });

  it("allows local HTTP only on loopback hosts", () => {
    expect(
      getSupabasePublicConfiguration({
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-key",
      }).url,
    ).toBe("http://127.0.0.1:54321");
    expect(() =>
      getSupabasePublicConfiguration({
        NEXT_PUBLIC_SUPABASE_URL: "http://example.com",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-key",
      }),
    ).toThrow(/must use HTTPS/);
  });
});
