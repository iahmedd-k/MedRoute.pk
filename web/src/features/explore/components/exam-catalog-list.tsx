import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { PublishedExam } from "../model";

interface ExamCatalogListProps {
  exams: PublishedExam[];
}

export function ExamCatalogList({ exams }: ExamCatalogListProps) {
  if (exams.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-white px-6 py-8">
        <h2 className="font-serif text-2xl text-ink">No published exam pathways yet</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-ink/65">
          Exam and curriculum records appear here only after source verification and editorial review.
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {exams.map((exam) => (
        <li key={exam.id}>
          <article className="flex h-full flex-col justify-between rounded-xl border border-line bg-white p-5 transition hover:border-pine/30">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-[0.16em] text-ink/45 uppercase">
                  {exam.category}
                </span>
                <span className="rounded-md border border-line bg-paper px-2 py-0.5 text-xs font-medium text-pine">
                  {exam.studentLabel}
                </span>
              </div>
              <h2 className="mt-3 font-serif text-2xl leading-tight text-ink">{exam.title}</h2>
              <p className="mt-1 text-xs text-ink/50">{exam.level}</p>
              <p className="mt-3 text-sm leading-6 text-ink/70">{exam.summary}</p>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink/50">
              <span>Version {exam.version}</span>
              <Link
                href={`/explore/${encodeURIComponent(exam.code)}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-pine"
              >
                View pathway
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
