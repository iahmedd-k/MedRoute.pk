import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  getStudentSourceLabel,
  governanceSourceTypeSchema,
  publishedExamSchema,
  publishedTopicSchema,
  publishedUpdateSchema,
  type PublishedExam,
  type PublishedTopic,
  type PublishedUpdate,
} from "../model";

type ExploreClient = SupabaseClient<Database>;
type ExamRow = Database["public"]["Tables"]["exams"]["Row"];

function mapPublishedExam(row: ExamRow): PublishedExam {
  const sourceType = governanceSourceTypeSchema.parse(row.source_type);
  return publishedExamSchema.parse({
    id: row.id,
    code: row.code,
    title: row.title,
    category: row.category,
    level: row.level,
    summary: row.summary,
    sourceUrl: row.source_url,
    sourceType,
    studentLabel: getStudentSourceLabel(sourceType),
    version: row.version,
    effectiveDate: row.effective_date,
    reviewedBy: row.reviewed_by,
  });
}

/**
 * List only published, non-unverified exams for public Explore pages.
 */
export async function listPublishedExams(
  supabase: ExploreClient,
): Promise<PublishedExam[]> {
  const { data, error } = await supabase
    .from("exams")
    .select("*")
    .eq("publication_status", "published")
    .neq("source_type", "unverified")
    .order("category", { ascending: true })
    .order("title", { ascending: true });

  if (error) {
    throw new Error(`Could not load published exams: ${error.message}`);
  }
  return data.map(mapPublishedExam);
}

export interface PublishedExamDetail {
  exam: PublishedExam;
  topics: PublishedTopic[];
  updates: PublishedUpdate[];
}

/**
 * Load a single published exam by code along with its published curriculum
 * topics and official updates. Returns null if not published or not found.
 */
export async function getPublishedExamDetail(
  supabase: ExploreClient,
  examCode: string,
): Promise<PublishedExamDetail | null> {
  const { data: examRow, error: examError } = await supabase
    .from("exams")
    .select("*")
    .eq("code", examCode)
    .eq("publication_status", "published")
    .neq("source_type", "unverified")
    .maybeSingle();

  if (examError) {
    throw new Error(`Could not load exam "${examCode}": ${examError.message}`);
  }
  if (!examRow) {
    return null;
  }

  const exam = mapPublishedExam(examRow);

  const { data: versions, error: verError } = await supabase
    .from("curriculum_versions")
    .select("id")
    .eq("exam_id", exam.id)
    .eq("publication_status", "published")
    .order("created_at_ms", { ascending: false })
    .limit(1);

  if (verError) {
    throw new Error(`Could not load curriculum version: ${verError.message}`);
  }

  let topics: PublishedTopic[] = [];
  const latestVersionId = versions[0]?.id;
  if (latestVersionId) {
    const { data: topicRows, error: topicError } = await supabase
      .from("topics")
      .select("*")
      .eq("curriculum_version_id", latestVersionId)
      .eq("publication_status", "published")
      .neq("source_type", "unverified")
      .order("subject_name", { ascending: true })
      .order("topic_code", { ascending: true });

    if (topicError) {
      throw new Error(`Could not load topics: ${topicError.message}`);
    }

    topics = topicRows.map((row) =>
      publishedTopicSchema.parse({
        id: row.id,
        topicCode: row.topic_code,
        title: row.title,
        subjectName: row.subject_name,
        paper: row.paper,
        estimatedMinutes: row.estimated_minutes,
        isHighYield: row.is_high_yield,
        sourceType: governanceSourceTypeSchema.parse(row.source_type),
      }),
    );
  }

  const { data: updateRows, error: updateError } = await supabase
    .from("official_updates")
    .select("*")
    .eq("exam_id", exam.id)
    .eq("publication_status", "published")
    .order("published_date", { ascending: false, nullsFirst: false })
    .limit(10);

  if (updateError) {
    throw new Error(`Could not load official updates: ${updateError.message}`);
  }

  const updates = updateRows.map((row) =>
    publishedUpdateSchema.parse({
      id: row.id,
      title: row.title,
      summary: row.summary,
      officialUrl: row.official_url,
      publishedDate: row.published_date,
    }),
  );

  return { exam, topics, updates };
}
