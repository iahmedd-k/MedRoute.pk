import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  getStudentSourceLabel,
  governanceSourceTypeSchema,
} from "@/features/explore/model";
import { samplePaperSchema, type SamplePaper } from "../model";

/**
 * Server-only loader for published, non-unverified official sample papers,
 * blueprints, OSPE guides, and past-paper links.
 */
export async function listPublishedSamplePapers(
  supabase: SupabaseClient<Database>,
): Promise<SamplePaper[]> {
  const { data, error } = await supabase
    .from("sample_papers")
    .select("*")
    .eq("publication_status", "published")
    .neq("source_type", "unverified")
    .order("exam_code", { ascending: true })
    .order("created_at_ms", { ascending: false });

  if (error) {
    throw new Error(`Could not load sample papers: ${error.message}`);
  }

  return data.map((row) => {
    const sourceType = governanceSourceTypeSchema.parse(row.source_type);
    return samplePaperSchema.parse({
      id: row.id,
      examCode: row.exam_code,
      title: row.title,
      paperKind: row.paper_kind,
      sourceType,
      studentLabel: getStudentSourceLabel(sourceType),
      sourceUrl: row.source_url,
      yearLabel: row.year_label,
    });
  });
}
