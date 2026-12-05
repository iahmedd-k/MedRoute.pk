"use client";

import { ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";
import {
  filterSamplePapers,
  type SamplePaper,
  type SamplePaperKind,
} from "../model";

interface PapersDirectoryProps {
  papers: SamplePaper[];
}

const KIND_LABELS: Record<SamplePaperKind, string> = {
  official_sample: "Official Sample",
  official_blueprint: "Blueprint / Outline",
  past_paper_link: "Past-Paper Reference",
  ospe_guide: "OSPE / Clinical Guide",
};

export function PapersDirectory({ papers }: PapersDirectoryProps) {
  const [examCode, setExamCode] = useState("ALL");
  const [paperKind, setPaperKind] = useState<SamplePaperKind | "all">("all");

  const examCodes = useMemo(
    () => Array.from(new Set(papers.map((p) => p.examCode))).sort(),
    [papers],
  );

  const visiblePapers = useMemo(
    () => filterSamplePapers(papers, examCode, paperKind),
    [papers, examCode, paperKind],
  );

  if (papers.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-white px-6 py-8">
        <h2 className="font-serif text-2xl text-ink">No published sample papers yet</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-ink/65">
          Official sample papers, blueprints, and OSPE guides appear here after editorial and
          rights review.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filter by exam"
          value={examCode}
          onChange={(e) => setExamCode(e.target.value)}
          className="rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
        >
          <option value="ALL">All exams</option>
          {examCodes.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by paper kind"
          value={paperKind}
          onChange={(e) => setPaperKind(e.target.value as SamplePaperKind | "all")}
          className="rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
        >
          <option value="all">All resource types</option>
          {Object.entries(KIND_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {visiblePapers.map((paper) => (
          <li
            key={paper.id}
            className="flex h-full flex-col justify-between rounded-xl border border-line bg-white p-5 transition hover:border-pine/30"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[10px] tracking-[0.14em] text-ink/45 uppercase">
                  {paper.examCode} · {KIND_LABELS[paper.paperKind]}
                </span>
                <span className="rounded-md border border-line bg-paper px-2 py-0.5 font-medium text-pine">
                  {paper.studentLabel}
                </span>
              </div>
              <h2 className="mt-3 font-serif text-2xl leading-tight text-ink">{paper.title}</h2>
              {paper.yearLabel && (
                <p className="mt-1 text-xs text-ink/50">Session / year: {paper.yearLabel}</p>
              )}
            </div>
            <div className="mt-5 border-t border-line pt-3">
              <a
                href={paper.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm font-semibold text-pine"
              >
                Open official source
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
