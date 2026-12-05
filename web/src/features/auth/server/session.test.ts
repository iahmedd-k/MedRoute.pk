import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/types/database.types";
import { getAuthenticatedUser } from "./session";

vi.mock("server-only", () => ({}));

describe("getAuthenticatedUser", () => {
  it("returns null when no Supabase session exists", async () => {
    const supabase = createClient<Database>(
      "https://example.supabase.co",
      "test-publishable-key",
    );

    await expect(getAuthenticatedUser(supabase)).resolves.toBeNull();
  });
});
