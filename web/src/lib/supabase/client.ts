"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getSupabasePublicConfiguration } from "./config";

let browserClient: SupabaseClient<Database> | undefined;

export function createSupabaseBrowserClient(): SupabaseClient<Database> {
  if (!browserClient) {
    const configuration = getSupabasePublicConfiguration();
    browserClient = createBrowserClient<Database>(
      configuration.url,
      configuration.publishableKey,
    );
  }
  return browserClient;
}
