import { z } from "zod";
import { governanceSourceTypeSchema } from "../explore/model";

export const samplePaperKindSchema = z.enum([
  "official_sample",
  "official_blueprint",
  "past_paper_link",
  "ospe_guide",
]);

export const samplePaperSchema = z.object({
  id: z.string().uuid(),
  examCode: z.string(),
  title: z.string(),
  paperKind: samplePaperKindSchema,
  sourceType: governanceSourceTypeSchema,
  studentLabel: z.string(),
  sourceUrl: z.string().url(),
  yearLabel: z.string().nullable(),
});

export type SamplePaperKind = z.infer<typeof samplePaperKindSchema>;
export type SamplePaper = z.infer<typeof samplePaperSchema>;

/**
 * Pure filter for published sample papers, blueprints, and OSPE guides.
 */
export function filterSamplePapers(
  papers: readonly SamplePaper[],
  examCode: string,
  paperKind: SamplePaperKind | "all" = "all",
): SamplePaper[] {
  const codeFilter = examCode.trim().toUpperCase();
  return papers.filter((paper) => {
    if (paperKind !== "all" && paper.paperKind !== paperKind) {
      return false;
    }
    if (codeFilter && codeFilter !== "ALL" && paper.examCode.toUpperCase() !== codeFilter) {
      return false;
    }
    return true;
  });
}
