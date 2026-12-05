import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createClient } from "@supabase/supabase-js";
import { completeOnboarding, OnboardingAlreadyCompletedError } from "./repository";
import type { Database } from "@/types/database.types";

function createMockClient(response: { status: number; body: unknown }) {
  const requests: Array<{ url: string; method: string; body: string | null }> = [];
  const client = createClient<Database>(
    "https://example-project.supabase.co",
    "sb_publishable_test",
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
      global: {
        fetch: async (input, init) => {
          requests.push({
            url: String(input),
            method: init?.method ?? "GET",
            body: typeof init?.body === "string" ? init.body : null,
          });
          return new Response(JSON.stringify(response.body), {
            status: response.status,
            headers: { "content-type": "application/json" },
          });
        },
      },
    },
  );
  return { client, requests };
}

describe("Supabase onboarding repository", () => {
  it("creates the profile and first plan through the atomic RPC", async () => {
    const userId = randomUUID();
    const planId = randomUUID();
    const result = {
      profile: {
        userId,
        studyStage: "unsure",
        targetExamCode: null,
        mbbsYear: null,
        dutyPattern: null,
        specialtyInterest: null,
        availableHoursPerWeek: null,
        resourcePreference: null,
        createdAtMs: 100,
        updatedAtMs: 100,
      },
      plan: {
        id: planId,
        ownerUserId: userId,
        title: "My first study plan",
        targetDate: null,
        status: "active",
        createdAtMs: 100,
        updatedAtMs: 100,
      },
    };
    const { client, requests } = createMockClient({ status: 200, body: result });

    await expect(
      completeOnboarding(client, {
        studyStage: "unsure",
        planTitle: "My first study plan",
        targetDate: null,
      }),
    ).resolves.toEqual(result);

    expect(new URL(requests[0].url).pathname).toBe(
      "/rest/v1/rpc/complete_onboarding",
    );
    expect(requests[0].method).toBe("POST");
    expect(JSON.parse(requests[0].body ?? "{}")).toEqual({
      p_study_stage: "unsure",
      p_plan_title: "My first study plan",
      p_target_date: null,
    });
  });

  it("maps a duplicate onboarding conflict to its domain error", async () => {
    const { client } = createMockClient({
      status: 400,
      body: {
        code: "P0001",
        details: null,
        hint: null,
        message: "ONBOARDING_ALREADY_COMPLETED",
      },
    });

    await expect(
      completeOnboarding(client, {
        studyStage: "unsure",
        planTitle: "Duplicate",
        targetDate: null,
      }),
    ).rejects.toBeInstanceOf(OnboardingAlreadyCompletedError);
  });
});
