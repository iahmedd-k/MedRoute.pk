"use client";

import { useMemo, useState } from "react";
import type { AvailabilityBlock, StudySession } from "../model";
import { buildWeekCalendar } from "../calendar";

interface CalendarBoardProps {
  planTitle: string;
  blocks: AvailabilityBlock[];
  sessions: StudySession[];
}

const MS_PER_DAY = 86_400_000;
const MS_PER_WEEK = 7 * MS_PER_DAY;

function formatDayHeader(dayStartMs: number): string {
  return new Date(dayStartMs).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CalendarBoard({ planTitle, blocks, sessions }: CalendarBoardProps) {
  const [viewMode, setViewMode] = useState<"week" | "day">("week");
  const [todayMs] = useState(() => Date.now());
  const [anchorMs, setAnchorMs] = useState(todayMs);

  const week = useMemo(
    () => buildWeekCalendar(blocks, sessions, anchorMs),
    [blocks, sessions, anchorMs],
  );

  const anchorDateKey = new Date(anchorMs).toISOString().slice(0, 10);
  const visibleDays =
    viewMode === "week"
      ? week.days
      : week.days.filter((d) => d.dateKey === anchorDateKey);

  function shiftAnchor(direction: -1 | 1) {
    const delta = viewMode === "week" ? MS_PER_WEEK : MS_PER_DAY;
    setAnchorMs((prev) => prev + direction * delta);
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active plan
          </p>
          <p className="text-base font-semibold text-slate-950">{planTitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={`rounded-md px-2.5 py-1 font-medium ${
                viewMode === "week" ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              Week
            </button>
            <button
              type="button"
              onClick={() => setViewMode("day")}
              className={`rounded-md px-2.5 py-1 font-medium ${
                viewMode === "day" ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              Day
            </button>
          </div>
          <button
            type="button"
            onClick={() => shiftAnchor(-1)}
            className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => setAnchorMs(todayMs)}
            className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => shiftAnchor(1)}
            className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* Day / Week Grid */}
      <div
        className={
          viewMode === "week"
            ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-7"
            : "grid gap-3"
        }
      >
        {visibleDays.map((day) => (
          <section
            key={day.dateKey}
            className="min-h-40 rounded-2xl border border-slate-200 bg-slate-50/50 p-3"
          >
            <h2 className="border-b border-slate-200 pb-2 text-xs font-semibold text-slate-800">
              {formatDayHeader(day.dayStartMs)}
            </h2>
            <div className="mt-2 space-y-1.5 text-xs">
              {day.blocks.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-lg px-2 py-1.5 ${
                    b.kind === "study"
                      ? "bg-teal-50 text-teal-950 border border-teal-200"
                      : "bg-amber-50 text-amber-950 border border-amber-200"
                  }`}
                >
                  <p className="font-medium truncate">{b.title}</p>
                  <p className="opacity-80">
                    {formatTime(b.startsAtMs)}–{formatTime(b.endsAtMs)} ({b.kind})
                  </p>
                </div>
              ))}
              {day.sessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900"
                >
                  <p className="font-medium truncate">{s.title}</p>
                  <p className="text-slate-500">
                    {s.scheduledAtMs !== null ? formatTime(s.scheduledAtMs) : ""} ·{" "}
                    {s.plannedDurationMinutes}m ({s.status})
                  </p>
                </div>
              ))}
              {day.blocks.length === 0 && day.sessions.length === 0 && (
                <p className="text-slate-400">Open</p>
              )}
            </div>
          </section>
        ))}
      </div>

      {/* Unscheduled sessions */}
      {week.unscheduledSessions.length > 0 && (
        <section className="rounded-2xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-950">
            Unscheduled / deferred sessions ({week.unscheduledSessions.length})
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2 text-xs">
            {week.unscheduledSessions.map((s) => (
              <li
                key={s.id}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700"
              >
                {s.title} ({s.plannedDurationMinutes}m · {s.status})
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
