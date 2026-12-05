"use client";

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
      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
        <h2 className="text-base font-semibold text-slate-950">
          No published sample papers yet
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Official sample papers, blueprints, and OSPE guides appear here after editorial and
          rights review.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filter by exam"
          value={examCode}
          onChange={(e) => setExamCode(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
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
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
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
            className="flex flex-col justify-between rounded-2xl border border-slate-200 p-5"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-500">
                  {paper.examCode} · {KIND_LABELS[paper.paperKind]}
                </span>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-medium text-teal-900">
                  {paper.studentLabel}
                </span>
              </div>
              <h2 className="mt-2 text-base font-semibold text-slate-950">{paper.title}</h2>
              {paper.yearLabel && (
                <p className="mt-1 text-xs text-slate-500">Session / Year: {paper.yearLabel}</p>
              )}
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <a
                href={paper.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-teal-800 hover:underline"
              >
                Open official / reviewed resource ↗
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
