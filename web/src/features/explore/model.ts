import { z } from "zod";

export const governanceSourceTypeSchema = z.enum([
  "official_primary",
  "official_mirror",
  "trusted_secondary",
  "admin_curated",
  "unverified",
]);

export const publicationStatusSchema = z.enum([
  "draft",
  "in_review",
  "published",
  "archived",
]);

export type GovernanceSourceType = z.infer<typeof governanceSourceTypeSchema>;
export type PublicationStatus = z.infer<typeof publicationStatusSchema>;

export const publishedExamSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  title: z.string(),
  category: z.string(),
  level: z.string(),
  summary: z.string(),
  sourceUrl: z.string().url(),
  sourceType: governanceSourceTypeSchema,
  studentLabel: z.string(),
  version: z.string(),
  effectiveDate: z.string().nullable(),
  reviewedBy: z.string().nullable(),
});

export const publishedTopicSchema = z.object({
  id: z.string().uuid(),
  topicCode: z.string(),
  title: z.string(),
  subjectName: z.string(),
  paper: z.string().nullable(),
  estimatedMinutes: z.number().int().nullable(),
  isHighYield: z.boolean(),
  sourceType: governanceSourceTypeSchema,
});

export const publishedUpdateSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  summary: z.string(),
  officialUrl: z.string().url(),
  publishedDate: z.string().nullable(),
});

export type PublishedExam = z.infer<typeof publishedExamSchema>;
export type PublishedTopic = z.infer<typeof publishedTopicSchema>;
export type PublishedUpdate = z.infer<typeof publishedUpdateSchema>;

/**
 * Map internal governance source_type to the student-facing label defined in
 * PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx.
 */
export function getStudentSourceLabel(sourceType: GovernanceSourceType): string {
  switch (sourceType) {
    case "official_primary":
      return "Official source";
    case "official_mirror":
      return "Official document - verification pending";
    case "trusted_secondary":
      return "General guidance";
    case "admin_curated":
      return "MedicalTrack reviewed";
    case "unverified":
      return "Not verified";
  }
}
