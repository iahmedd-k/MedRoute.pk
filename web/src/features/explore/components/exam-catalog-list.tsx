import Link from "next/link";
import type { PublishedExam } from "../model";

interface ExamCatalogListProps {
  exams: PublishedExam[];
}

export function ExamCatalogList({ exams }: ExamCatalogListProps) {
  if (exams.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
        <h2 className="text-base font-semibold text-slate-950">
          No published exam pathways yet
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Exam and curriculum records appear here only after source verification and editorial
          review.
        </p>
      </div>
    );
  }

  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-2">
      {exams.map((exam) => (
        <li
          key={exam.id}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 p-5"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {exam.category}
              </span>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-900">
                {exam.studentLabel}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-slate-950">{exam.title}</h2>
            <p className="mt-1 text-xs text-slate-500">{exam.level}</p>
            <p className="mt-3 text-sm leading-6 text-slate-600">{exam.summary}</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>Version {exam.version}</span>
            <Link
              href={`/explore/${encodeURIComponent(exam.code)}`}
              className="font-semibold text-teal-800 hover:underline"
            >
              View pathway →
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
