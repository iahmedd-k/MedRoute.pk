import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createClient } from "@supabase/supabase-js";
import { ActiveStudyPlanExistsError, createStudyPlan, listStudyPlans } from "./repository";
import type { Database } from "@/types/database.types";

type MockResponse = {
  status: number;
  body: unknown;
};

function createMockClient(response: MockResponse) {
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

describe("Supabase planner repository", () => {
  it("writes the authenticated owner and maps the returned plan", async () => {
    const ownerUserId = randomUUID();
    const planId = randomUUID();
    const row: Database["public"]["Tables"]["study_plans"]["Row"] = {
      id: planId,
      owner_user_id: ownerUserId,
      title: "First plan",
      target_date: null,
      status: "active",
      created_at_ms: 100,
      updated_at_ms: 100,
    };
    const { client, requests } = createMockClient({ status: 201, body: row });

    await expect(createStudyPlan(client, ownerUserId, { title: "First plan" })).resolves.toEqual({
      id: planId,
      ownerUserId,
      title: "First plan",
      targetDate: null,
      status: "active",
      createdAtMs: 100,
      updatedAtMs: 100,
    });

    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe("POST");
    expect(JSON.parse(requests[0].body ?? "{}")).toMatchObject({
      owner_user_id: ownerUserId,
      title: "First plan",
      status: "active",
    });
  });

  it("filters plan lists by owner and maps the rows", async () => {
    const ownerUserId = randomUUID();
    const row: Database["public"]["Tables"]["study_plans"]["Row"] = {
      id: randomUUID(),
      owner_user_id: ownerUserId,
      title: "Private plan",
      target_date: null,
      status: "active",
      created_at_ms: 100,
      updated_at_ms: 100,
    };
    const { client, requests } = createMockClient({ status: 200, body: [row] });

    const plans = await listStudyPlans(client, ownerUserId);

    expect(new URL(requests[0].url).searchParams.get("owner_user_id")).toBe(
      `eq.${ownerUserId}`,
    );
    expect(plans).toHaveLength(1);
    expect(plans[0].ownerUserId).toBe(ownerUserId);
  });

  it("converts the active-plan uniqueness conflict to a domain error", async () => {
    const { client } = createMockClient({
      status: 409,
      body: {
        code: "23505",
        details: null,
        hint: null,
        message: 'duplicate key violates unique constraint "one_active_study_plan_per_user"',
      },
    });

    await expect(
      createStudyPlan(client, randomUUID(), { title: "Second active plan" }),
    ).rejects.toBeInstanceOf(ActiveStudyPlanExistsError);
  });
});
