import Link from "next/link";
import type { PlanProgressSummary } from "../model";

interface ProgressOverviewProps {
  planTitle: string;
  targetDate: string | null;
  progress: PlanProgressSummary;
}

export function ProgressOverview({
  planTitle,
  targetDate,
  progress,
}: ProgressOverviewProps) {
  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Active plan
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">{planTitle}</h2>
          </div>
          <p className="text-sm text-slate-600">
            {targetDate ? `Target date: ${targetDate}` : "No target date set"}
          </p>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm font-medium text-slate-700">
            <span>Overall completion</span>
            <span>{progress.completionPercent}%</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-800 transition-all"
              style={{ width: `${progress.completionPercent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {progress.totalCompletedMinutes} of {progress.totalPlannedMinutes} planned minutes
            completed
          </p>
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Completed
          </p>
          <p className="mt-1 text-2xl font-semibold text-teal-800">
            {progress.completedSessions}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Partial / Deferred
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-950">
            {progress.partialSessions + progress.deferredSessions}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Upcoming / Overdue
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-950">
            {progress.upcomingCount} / {progress.overdueCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active study days
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-950">
            {progress.activeStudyDays}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {progress.protectedDutyOrRestDays} duty/rest days protected
          </p>
        </div>
      </div>

      {progress.missedSessions + progress.partialSessions + progress.overdueCount > 0 && (
        <aside className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p>
            You have{" "}
            {progress.missedSessions + progress.partialSessions + progress.overdueCount}{" "}
            sessions that need attention or recovery.
          </p>
          <Link
            href="/dashboard"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Review in Planner
          </Link>
        </aside>
      )}
    </div>
  );
}
