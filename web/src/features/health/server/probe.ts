import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

/**
 * Minimal non-sensitive database health probe. Queries only public governance
 * metadata (`sources`) and never reads or logs user-owned records.
 */
export async function checkDatabaseHealth(
  supabase: SupabaseClient<Database>,
): Promise<boolean> {
  const { error } = await supabase.from("sources").select("id").limit(1);
  return !error;
}
