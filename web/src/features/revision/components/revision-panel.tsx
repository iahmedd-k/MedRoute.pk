"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { StudySession } from "@/features/planner/model";
import {
  deriveWeakTopicsAndReadiness,
  type RevisionItem,
  type SuggestedWeakTopic,
} from "../model";

interface RevisionPanelProps {
  planId: string;
  sessions: StudySession[];
  initialItems: RevisionItem[];
}

export function RevisionPanel({
  planId,
  sessions,
  initialItems,
}: RevisionPanelProps) {
  const [items, setItems] = useState<RevisionItem[]>(initialItems);
  const [title, setTitle] = useState("");
  const [confidence, setConfidence] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assessment = useMemo(
    () => deriveWeakTopicsAndReadiness(sessions, items),
    [sessions, items],
  );

  async function addRevisionItem(payload: {
    title: string;
    reason: RevisionItem["reason"];
    sourceSessionId?: string;
    confidenceRating?: number | null;
  }) {
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/revision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          ...payload,
        }),
      });
      const data = (await response.json()) as { item?: RevisionItem; error?: string };
      if (!response.ok || !data.item) {
        setError(data.error ?? "Could not add revision item.");
        return;
      }
      setItems((prev) => [data.item!, ...prev]);
    } catch {
      setError("Network error while saving revision item.");
    } finally {
      setBusy(false);
    }
  }

  async function handleManualAdd(event: FormEvent) {
    event.preventDefault();
    await addRevisionItem({
      title,
      reason: "low_confidence",
      confidenceRating: Number.parseInt(confidence, 10) || 2,
    });
    setTitle("");
  }

  async function handleAcceptSuggestion(suggestion: SuggestedWeakTopic) {
    await addRevisionItem({
      title: suggestion.title,
      reason: suggestion.reason,
      sourceSessionId: suggestion.sourceSessionId,
      confidenceRating: 2,
    });
  }

  async function handleStatusUpdate(id: string, status: RevisionItem["status"]) {
    setError(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/revision/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await response.json()) as { item?: RevisionItem; error?: string };
      if (!response.ok || !data.item) {
        setError(data.error ?? "Could not update revision item.");
        return;
      }
      setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
    } catch {
      setError("Network error while updating revision item.");
    } finally {
      setBusy(false);
    }
  }

  const activeItems = items.filter(
    (it) => it.status === "pending" || it.status === "scheduled",
  );

  return (
    <div className="mt-8 space-y-6 border-t border-slate-100 pt-8">
      {/* Readiness Score */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-teal-50/60 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-900">
            Personal Planning Signal (Not an Exam Guarantee)
          </p>
          <p className="mt-1 text-3xl font-semibold text-slate-950">
            {assessment.readinessScore} / 100
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Reflects your logged plan completion, weak-topic backlog, and completed revisions only — not an exam-pass probability.
          </p>
        </div>
        <div className="text-right text-xs text-slate-600">
          <p>{assessment.pendingRevisionCount} pending revision(s)</p>
          <p>{assessment.completedRevisionCount} revised</p>
        </div>
      </div>

      {/* Suggested weak topics from missed/partial sessions */}
      {assessment.suggestedWeakTopics.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <h3 className="text-sm font-semibold text-amber-950">
            Suggested weak topics from missed / partial sessions
          </h3>
          <ul className="mt-3 space-y-2">
            {assessment.suggestedWeakTopics.map((s) => (
              <li
                key={s.sourceSessionId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-medium text-slate-900">{s.title}</span>
                  <p className="text-xs text-slate-500">
                    Why this is suggested:{" "}
                    {s.reason === "missed_work"
                      ? "Missed study session"
                      : "Partially completed study session"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAcceptSuggestion(s)}
                  className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  Add to revision
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Manual weak-topic form + active queue */}
      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleManualAdd} className="rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-base font-semibold text-slate-950">Flag weak topic for revision</h3>
          <div>
            <label htmlFor="rev-title" className="block text-xs font-medium text-slate-700">
              Topic name
            </label>
            <input
              id="rev-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Autonomic pharmacology"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="rev-conf" className="block text-xs font-medium text-slate-700">
              Confidence (1 = weak, 5 = strong)
            </label>
            <select
              id="rev-conf"
              value={confidence}
              onChange={(e) => setConfidence(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            >
              <option value="1">1 — Very weak</option>
              <option value="2">2 — Needs review</option>
              <option value="3">3 — Moderate</option>
              <option value="4">4 — Good</option>
              <option value="5">5 — Strong</option>
            </select>
          </div>
          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50"
          >
            Add to revision queue
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-950">
            Revision queue ({activeItems.length})
          </h3>
          {activeItems.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No pending revision items.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {activeItems.map((it) => (
                <li
                  key={it.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{it.title}</p>
                    <p className="text-xs text-slate-500">
                      Why this is suggested:{" "}
                      {it.confidenceRating
                        ? `Self-rated confidence ${it.confidenceRating}/5`
                        : it.reason === "missed_work"
                          ? "Missed study session"
                          : it.reason === "partial_work"
                            ? "Partially completed study session"
                            : it.reason === "low_confidence"
                              ? "Low confidence rating"
                              : "Manually flagged for revision"}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusUpdate(it.id, "completed")}
                      className="rounded-md bg-teal-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-teal-900 disabled:opacity-50"
                    >
                      Revised
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusUpdate(it.id, "dismissed")}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-white disabled:opacity-50"
                    >
                      Dismiss
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
