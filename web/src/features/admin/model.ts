import { z } from "zod";
import { dateOnlySchema } from "../planner/model";
import {
  governanceSourceTypeSchema,
  type GovernanceSourceType,
} from "../explore/model";

const httpUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid http(s) URL.")
  .refine(
    (u) => u.startsWith("https://") || u.startsWith("http://"),
    "URL must start with http:// or https://.",
  );

export const adminImportSourceSchema = z.object({
  slug: z.string().trim().min(2).max(80),
  authorityName: z.string().trim().min(2).max(160),
  domain: z.string().trim().min(3).max(120),
  sourceType: governanceSourceTypeSchema,
  baseUrl: httpUrlSchema,
});

export const adminImportExamSchema = z.object({
  code: z.string().trim().min(2).max(40),
  title: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  level: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(1),
  sourceSlug: z.string().trim().min(2).max(80),
  sourceUrl: httpUrlSchema,
  sourceType: governanceSourceTypeSchema,
  version: z.string().trim().min(1).max(40),
  effectiveDate: dateOnlySchema.nullable().optional(),
});

export const adminImportTopicSchema = z.object({
  examCode: z.string().trim().min(2).max(40),
  versionLabel: z.string().trim().min(1).max(60),
  topicCode: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(200),
  subjectName: z.string().trim().min(1).max(120),
  paper: z.string().trim().max(40).nullable().optional(),
  estimatedMinutes: z.number().int().min(5).max(1440).nullable().optional(),
  isHighYield: z.boolean().optional(),
  sourceType: governanceSourceTypeSchema,
});

export const adminImportBatchSchema = z.object({
  sources: z.array(adminImportSourceSchema).min(1).max(50),
  exams: z.array(adminImportExamSchema).max(50).default([]),
  topics: z.array(adminImportTopicSchema).max(500).default([]),
});

export const reviewActionSchema = z.enum(["approved", "rejected", "archived"]);
export const reviewEntityTypeSchema = z.enum([
  "source",
  "exam",
  "curriculum_version",
  "topic",
  "official_update",
]);

export const adminPublishInputSchema = z.object({
  entityType: reviewEntityTypeSchema,
  entityId: z.string().uuid(),
  action: reviewActionSchema,
  reviewerName: z.string().trim().min(2).max(120),
  notes: z.string().trim().max(500).optional(),
});

export type AdminImportBatch = z.infer<typeof adminImportBatchSchema>;
export type AdminPublishInput = z.infer<typeof adminPublishInputSchema>;

export class AdminValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminValidationError";
  }
}

/**
 * Validate cross-record uniqueness and source references before database write.
 */
export function validateImportBatch(raw: unknown): AdminImportBatch {
  const batch = adminImportBatchSchema.parse(raw);

  const sourceSlugs = new Set<string>();
  for (const s of batch.sources) {
    if (sourceSlugs.has(s.slug)) {
      throw new AdminValidationError(`Duplicate source slug "${s.slug}" in import batch.`);
    }
    sourceSlugs.add(s.slug);
  }

  const examCodes = new Set<string>();
  for (const e of batch.exams) {
    if (examCodes.has(e.code)) {
      throw new AdminValidationError(`Duplicate exam code "${e.code}" in import batch.`);
    }
    if (!sourceSlugs.has(e.sourceSlug)) {
      throw new AdminValidationError(
        `Exam "${e.code}" references unknown sourceSlug "${e.sourceSlug}".`,
      );
    }
    examCodes.add(e.code);
  }

  const topicKeys = new Set<string>();
  for (const t of batch.topics) {
    const key = `${t.examCode}|${t.versionLabel}|${t.topicCode}`;
    if (topicKeys.has(key)) {
      throw new AdminValidationError(
        `Duplicate topic "${t.topicCode}" for ${t.examCode} (${t.versionLabel}).`,
      );
    }
    if (!examCodes.has(t.examCode)) {
      throw new AdminValidationError(
        `Topic "${t.topicCode}" references examCode "${t.examCode}" not present in batch.`,
      );
    }
    topicKeys.add(key);
  }

  return batch;
}

/**
 * Prevent publishing any `unverified` record.
 */
export function assertCanPublish(
  sourceType: GovernanceSourceType | null,
  action: z.infer<typeof reviewActionSchema>,
): void {
  if (action === "approved" && sourceType === "unverified") {
    throw new AdminValidationError(
      "Unverified records cannot be approved for publication.",
    );
  }
}
