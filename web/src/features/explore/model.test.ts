import { describe, expect, it } from "vitest";
import { getStudentSourceLabel, publishedExamSchema } from "./model";

describe("explore governance model", () => {
  it("maps source types to required student-facing provenance labels", () => {
    expect(getStudentSourceLabel("official_primary")).toBe("Official source");
    expect(getStudentSourceLabel("trusted_secondary")).toBe("General guidance");
    expect(getStudentSourceLabel("admin_curated")).toBe("MedicalTrack reviewed");
    expect(getStudentSourceLabel("unverified")).toBe("Not verified");
  });

  it("validates published exam records with provenance fields", () => {
    const parsed = publishedExamSchema.parse({
      id: "11111111-1111-4111-8111-111111111111",
      code: "PK-FCPS-1",
      title: "FCPS Part-I",
      category: "Pakistan postgraduate",
      level: "Postgraduate entry examination",
      summary: "Entry examination before CPSP fellowship training.",
      sourceUrl: "https://www.cpsp.edu.pk/examination-guideline",
      sourceType: "official_primary",
      studentLabel: "Official source",
      version: "2026.1",
      effectiveDate: "2026-01-01",
      reviewedBy: "Medical Editorial Lead",
    });

    expect(parsed.code).toBe("PK-FCPS-1");
    expect(parsed.studentLabel).toBe("Official source");
  });
});
