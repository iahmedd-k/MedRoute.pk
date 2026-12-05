import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  publishedUpdateSchema,
  type PublishedUpdate,
} from "@/features/explore/model";

/**
 * Server-only loader for published official updates across all exams.
 */
export async function listPublishedOfficialUpdates(
  supabase: SupabaseClient<Database>,
  limit = 20,
): Promise<PublishedUpdate[]> {
  const { data, error } = await supabase
    .from("official_updates")
    .select("*")
    .eq("publication_status", "published")
    .order("published_date", { ascending: false, nullsFirst: false })
    .order("created_at_ms", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Could not load official updates: ${error.message}`);
  }

  return data.map((row) =>
    publishedUpdateSchema.parse({
      id: row.id,
      title: row.title,
      summary: row.summary,
      officialUrl: row.official_url,
      publishedDate: row.published_date,
    }),
  );
}
