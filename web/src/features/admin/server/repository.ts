import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { governanceSourceTypeSchema } from "@/features/explore/model";
import {
  AdminValidationError,
  adminPublishInputSchema,
  assertCanPublish,
  validateImportBatch,
  type AdminImportBatch,
  type AdminPublishInput,
} from "../model";

type AdminClient = SupabaseClient<Database>;

export class AdminEntityNotFoundError extends Error {
  constructor(entityType: string, entityId: string) {
    super(`${entityType} "${entityId}" was not found.`);
    this.name = "AdminEntityNotFoundError";
  }
}

/**
 * Check whether the authenticated user's email is in the server-only
 * `ADMIN_EMAILS` allowlist. Fails closed if `ADMIN_EMAILS` is unset.
 */
export function isAdminEmail(email: string | undefined | null): boolean {
  if (!email) {
    return false;
  }
  const raw = process.env.ADMIN_EMAILS ?? "";
  const allowed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

/**
 * Import validated sources, exams, curriculum versions, and topics as `draft`
 * records. Never auto-publishes imported items.
 */
export async function importDraftGovernanceBatch(
  admin: AdminClient,
  rawBatch: unknown,
): Promise<{ sourcesCount: number; examsCount: number; topicsCount: number }> {
  const batch: AdminImportBatch = validateImportBatch(rawBatch);
  const now = Date.now();

  const sourceIdBySlug = new Map<string, string>();
  for (const s of batch.sources) {
    const { data, error } = await admin
      .from("sources")
      .upsert(
        {
          slug: s.slug,
          authority_name: s.authorityName,
          domain: s.domain,
          source_type: s.sourceType,
          base_url: s.baseUrl,
          publication_status: "draft",
          created_at_ms: now,
          updated_at_ms: now,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();

    if (error) {
      throw new Error(`Could not import source "${s.slug}": ${error.message}`);
    }
    sourceIdBySlug.set(s.slug, data.id);
  }

  const examIdByCode = new Map<string, string>();
  const examMetaByCode = new Map<string, { sourceId: string; sourceUrl: string }>();
  for (const e of batch.exams) {
    const sourceId = sourceIdBySlug.get(e.sourceSlug);
    if (!sourceId) {
      throw new AdminValidationError(`Missing source "${e.sourceSlug}".`);
    }

    const { data, error } = await admin
      .from("exams")
      .upsert(
        {
          code: e.code,
          title: e.title,
          category: e.category,
          level: e.level,
          summary: e.summary,
          source_id: sourceId,
          source_url: e.sourceUrl,
          source_type: e.sourceType,
          publication_status: "draft",
          version: e.version,
          effective_date: e.effectiveDate ?? null,
          created_at_ms: now,
          updated_at_ms: now,
        },
        { onConflict: "code" },
      )
      .select("id")
      .single();

    if (error) {
      throw new Error(`Could not import exam "${e.code}": ${error.message}`);
    }
    examIdByCode.set(e.code, data.id);
    examMetaByCode.set(e.code, { sourceId, sourceUrl: e.sourceUrl });
  }

  const versionIdByKey = new Map<string, string>();
  for (const t of batch.topics) {
    const key = `${t.examCode}|${t.versionLabel}`;
    let versionId = versionIdByKey.get(key);

    if (!versionId) {
      const examId = examIdByCode.get(t.examCode);
      const examMeta = examMetaByCode.get(t.examCode);
      if (!examId || !examMeta) {
        throw new AdminValidationError(`Missing exam "${t.examCode}" for topic "${t.topicCode}".`);
      }

      const { data: verData, error: verError } = await admin
        .from("curriculum_versions")
        .upsert(
          {
            exam_id: examId,
            version_label: t.versionLabel,
            source_id: examMeta.sourceId,
            source_url: examMeta.sourceUrl,
            publication_status: "draft",
            created_at_ms: now,
            updated_at_ms: now,
          },
          { onConflict: "exam_id,version_label" },
        )
        .select("id")
        .single();

      if (verError) {
        throw new Error(`Could not import curriculum version "${t.versionLabel}": ${verError.message}`);
      }
      versionId = verData.id;
      versionIdByKey.set(key, versionId);
    }

    const { error: topicError } = await admin.from("topics").upsert(
      {
        curriculum_version_id: versionId,
        topic_code: t.topicCode,
        title: t.title,
        subject_name: t.subjectName,
        paper: t.paper ?? null,
        estimated_minutes: t.estimatedMinutes ?? null,
        is_high_yield: t.isHighYield ?? false,
        source_type: t.sourceType,
        publication_status: "draft",
        created_at_ms: now,
        updated_at_ms: now,
      },
      { onConflict: "curriculum_version_id,topic_code" },
    );

    if (topicError) {
      throw new Error(`Could not import topic "${t.topicCode}": ${topicError.message}`);
    }
  }

  return {
    sourcesCount: batch.sources.length,
    examsCount: batch.exams.length,
    topicsCount: batch.topics.length,
  };
}

const TABLE_BY_ENTITY = {
  source: "sources",
  exam: "exams",
  curriculum_version: "curriculum_versions",
  topic: "topics",
  official_update: "official_updates",
} as const;

async function updateEntityStatus(
  admin: AdminClient,
  entityType: AdminPublishInput["entityType"],
  entityId: string,
  nextStatus: string,
  reviewerName: string,
  now: number,
): Promise<string | null> {
  switch (entityType) {
    case "source": {
      const { error } = await admin
        .from("sources")
        .update({
          publication_status: nextStatus,
          reviewed_by: reviewerName,
          reviewed_at_ms: now,
          updated_at_ms: now,
        })
        .eq("id", entityId);
      return error?.message ?? null;
    }
    case "exam": {
      const { error } = await admin
        .from("exams")
        .update({
          publication_status: nextStatus,
          reviewed_by: reviewerName,
          reviewed_at_ms: now,
          updated_at_ms: now,
        })
        .eq("id", entityId);
      return error?.message ?? null;
    }
    case "curriculum_version": {
      const { error } = await admin
        .from("curriculum_versions")
        .update({
          publication_status: nextStatus,
          reviewed_by: reviewerName,
          reviewed_at_ms: now,
          updated_at_ms: now,
        })
        .eq("id", entityId);
      return error?.message ?? null;
    }
    case "topic": {
      const { error } = await admin
        .from("topics")
        .update({
          publication_status: nextStatus,
          updated_at_ms: now,
        })
        .eq("id", entityId);
      return error?.message ?? null;
    }
    case "official_update": {
      const { error } = await admin
        .from("official_updates")
        .update({
          publication_status: nextStatus,
          reviewed_by: reviewerName,
          reviewed_at_ms: now,
        })
        .eq("id", entityId);
      return error?.message ?? null;
    }
  }
}

/**
 * Transition an entity's publication_status and write an audit row in
 * `publication_reviews`. Blocks publishing `unverified` records.
 */
export async function reviewAndPublishEntity(
  admin: AdminClient,
  rawInput: unknown,
): Promise<{ entityId: string; publicationStatus: string }> {
  const input: AdminPublishInput = adminPublishInputSchema.parse(rawInput);
  const tableName = TABLE_BY_ENTITY[input.entityType];

  const { data: existing, error: loadError } = await admin
    .from(tableName)
    .select("*")
    .eq("id", input.entityId)
    .maybeSingle();

  if (loadError) {
    throw new Error(`Could not load ${input.entityType}: ${loadError.message}`);
  }
  if (!existing) {
    throw new AdminEntityNotFoundError(input.entityType, input.entityId);
  }

  if ("source_type" in existing && typeof existing.source_type === "string") {
    assertCanPublish(governanceSourceTypeSchema.parse(existing.source_type), input.action);
  }

  const nextStatus =
    input.action === "approved"
      ? "published"
      : input.action === "rejected"
        ? "draft"
        : "archived";

  const now = Date.now();
  const updateErrorMessage = await updateEntityStatus(
    admin,
    input.entityType,
    input.entityId,
    nextStatus,
    input.reviewerName,
    now,
  );

  if (updateErrorMessage) {
    throw new Error(`Could not update ${input.entityType}: ${updateErrorMessage}`);
  }

  const { error: auditError } = await admin.from("publication_reviews").insert({
    entity_type: input.entityType,
    entity_id: input.entityId,
    action: input.action,
    reviewer_name: input.reviewerName,
    notes: input.notes ?? null,
    created_at_ms: now,
  });

  if (auditError) {
    throw new Error(`Could not write publication audit log: ${auditError.message}`);
  }

  return { entityId: input.entityId, publicationStatus: nextStatus };
}

export interface AdminQueueRecord {
  id: string;
  entityType: "source" | "exam";
  title: string;
  subtitle: string;
  sourceType: string;
  publicationStatus: string;
  sourceUrl: string;
  reviewedBy: string | null;
}

/**
 * Load all sources and exams (draft, in_review, published, archived) for the
 * server-authenticated admin review dashboard.
 */
export async function listAdminGovernanceQueue(
  admin: AdminClient,
): Promise<AdminQueueRecord[]> {
  const [{ data: sources, error: srcErr }, { data: exams, error: examErr }] =
    await Promise.all([
      admin.from("sources").select("*").order("updated_at_ms", { ascending: false }),
      admin.from("exams").select("*").order("updated_at_ms", { ascending: false }),
    ]);

  if (srcErr) {
    throw new Error(`Could not load sources: ${srcErr.message}`);
  }
  if (examErr) {
    throw new Error(`Could not load exams: ${examErr.message}`);
  }

  const records: AdminQueueRecord[] = [];
  for (const s of sources) {
    records.push({
      id: s.id,
      entityType: "source",
      title: s.authority_name,
      subtitle: `${s.slug} · ${s.domain}`,
      sourceType: s.source_type,
      publicationStatus: s.publication_status,
      sourceUrl: s.base_url,
      reviewedBy: s.reviewed_by,
    });
  }
  for (const e of exams) {
    records.push({
      id: e.id,
      entityType: "exam",
      title: `${e.title} (${e.code})`,
      subtitle: `${e.category} · v${e.version}`,
      sourceType: e.source_type,
      publicationStatus: e.publication_status,
      sourceUrl: e.source_url,
      reviewedBy: e.reviewed_by,
    });
  }

  return records;
}
