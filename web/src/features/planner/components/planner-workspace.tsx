"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { AvailabilityBlock, StudySession } from "../model";
import type { GeneratedPlanPreview } from "../generator";
import {
  SHIFT_PRESETS,
  type RepeatCadence,
  type ShiftPreset,
} from "../recurrence";
import {
  buildWeeklyReviewSummary,
  findSessionsNeedingRecovery,
  splitRecoveryWork,
  suggestRecoverySlots,
  summarizeRecoveryChoices,
  type RecoveryChoiceOutcome,
} from "../recovery";
import { evaluatePlanWorkload } from "../rules";

interface PlannerWorkspaceProps {
  planId: string;
  targetDate?: string | null;
  initialBlocks: AvailabilityBlock[];
  initialSessions: StudySession[];
}

const BLOCK_KIND_LABELS: Record<AvailabilityBlock["kind"], string> = {
  study: "Study slot",
  shift: "Hospital shift",
  class: "Class / lecture",
  rest: "Rest / recovery",
  busy: "Busy / personal",
};

const SESSION_STATUS_LABELS: Record<StudySession["status"], string> = {
  planned: "Planned",
  completed: "Completed",
  partial: "Partial",
  missed: "Missed",
  deferred: "Deferred",
};

function formatDateTime(ms: number | null): string {
  if (ms === null) {
    return "Unscheduled";
  }
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function defaultDateTimeLocal(offsetHours: number): string {
  const d = new Date(Date.now() + offsetHours * 3_600_000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PlannerWorkspace({
  planId,
  targetDate = null,
  initialBlocks,
  initialSessions,
}: PlannerWorkspaceProps) {
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>(initialBlocks);
  const [sessions, setSessions] = useState<StudySession[]>(initialSessions);

  // Availability block form state
  const [blockTitle, setBlockTitle] = useState("");
  const [blockKind, setBlockKind] = useState<AvailabilityBlock["kind"]>("study");
  const [blockMode, setBlockMode] = useState<"single" | "repeat">("single");
  const [blockPreset, setBlockPreset] = useState<ShiftPreset>("morning");
  const [repeatStartDate, setRepeatStartDate] = useState(() =>
    new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
  );
  const [repeatStartTime, setRepeatStartTime] = useState("08:00");
  const [repeatDurationMin, setRepeatDurationMin] = useState("360");
  const [repeatCadence, setRepeatCadence] = useState<RepeatCadence>("daily");
  const [repeatIntervalDays, setRepeatIntervalDays] = useState("2");
  const [repeatOccurrences, setRepeatOccurrences] = useState("3");
  const [blockStart, setBlockStart] = useState(() => defaultDateTimeLocal(1));
  const [blockEnd, setBlockEnd] = useState(() => defaultDateTimeLocal(3));
  const [blockError, setBlockError] = useState<string | null>(null);
  const [blockSubmitting, setBlockSubmitting] = useState(false);

  // Study session form state
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionStart, setSessionStart] = useState(() => defaultDateTimeLocal(1));
  const [sessionDuration, setSessionDuration] = useState("60");
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionSubmitting, setSessionSubmitting] = useState(false);

  // Session update state
  const [updatingSessionId, setUpdatingSessionId] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [nowMs] = useState(() => Date.now());

  // Auto-plan generator state
  const [topicsText, setTopicsText] = useState("");
  const [defaultTopicMinutes, setDefaultTopicMinutes] = useState("60");
  const [genPreview, setGenPreview] = useState<GeneratedPlanPreview | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const [genBusy, setGenBusy] = useState(false);
  const [privateTopicTitle, setPrivateTopicTitle] = useState("");
  const [privateTopicError, setPrivateTopicError] = useState<string | null>(null);
  const [privateTopicSaved, setPrivateTopicSaved] = useState(false);

  const summary = useMemo(
    () => evaluatePlanWorkload(blocks, sessions),
    [blocks, sessions],
  );
  const [recoveryChoices, setRecoveryChoices] = useState<RecoveryChoiceOutcome[]>([]);
  const [dismissedRecoveryIds, setDismissedRecoveryIds] = useState<string[]>([]);
  const [currentTargetDate, setCurrentTargetDate] = useState<string | null>(targetDate ?? null);
  const [extendingTarget, setExtendingTarget] = useState(false);

  const recoveryItems = useMemo(
    () =>
      findSessionsNeedingRecovery(blocks, sessions).filter(
        (item) => !dismissedRecoveryIds.includes(item.session.id),
      ),
    [blocks, sessions, dismissedRecoveryIds],
  );

  const weeklyReview = useMemo(
    () => buildWeeklyReviewSummary(sessions, nowMs),
    [sessions, nowMs],
  );

  const recoveryChoiceCounts = useMemo(
    () => summarizeRecoveryChoices(recoveryChoices),
    [recoveryChoices],
  );

  async function handleExtendTargetDate(days: number) {
    setUpdateError(null);
    setExtendingTarget(true);
    try {
      const baseMs = currentTargetDate
        ? Date.parse(`${currentTargetDate}T00:00:00Z`)
        : nowMs;
      const nextDate = new Date(baseMs + days * 86_400_000).toISOString().slice(0, 10);
      const response = await fetch(`/api/planner/plans/${planId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetDate: nextDate }),
      });
      const payload = (await response.json()) as {
        plan?: { targetDate: string | null };
        error?: string;
      };
      if (!response.ok || !payload.plan) {
        setUpdateError(payload.error ?? "Could not extend target date.");
        return;
      }
      setCurrentTargetDate(payload.plan.targetDate);
      setRecoveryChoices((prev) => [...prev, "edited"]);
    } catch {
      setUpdateError("Network error while extending target date.");
    } finally {
      setExtendingTarget(false);
    }
  }

  function handlePresetChange(nextPreset: ShiftPreset) {
    setBlockPreset(nextPreset);
    if (nextPreset !== "custom") {
      const cfg = SHIFT_PRESETS[nextPreset];
      setBlockKind(cfg.kind);
      setRepeatStartTime(cfg.startTime);
      setRepeatDurationMin(String(cfg.durationMinutes));
      if (!blockTitle.trim()) {
        setBlockTitle(cfg.label.split(" (")[0] ?? "");
      }
    }
  }

  async function handleAddBlock(event: FormEvent) {
    event.preventDefault();
    setBlockError(null);

    if (blockMode === "repeat") {
      setBlockSubmitting(true);
      try {
        const response = await fetch("/api/planner/blocks/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planId,
            title: blockTitle,
            kind: blockKind,
            preset: blockPreset,
            startDate: repeatStartDate,
            startTime: repeatStartTime,
            durationMinutes: Number.parseInt(repeatDurationMin, 10),
            cadence: repeatCadence,
            intervalDays: Number.parseInt(repeatIntervalDays, 10) || 2,
            occurrences: Number.parseInt(repeatOccurrences, 10),
          }),
        });
        const payload = (await response.json()) as {
          blocks?: AvailabilityBlock[];
          error?: string;
        };
        if (!response.ok || !payload.blocks) {
          setBlockError(payload.error ?? "Could not add recurring blocks.");
          return;
        }
        setBlocks((prev) =>
          [...prev, ...payload.blocks!].sort((a, b) => a.startsAtMs - b.startsAtMs),
        );
        setBlockTitle("");
      } catch {
        setBlockError("Network error while saving recurring blocks.");
      } finally {
        setBlockSubmitting(false);
      }
      return;
    }

    const startsAtMs = new Date(blockStart).getTime();
    const endsAtMs = new Date(blockEnd).getTime();
    if (!Number.isFinite(startsAtMs) || !Number.isFinite(endsAtMs)) {
      setBlockError("Enter valid start and end times.");
      return;
    }

    setBlockSubmitting(true);
    try {
      const response = await fetch("/api/planner/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          title: blockTitle,
          kind: blockKind,
          startsAtMs,
          endsAtMs,
        }),
      });
      const payload = (await response.json()) as { block?: AvailabilityBlock; error?: string };
      if (!response.ok || !payload.block) {
        setBlockError(payload.error ?? "Could not add availability block.");
        return;
      }
      setBlocks((prev) => [...prev, payload.block!].sort((a, b) => a.startsAtMs - b.startsAtMs));
      setBlockTitle("");
    } catch {
      setBlockError("Network error while saving availability block.");
    } finally {
      setBlockSubmitting(false);
    }
  }

  async function handleAddSession(event: FormEvent) {
    event.preventDefault();
    setSessionError(null);

    const plannedDurationMinutes = Number.parseInt(sessionDuration, 10);
    const scheduledAtMs = sessionStart.trim() ? new Date(sessionStart).getTime() : null;
    if (scheduledAtMs !== null && !Number.isFinite(scheduledAtMs)) {
      setSessionError("Enter a valid scheduled date/time or leave it blank.");
      return;
    }

    setSessionSubmitting(true);
    try {
      const response = await fetch("/api/planner/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          title: sessionTitle,
          scheduledAtMs,
          plannedDurationMinutes,
        }),
      });
      const payload = (await response.json()) as { session?: StudySession; error?: string };
      if (!response.ok || !payload.session) {
        setSessionError(payload.error ?? "Could not add study session.");
        return;
      }
      setSessions((prev) => [...prev, payload.session!]);
      setSessionTitle("");
    } catch {
      setSessionError("Network error while saving study session.");
    } finally {
      setSessionSubmitting(false);
    }
  }

  async function handleStatusChange(
    sessionId: string,
    patch: {
      status: StudySession["status"];
      scheduledAtMs?: number | null;
      plannedDurationMinutes?: number;
    },
  ) {
    setUpdateError(null);
    setUpdatingSessionId(sessionId);
    try {
      const response = await fetch(`/api/planner/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const payload = (await response.json()) as { session?: StudySession; error?: string };
      if (!response.ok || !payload.session) {
        setUpdateError(payload.error ?? "Could not update study session.");
        return;
      }
      setSessions((prev) =>
        prev.map((item) => (item.id === sessionId ? payload.session! : item)),
      );
    } catch {
      setUpdateError("Network error while updating study session.");
    } finally {
      setUpdatingSessionId(null);
    }
  }

  async function handleGeneratePlan(previewOnly: boolean) {
    setGenError(null);
    const dur = Number.parseInt(defaultTopicMinutes, 10) || 60;
    const topics = topicsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((title) => ({ title, durationMinutes: dur }));

    if (topics.length === 0) {
      setGenError("Enter at least one topic (one per line).");
      return;
    }

    setGenBusy(true);
    try {
      const response = await fetch("/api/planner/sessions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          topics,
          targetDate,
          previewOnly,
        }),
      });
      const payload = (await response.json()) as {
        preview?: GeneratedPlanPreview;
        sessions?: StudySession[];
        error?: string;
      };
      if (!response.ok || !payload.preview) {
        setGenError(payload.error ?? "Could not generate study sessions.");
        return;
      }
      if (previewOnly) {
        setGenPreview(payload.preview);
      } else {
        setSessions((prev) => [...prev, ...(payload.sessions ?? [])]);
        setGenPreview(null);
        setTopicsText("");
      }
    } catch {
      setGenError("Network error while generating study plan.");
    } finally {
      setGenBusy(false);
    }
  }

  async function handleSavePrivateTopic(event: FormEvent) {
    event.preventDefault(); setPrivateTopicError(null); setPrivateTopicSaved(false);
    try {
      const response = await fetch("/api/topics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planId, title: privateTopicTitle }) });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) { setPrivateTopicError(payload.error ?? "Could not save your private topic."); return; }
      setPrivateTopicTitle(""); setPrivateTopicSaved(true);
    } catch { setPrivateTopicError("Network error while saving your private topic."); }
  }

  return (
    <div className="mt-8 space-y-8">
      {/* Workload metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Study availability
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-950">
            {summary.totalStudyBlockMinutes} min
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active planned load
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-950">
            {summary.totalPlannedSessionMinutes} min
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Completed study
          </p>
          <p className="mt-1 text-2xl font-semibold text-teal-800">
            {summary.completedSessionMinutes} min ({summary.completedCount} done)
          </p>
        </div>
      </div>

      {/* Non-blocking workload & recovery warnings */}
      {summary.warnings.length > 0 && (
        <aside
          aria-label="Planner workload warnings"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <p className="font-semibold">Schedule heads-up (non-blocking)</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {summary.warnings.map((warning, idx) => (
              <li key={`${warning.code}-${warning.sessionId ?? idx}`}>{warning.message}</li>
            ))}
          </ul>
        </aside>
      )}

      {/* Weekly review & target adjustment */}
      <section
        aria-label="Weekly review"
        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-950">Weekly review</h3>
            <p className="mt-1 text-xs text-slate-600">{weeklyReview.recommendation}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {currentTargetDate && (
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200">
                Target: {currentTargetDate}
              </span>
            )}
            <button
              type="button"
              disabled={extendingTarget}
              onClick={() => handleExtendTargetDate(7)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              {extendingTarget ? "Extending..." : "Extend target (+7 days)"}
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4 text-xs">
          <div className="rounded-xl bg-white p-3 border border-slate-200">
            <p className="text-slate-500">Planned this week</p>
            <p className="mt-0.5 text-base font-semibold text-slate-950">
              {weeklyReview.plannedMinutes}m
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 border border-slate-200">
            <p className="text-slate-500">Completed</p>
            <p className="mt-0.5 text-base font-semibold text-teal-800">
              {weeklyReview.completedMinutes}m ({weeklyReview.completionRatePercent}%)
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 border border-slate-200">
            <p className="text-slate-500">Needs recovery</p>
            <p className="mt-0.5 text-base font-semibold text-amber-800">
              {weeklyReview.missedOrPartialMinutes}m
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 border border-slate-200">
            <p className="text-slate-500">Next week planned</p>
            <p className="mt-0.5 text-base font-semibold text-slate-950">
              {weeklyReview.upcomingWeekMinutes}m
            </p>
          </div>
        </div>
      </section>

      {/* Missed-work & conflict recovery panel */}
      {(recoveryItems.length > 0 || recoveryChoices.length > 0) && (
        <section
          aria-label="Sessions needing recovery"
          className="rounded-2xl border border-teal-200 bg-teal-50/60 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-950">
              Needs recovery ({recoveryItems.length})
            </h3>
            {recoveryChoices.length > 0 && (
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 border border-teal-200">
                Choices: {recoveryChoiceCounts.accepted} accepted · {recoveryChoiceCounts.edited} edited ·{" "}
                {recoveryChoiceCounts.dismissed} dismissed
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Missed, partial, or shift-conflicted sessions are never deleted. Move them to an open
            study slot or defer them until you are ready.
          </p>
          <ul className="mt-4 space-y-3">
            {recoveryItems.map((item) => {
              const slots = suggestRecoverySlots(
                blocks,
                sessions,
                item.remainingMinutes,
                nowMs,
                8,
                2,
              );
              const split = splitRecoveryWork(item.remainingMinutes, slots);
              const isBusy = updatingSessionId === item.session.id;
              return (
                <li
                  key={item.session.id}
                  className="rounded-xl border border-teal-100 bg-white p-3.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900">{item.session.title}</p>
                      <p className="text-xs text-slate-600">
                        {item.reasonLabel} · {item.remainingMinutes} min needed
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.session.status !== "deferred" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRecoveryChoices((prev) => [...prev, "edited"]);
                            handleStatusChange(item.session.id, {
                              status: "deferred",
                              scheduledAtMs: null,
                            });
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Defer
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRecoveryChoices((prev) => [...prev, "dismissed"]);
                          setDismissedRecoveryIds((prev) => [...prev, item.session.id]);
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {slots.length === 0 ? (
                      <span className="text-xs text-slate-500">
                        Add a future study availability block to see open recovery slots.
                      </span>
                    ) : (
                      <>
                      {slots.map((slot) => (
                        <button
                          key={`${item.session.id}-${slot.startsAtMs}`}
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRecoveryChoices((prev) => [...prev, "accepted"]);
                            handleStatusChange(item.session.id, {
                              status: "planned",
                              scheduledAtMs: slot.startsAtMs,
                              plannedDurationMinutes: item.remainingMinutes,
                            });
                          }}
                          className="rounded-lg bg-teal-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-teal-900 disabled:opacity-50"
                        >
                          Move to {slot.blockTitle} ({formatDateTime(slot.startsAtMs)})
                        </button>
                      ))
                      }
                      {item.remainingMinutes > 30 && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRecoveryChoices((prev) => [...prev, "edited"]);
                            handleStatusChange(item.session.id, {
                              status: "planned",
                              plannedDurationMinutes: 30,
                              scheduledAtMs: null,
                            });
                          }}
                          className="rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-50 disabled:opacity-50"
                        >
                          Reduce scope to 30 min
                        </button>
                      )}
                      {split.length > 1 && <span className="self-center text-xs text-slate-600">Spread available: {split.map((part) => `${part.plannedDurationMinutes}m ${part.blockTitle}`).join(" + ")}. Choose individual slots to keep control.</span>}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Forms grid */}
      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleAddBlock}
          className="rounded-2xl border border-slate-200 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-950">Add availability or shift</h3>
            <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setBlockMode("single")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  blockMode === "single" ? "bg-slate-900 text-white" : "text-slate-600"
                }`}
              >
                Single
              </button>
              <button
                type="button"
                onClick={() => setBlockMode("repeat")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  blockMode === "repeat" ? "bg-slate-900 text-white" : "text-slate-600"
                }`}
              >
                Repeat / Preset
              </button>
            </div>
          </div>
          {blockMode === "repeat" && (
            <div>
              <label htmlFor="block-preset" className="block text-xs font-medium text-slate-700">
                Shift preset
              </label>
              <select
                id="block-preset"
                value={blockPreset}
                onChange={(e) => handlePresetChange(e.target.value as ShiftPreset)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              >
                {Object.entries(SHIFT_PRESETS).map(([value, cfg]) => (
                  <option key={value} value={value}>
                    {cfg.label}
                  </option>
                ))}
                <option value="custom">Custom duration & time</option>
              </select>
            </div>
          )}
          <div>
            <label htmlFor="block-title" className="block text-xs font-medium text-slate-700">
              Label
            </label>
            <input
              id="block-title"
              type="text"
              required
              value={blockTitle}
              onChange={(e) => setBlockTitle(e.target.value)}
              placeholder="e.g. Evening study or Ward duty"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="block-kind" className="block text-xs font-medium text-slate-700">
              Block type
            </label>
            <select
              id="block-kind"
              value={blockKind}
              onChange={(e) => setBlockKind(e.target.value as AvailabilityBlock["kind"])}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            >
              {Object.entries(BLOCK_KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          {blockMode === "single" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="block-start" className="block text-xs font-medium text-slate-700">
                  Start
                </label>
                <input
                  id="block-start"
                  type="datetime-local"
                  required
                  value={blockStart}
                  onChange={(e) => setBlockStart(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="block-end" className="block text-xs font-medium text-slate-700">
                  End
                </label>
                <input
                  id="block-end"
                  type="datetime-local"
                  required
                  value={blockEnd}
                  onChange={(e) => setBlockEnd(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="repeat-date" className="block text-xs font-medium text-slate-700">
                    Start date
                  </label>
                  <input
                    id="repeat-date"
                    type="date"
                    required
                    value={repeatStartDate}
                    onChange={(e) => setRepeatStartDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="repeat-time" className="block text-xs font-medium text-slate-700">
                    Start time
                  </label>
                  <input
                    id="repeat-time"
                    type="time"
                    required
                    value={repeatStartTime}
                    onChange={(e) => setRepeatStartTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="repeat-dur" className="block text-xs font-medium text-slate-700">
                    Minutes
                  </label>
                  <input
                    id="repeat-dur"
                    type="number"
                    min={15}
                    max={1440}
                    required
                    value={repeatDurationMin}
                    onChange={(e) => setRepeatDurationMin(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="repeat-cadence" className="block text-xs font-medium text-slate-700">
                    Repeat
                  </label>
                  <select
                    id="repeat-cadence"
                    value={repeatCadence}
                    onChange={(e) => setRepeatCadence(e.target.value as RepeatCadence)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays (Mon–Fri)</option>
                    <option value="every_n_days">Every N days</option>
                  </select>
                </div>
                {repeatCadence === "every_n_days" && (
                  <div>
                    <label htmlFor="repeat-interval" className="block text-xs font-medium text-slate-700">
                      Every (days)
                    </label>
                    <input
                      id="repeat-interval"
                      type="number"
                      min={1}
                      max={14}
                      value={repeatIntervalDays}
                      onChange={(e) => setRepeatIntervalDays(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="repeat-count" className="block text-xs font-medium text-slate-700">
                    Occurrences
                  </label>
                  <input
                    id="repeat-count"
                    type="number"
                    min={1}
                    max={14}
                    required
                    value={repeatOccurrences}
                    onChange={(e) => setRepeatOccurrences(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>
            </div>
          )}
          {blockError && <p className="text-xs font-medium text-rose-700">{blockError}</p>}
          <button
            type="submit"
            disabled={blockSubmitting}
            className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {blockSubmitting ? "Saving..." : "Add block"}
          </button>
        </form>

        <form
          onSubmit={handleAddSession}
          className="rounded-2xl border border-slate-200 p-5 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-950">Add study session</h3>
          <div>
            <label htmlFor="session-title" className="block text-xs font-medium text-slate-700">
              Topic or task
            </label>
            <input
              id="session-title"
              type="text"
              required
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              placeholder="e.g. Brachial plexus & upper limb"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="session-start" className="block text-xs font-medium text-slate-700">
                Scheduled time (optional)
              </label>
              <input
                id="session-start"
                type="datetime-local"
                value={sessionStart}
                onChange={(e) => setSessionStart(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="session-duration" className="block text-xs font-medium text-slate-700">
                Duration (minutes)
              </label>
              <input
                id="session-duration"
                type="number"
                min={1}
                max={1440}
                required
                value={sessionDuration}
                onChange={(e) => setSessionDuration(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
              />
            </div>
          </div>
          {sessionError && <p className="text-xs font-medium text-rose-700">{sessionError}</p>}
          <button
            type="submit"
            disabled={sessionSubmitting}
            className="w-full rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50"
          >
            {sessionSubmitting ? "Saving..." : "Add study session"}
          </button>
        </form>
      </div>

      {/* Auto-generate study sessions */}
      <form onSubmit={handleSavePrivateTopic} className="rounded-2xl border border-slate-200 p-5">
        <h3 className="text-base font-semibold text-slate-950">Personal topic overlay</h3>
        <p className="mt-1 text-xs text-slate-600">Save a private topic for this plan. It never changes or claims to be official curriculum.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={privateTopicTitle} onChange={(event) => setPrivateTopicTitle(event.target.value)} maxLength={200} required placeholder="e.g. Renal physiology review" className="min-h-10 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"/><button className="rounded-lg border border-teal-700 px-3 py-2 text-sm font-medium text-teal-800 hover:bg-teal-50">Save private topic</button></div>
        {privateTopicError && <p role="alert" className="mt-2 text-xs font-medium text-rose-700">{privateTopicError}</p>}{privateTopicSaved && <p role="status" className="mt-2 text-xs font-medium text-teal-800">Private topic saved.</p>}
      </form>

      <section className="rounded-2xl border border-slate-200 p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-950">
            Generate study sessions into open slots
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Enter topics (one per line). Preview placement inside your study availability before
            saving.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="gen-topics" className="block text-xs font-medium text-slate-700">
              Topics (one per line)
            </label>
            <textarea
              id="gen-topics"
              rows={3}
              value={topicsText}
              onChange={(e) => setTopicsText(e.target.value)}
              placeholder={"Upper limb anatomy\nRenal physiology\nCell injury pathology"}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="gen-dur" className="block text-xs font-medium text-slate-700">
              Minutes per topic
            </label>
            <input
              id="gen-dur"
              type="number"
              min={15}
              max={480}
              value={defaultTopicMinutes}
              onChange={(e) => setDefaultTopicMinutes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                disabled={genBusy}
                onClick={() => handleGeneratePlan(true)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                Preview
              </button>
              <button
                type="button"
                disabled={genBusy}
                onClick={() => handleGeneratePlan(false)}
                className="flex-1 rounded-lg bg-teal-800 px-3 py-2 text-xs font-medium text-white hover:bg-teal-900 disabled:opacity-50"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
        {genError && <p className="text-xs font-medium text-rose-700">{genError}</p>}
        {genPreview && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
            <p className="font-semibold text-slate-900">
              Preview: {genPreview.plannedSessions.length} session(s) placed
              {genPreview.unscheduledTopics.length > 0
                ? `, ${genPreview.unscheduledTopics.length} unscheduled`
                : ""}
            </p>
            {genPreview.warnings.map((w, idx) => (
              <p key={idx} className="text-amber-800">
                {w}
              </p>
            ))}
            {genPreview.plannedSessions.length > 0 && (
              <ul className="space-y-1 text-slate-700">
                {genPreview.plannedSessions.map((s, idx) => (
                  <li key={`${s.title}-${idx}`}>
                    {s.title} — {formatDateTime(s.scheduledAtMs ?? null)} ({s.plannedDurationMinutes} min)
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Lists */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-950">
            Availability & shifts ({blocks.length})
          </h3>
          {blocks.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No availability or shift blocks added yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {blocks.map((block) => (
                <li
                  key={block.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{block.title}</p>
                    <p className="text-xs text-slate-500">
                      {BLOCK_KIND_LABELS[block.kind]} · {formatDateTime(block.startsAtMs)} –{" "}
                      {formatDateTime(block.endsAtMs)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-950">
            Study sessions ({sessions.length})
          </h3>
          {updateError && <p className="mt-2 text-xs font-medium text-rose-700">{updateError}</p>}
          {sessions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No study sessions added yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{session.title}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(session.scheduledAtMs)} · {session.plannedDurationMinutes} min
                      {session.completedDurationMinutes > 0
                        ? ` (${session.completedDurationMinutes} min done)`
                        : ""}
                    </p>
                  </div>
                  <select
                    aria-label={`Status for ${session.title}`}
                    value={session.status}
                    disabled={updatingSessionId === session.id}
                    onChange={(e) =>
                      handleStatusChange(session.id, {
                        status: e.target.value as StudySession["status"],
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                  >
                    {Object.entries(SESSION_STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
