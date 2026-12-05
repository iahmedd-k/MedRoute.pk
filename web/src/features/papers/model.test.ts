import { describe, expect, it } from "vitest";
import { filterSamplePapers, type SamplePaper } from "./model";

const PAPERS: SamplePaper[] = [
  {
    id: "88888888-8888-4888-8888-888888888801",
    examCode: "INT-USMLE-1",
    title: "USMLE Step 1 Official Sample Test Questions",
    paperKind: "official_sample",
    sourceType: "official_primary",
    studentLabel: "Official source",
    sourceUrl: "https://www.usmle.org/exam-resources/step-1-materials",
    yearLabel: "2026",
  },
  {
    id: "88888888-8888-4888-8888-888888888802",
    examCode: "PK-MBBS-PROF",
    title: "UHS MBBS OSPE Part 1 Guide",
    paperKind: "ospe_guide",
    sourceType: "official_primary",
    studentLabel: "Official source",
    sourceUrl: "https://www.uhs.edu.pk/downloads.php",
    yearLabel: null,
  },
];

describe("sample papers directory filtering", () => {
  it("filters by examCode and paperKind", () => {
    expect(filterSamplePapers(PAPERS, "ALL", "all")).toHaveLength(2);
    expect(filterSamplePapers(PAPERS, "INT-USMLE-1", "all")).toHaveLength(1);
    expect(filterSamplePapers(PAPERS, "", "ospe_guide")).toHaveLength(1);
    expect(filterSamplePapers(PAPERS, "PK-FCPS-1", "all")).toHaveLength(0);
  });
});
