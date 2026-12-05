"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { AvailabilityBlock, StudySession } from "../model";
import { evaluatePlanWorkload } from "../rules";
import { computeTodayProgress, selectNextFocusSession } from "../today";

interface TodayFocusPanelProps {
  planTitle: string;
  initialBlocks: AvailabilityBlock[];
  initialSessions: StudySession[];
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TodayFocusPanel({
  planTitle,
  initialBlocks,
  initialSessions,
}: TodayFocusPanelProps) {
  const [sessions, setSessions] = useState<StudySession[]>(initialSessions);
  const [nowMs] = useState(() => Date.now());

  const nextSession = useMemo(() => selectNextFocusSession(sessions), [sessions]);
  const todayProgress = useMemo(
    () => computeTodayProgress(sessions, nowMs),
    [sessions, nowMs],
  );
  const workload = useMemo(
    () => evaluatePlanWorkload(initialBlocks, sessions),
    [initialBlocks, sessions],
  );

  // Focus timer & sustainable-consistency check-in state
  const [energyLevel, setEnergyLevel] = useState<"low" | "steady" | "high" | null>(null);
  const [partialFollowUp, setPartialFollowUp] = useState<{
    planId: string;
    title: string;
    minutes: number;
  } | null>(null);
  const [creatingFollowUp, setCreatingFollowUp] = useState(false);
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!running) {
      return;
    }
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  async function saveSessionResult(
    session: StudySession,
    status: "completed" | "partial",
  ) {
    setError(null);
    setRunning(false);
    setSaving(true);

    const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const totalCompleted =
      status === "completed"
        ? session.plannedDurationMinutes
        : Math.min(
            session.plannedDurationMinutes,
            session.completedDurationMinutes + elapsedMinutes,
          );

    try {
      const response = await fetch(`/api/planner/sessions/${session.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          completedDurationMinutes: totalCompleted,
        }),
      });
      const payload = (await response.json()) as {
        session?: StudySession;
        error?: string;
      };
      if (!response.ok || !payload.session) {
        setError(payload.error ?? "Could not save session progress.");
        return;
      }
      setSessions((prev) =>
        prev.map((item) => (item.id === session.id ? payload.session! : item)),
      );
      setElapsedSeconds(0);
      if (status === "partial") {
        const remaining = Math.max(
          5,
          Math.min(30, session.plannedDurationMinutes - totalCompleted),
        );
        setPartialFollowUp({
          planId: session.planId,
          title: `${session.title} (follow-up)`,
          minutes: remaining,
        });
      } else {
        setPartialFollowUp(null);
      }
    } catch {
      setError("Network error while saving focus session.");
    } finally {
      setSaving(false);
    }
  }

  async function createFollowUpSession() {
    if (!partialFollowUp || creatingFollowUp) return;
    setError(null);
    setCreatingFollowUp(true);
    try {
      const response = await fetch("/api/planner/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: partialFollowUp.planId,
          title: partialFollowUp.title.slice(0, 120),
          plannedDurationMinutes: partialFollowUp.minutes,
        }),
      });
      const payload = (await response.json()) as {
        session?: StudySession;
        error?: string;
      };
      if (!response.ok || !payload.session) {
        setError(payload.error ?? "Could not schedule follow-up session.");
        return;
      }
      setSessions((prev) => [...prev, payload.session!]);
      setPartialFollowUp(null);
    } catch {
      setError("Network error while scheduling follow-up.");
    } finally {
      setCreatingFollowUp(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Today summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active plan
          </p>
          <p className="mt-1 text-base font-semibold text-slate-950">{planTitle}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Today&apos;s progress
          </p>
          <p className="mt-1 text-xl font-semibold text-teal-800">
            {todayProgress.completedMinutes} / {todayProgress.plannedMinutes} min
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Sessions remaining
          </p>
          <p className="mt-1 text-xl font-semibold text-slate-950">
            {todayProgress.remainingCount}
          </p>
        </div>
      </div>

      {/* Optional energy check-in & sustainable consistency */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Optional energy check-in · Sustainable consistency
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {energyLevel === "low"
                ? "Low energy today: aim for a short 15–20 min review or save partial progress without guilt."
                : energyLevel === "steady"
                  ? "Steady pace: stick to your planned slot and protect your rest window."
                  : energyLevel === "high"
                    ? "High focus: tackle a deeper topic while keeping your recovery boundary intact."
                    : "How is your energy right now? (Optional — helps pace today without streak pressure.)"}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {(["low", "steady", "high"] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setEnergyLevel((prev) => (prev === level ? null : level))}
                className={`rounded-lg border px-2.5 py-1 font-medium capitalize ${
                  energyLevel === level
                    ? "border-teal-700 bg-teal-50 text-teal-900"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </section>

      {partialFollowUp && (
        <aside className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm">
          <div>
            <p className="font-semibold text-teal-950">Partial progress saved</p>
            <p className="mt-0.5 text-xs text-teal-900">
              Add a gentle {partialFollowUp.minutes}-minute follow-up to finish &ldquo;
              {partialFollowUp.title}&rdquo; later?
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={creatingFollowUp}
              onClick={createFollowUpSession}
              className="rounded-lg bg-teal-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-900 disabled:opacity-50"
            >
              {creatingFollowUp ? "Adding..." : `Schedule ${partialFollowUp.minutes}m follow-up`}
            </button>
            <button
              type="button"
              onClick={() => setPartialFollowUp(null)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Not now
            </button>
          </div>
        </aside>
      )}

      {/* Non-blocking warnings */}
      {workload.warnings.length > 0 && (
        <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-semibold">Schedule heads-up</p>
          <p className="mt-1">{workload.warnings[0]!.message}</p>
        </aside>
      )}

      {/* Next focus session + timer */}
      {nextSession ? (
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
            Next study action
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">
            {nextSession.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Planned: {nextSession.plannedDurationMinutes} min · Completed so far:{" "}
            {nextSession.completedDurationMinutes} min
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <span
              aria-label="Focus timer"
              className="rounded-xl bg-white px-4 py-2 font-mono text-2xl font-semibold text-slate-950 shadow-xs"
            >
              {formatTimer(elapsedSeconds)}
            </span>

            <button
              type="button"
              disabled={saving}
              onClick={() => setRunning((prev) => !prev)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {running ? "Pause" : elapsedSeconds > 0 ? "Resume" : "Start focus"}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveSessionResult(nextSession, "partial")}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              Save partial
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveSessionResult(nextSession, "completed")}
              className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50"
            >
              Mark complete
            </button>
          </div>
          {error && <p className="mt-3 text-xs font-medium text-rose-700">{error}</p>}
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
          <h2 className="text-lg font-semibold text-slate-950">
            All active study sessions are complete
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Add new sessions or review your schedule in the planner.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Open planner
          </Link>
        </section>
      )}
    </div>
  );
}
