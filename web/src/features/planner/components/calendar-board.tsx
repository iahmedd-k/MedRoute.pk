"use client";

import { useMemo, useState } from "react";
import type { AvailabilityBlock, StudySession } from "../model";
import {
  buildMonthCalendar,
  buildWeekCalendar,
  shiftMonthAnchorMs,
} from "../calendar";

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

function formatMonthTitle(monthStartMs: number): string {
  return new Date(monthStartMs).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarBoard({ planTitle, blocks, sessions }: CalendarBoardProps) {
  const [viewMode, setViewMode] = useState<"month" | "week" | "day">("week");
  const [todayMs] = useState(() => Date.now());
  const [anchorMs, setAnchorMs] = useState(todayMs);

  const week = useMemo(
    () => buildWeekCalendar(blocks, sessions, anchorMs),
    [blocks, sessions, anchorMs],
  );

  const month = useMemo(
    () => buildMonthCalendar(blocks, sessions, anchorMs),
    [blocks, sessions, anchorMs],
  );

  const anchorDateKey = new Date(anchorMs).toISOString().slice(0, 10);
  const visibleDays =
    viewMode === "week"
      ? week.days
      : week.days.filter((d) => d.dateKey === anchorDateKey);

  function shiftAnchor(direction: -1 | 1) {
    if (viewMode === "month") {
      setAnchorMs((prev) => shiftMonthAnchorMs(prev, direction));
      return;
    }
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
          <p className="text-base font-semibold text-slate-950">
            {planTitle}
            {viewMode === "month" ? ` · ${formatMonthTitle(month.monthStartMs)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`rounded-md px-2.5 py-1 font-medium ${
                viewMode === "month" ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              Month
            </button>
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

      {/* Month Grid vs Day / Week Grid */}
      {viewMode === "month" ? (
        <div className="space-y-2">
          <div className="hidden grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500 lg:grid">
            {WEEKDAY_HEADERS.map((label) => (
              <div key={label}>{label}</div>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
            {month.days.map((day) => {
              const dayNum = new Date(day.dayStartMs).getUTCDate();
              return (
                <section
                  key={day.dateKey}
                  className={`min-h-28 rounded-2xl border p-2.5 text-xs ${
                    day.inCurrentMonth
                      ? "border-slate-200 bg-white"
                      : "border-slate-100 bg-slate-50/60 opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAnchorMs(day.dayStartMs);
                        setViewMode("day");
                      }}
                      className="font-semibold text-slate-800 hover:text-teal-800 hover:underline"
                    >
                      {dayNum}
                    </button>
                    <span className="text-[11px] text-slate-400">
                      {day.blocks.length + day.sessions.length > 0
                        ? `${day.blocks.length + day.sessions.length} items`
                        : ""}
                    </span>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {day.blocks.slice(0, 2).map((b) => (
                      <div
                        key={b.id}
                        className={`truncate rounded px-1.5 py-0.5 text-[11px] font-medium ${
                          b.kind === "study"
                            ? "bg-teal-50 text-teal-900"
                            : "bg-amber-50 text-amber-900"
                        }`}
                      >
                        {b.title}
                      </div>
                    ))}
                    {day.sessions.slice(0, 2).map((s) => (
                      <div
                        key={s.id}
                        className="truncate rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-800"
                      >
                        {s.title}
                      </div>
                    ))}
                    {day.blocks.length + day.sessions.length > 4 && (
                      <p className="text-[11px] text-slate-500">
                        +{day.blocks.length + day.sessions.length - 4} more
                      </p>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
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
      )}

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
