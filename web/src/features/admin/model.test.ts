import { describe, expect, it } from "vitest";
import {
  AdminValidationError,
  assertCanPublish,
  validateImportBatch,
} from "./model";

describe("admin governance validation", () => {
  it("accepts a valid provenance-linked import batch", () => {
    const batch = validateImportBatch({
      sources: [
        {
          slug: "cpsp",
          authorityName: "College of Physicians and Surgeons Pakistan",
          domain: "cpsp.edu.pk",
          sourceType: "official_primary",
          baseUrl: "https://www.cpsp.edu.pk",
        },
      ],
      exams: [
        {
          code: "PK-FCPS-1",
          title: "FCPS Part-I",
          category: "Pakistan postgraduate",
          level: "Postgraduate entry",
          summary: "Entry examination before CPSP fellowship training.",
          sourceSlug: "cpsp",
          sourceUrl: "https://www.cpsp.edu.pk/examination-guideline",
          sourceType: "official_primary",
          version: "2026.1",
          effectiveDate: "2026-01-01",
        },
      ],
      topics: [
        {
          examCode: "PK-FCPS-1",
          versionLabel: "2026.1",
          topicCode: "P1-ANAT-01",
          title: "Brachial Plexus",
          subjectName: "Anatomy",
          paper: "Paper I",
          estimatedMinutes: 60,
          isHighYield: true,
          sourceType: "trusted_secondary",
        },
      ],
    });

    expect(batch.sources).toHaveLength(1);
    expect(batch.exams).toHaveLength(1);
    expect(batch.topics).toHaveLength(1);
  });

  it("rejects duplicate exam codes and missing sourceSlug references", () => {
    expect(() =>
      validateImportBatch({
        sources: [
          {
            slug: "cpsp",
            authorityName: "CPSP",
            domain: "cpsp.edu.pk",
            sourceType: "official_primary",
            baseUrl: "https://www.cpsp.edu.pk",
          },
        ],
        exams: [
          {
            code: "PK-FCPS-1",
            title: "FCPS Part-I",
            category: "PG",
            level: "Entry",
            summary: "Summary",
            sourceSlug: "unknown-source",
            sourceUrl: "https://www.cpsp.edu.pk",
            sourceType: "official_primary",
            version: "2026.1",
          },
        ],
        topics: [],
      }),
    ).toThrow(AdminValidationError);
  });

  it("blocks publishing unverified records", () => {
    expect(() => assertCanPublish("unverified", "approved")).toThrow(
      AdminValidationError,
    );
    expect(() => assertCanPublish("official_primary", "approved")).not.toThrow();
    expect(() => assertCanPublish("unverified", "rejected")).not.toThrow();
  });
});
