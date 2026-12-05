import Link from "next/link";
import type { PlannerAlert, StudyStreakSummary } from "../model";
import { EmailDigestButton } from "./email-digest-button";
import { QuietHoursPanel } from "./quiet-hours-panel";

interface AlertsPanelProps {
  planTitle: string;
  streak: StudyStreakSummary;
  alerts: PlannerAlert[];
}

const SEVERITY_STYLES: Record<PlannerAlert["severity"], string> = {
  high: "border-rose-200 bg-rose-50 text-rose-950",
  medium: "border-amber-200 bg-amber-50 text-amber-950",
  info: "border-slate-200 bg-slate-50 text-slate-900",
};

export function AlertsPanel({ planTitle, streak, alerts }: AlertsPanelProps) {
  return (
    <div className="mt-8 space-y-6">
      {/* Duty-safe streak summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-teal-900">
            Sustainable consistency
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-950">
            {streak.currentStreakDays} day(s)
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Protected across {streak.protectedDutyDays} duty/rest day(s) — never penalises clinical shifts
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Longest streak
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-950">
            {streak.longestStreakDays} day(s)
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active plan
          </p>
          <p className="mt-1 text-base font-semibold text-slate-950">{planTitle}</p>
        </div>
      </div>

      {/* Alerts list */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-950">
            Smart alerts ({alerts.length})
          </h2>
          <EmailDigestButton />
        </div>
        {alerts.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-sm font-medium text-slate-900">
              No burnout or schedule alerts right now
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Your workload fits your study slots and recovery windows.
            </p>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {alerts.map((alert) => (
              <li
                key={alert.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm ${SEVERITY_STYLES[alert.severity]}`}
              >
                <div className="max-w-xl">
                  <p className="font-semibold">{alert.title}</p>
                  <p className="mt-1 text-xs opacity-90">{alert.message}</p>
                </div>
                <Link
                  href={alert.actionHref}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  {alert.actionLabel}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <QuietHoursPanel />
    </div>
  );
}
