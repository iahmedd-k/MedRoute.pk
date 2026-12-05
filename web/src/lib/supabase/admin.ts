import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getSupabasePublicConfiguration } from "./config";

/**
 * Server-only Supabase admin client using the service-role key.
 * Never import this file from client components or expose the key to browsers.
 */
export function createSupabaseAdminClient(): SupabaseClient<Database> {
  const { url } = getSupabasePublicConfiguration();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is required on the server for admin governance operations.",
    );
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
