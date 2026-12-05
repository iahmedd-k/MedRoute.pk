"use client";

import { useState, type FormEvent } from "react";
import type { StudyAiAction } from "../model";

export interface StudyAiSelection {
  title: string;
  excerpt: string;
  action?: StudyAiAction;
  question?: string;
  nonce: number;
}

interface StudyAiPanelProps {
  planId?: string | null;
  initialTitle?: string;
  initialExcerpt?: string;
  selection?: StudyAiSelection | null;
}

const ACTION_LABELS: Record<StudyAiAction, string> = {
  explain: "Explain",
  summarize: "Summarize",
  quiz_me: "Quiz me (3 Qs)",
  convert_to_plan: "Convert to plan",
  search_selected_file: "Search selected file",
};

export function StudyAiPanel({
  planId = null,
  initialTitle = "",
  initialExcerpt = "",
  selection = null,
}: StudyAiPanelProps) {
  const [action, setAction] = useState<StudyAiAction>(selection?.action ?? "summarize");
  const [selectedTitle, setSelectedTitle] = useState(selection?.title ?? initialTitle);
  const [selectedExcerpt, setSelectedExcerpt] = useState(
    (selection?.excerpt ?? initialExcerpt).slice(0, 4000),
  );
  const [userQuestion, setUserQuestion] = useState(selection?.question ?? "");
  const [answer, setAnswer] = useState<string | null>(null);
  const [disclaimer, setDisclaimer] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingSession, setSavingSession] = useState(false);
  const [sessionSavedMessage, setSessionSavedMessage] = useState<string | null>(null);

  async function handleSaveSession() {
    if (!planId || !selectedTitle.trim()) return;
    setSavingSession(true);
    setSessionSavedMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/planner/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          title: selectedTitle.trim().slice(0, 120),
          plannedDurationMinutes: 45,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Could not save study session.");
        return;
      }
      setSessionSavedMessage("Added to your study planner backlog.");
    } catch {
      setError("Network error while saving study session.");
    } finally {
      setSavingSession(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setAnswer(null);
    setBusy(true);

    try {
      const response = await fetch("/api/study-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          selectedTitle,
          selectedExcerpt,
          userQuestion: userQuestion.trim() || undefined,
        }),
      });
      const payload = (await response.json()) as {
        answer?: string;
        disclaimer?: string;
        error?: string;
      };
      if (!response.ok || !payload.answer) {
        setError(payload.error ?? "Could not run Study AI.");
        return;
      }
      setAnswer(payload.answer);
      setDisclaimer(payload.disclaimer ?? null);
    } catch {
      setError("Network error while contacting Study AI.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-950">
          Selected-Context Study AI (Online-Only)
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Study support only — not clinical advice or an official eligibility ruling. Only the
          excerpt you paste or select below (max 4,000 chars) is sent; private files are never
          auto-indexed.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ai-title" className="block text-xs font-medium text-slate-700">
              Topic title
            </label>
            <input
              id="ai-title"
              type="text"
              required
              value={selectedTitle}
              onChange={(e) => setSelectedTitle(e.target.value)}
              placeholder="e.g. Brachial Plexus"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ai-action" className="block text-xs font-medium text-slate-700">
              Action
            </label>
            <select
              id="ai-action"
              value={action}
              onChange={(e) => setAction(e.target.value as StudyAiAction)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {Object.entries(ACTION_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="ai-excerpt" className="block text-xs font-medium text-slate-700">
            Selected study excerpt
          </label>
          <textarea
            id="ai-excerpt"
            rows={4}
            required
            maxLength={4000}
            value={selectedExcerpt}
            onChange={(e) => setSelectedExcerpt(e.target.value)}
            placeholder="Paste a short note or paragraph from your saved material..."
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="ai-question" className="block text-xs font-medium text-slate-700">
            {action === "search_selected_file"
              ? "Search query / question"
              : "Optional follow-up question"}
          </label>
          <input
            id="ai-question"
            type="text"
            maxLength={400}
            value={userQuestion}
            onChange={(e) => setUserQuestion(e.target.value)}
            placeholder={
              action === "search_selected_file"
                ? "e.g. What does this excerpt say about NKCC2?"
                : "e.g. What is the key clinical correlation?"
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50"
        >
          {busy ? "Thinking..." : `Run ${ACTION_LABELS[action]}`}
        </button>
      </form>

      {answer && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
          <p className="whitespace-pre-line leading-6">{answer}</p>
          {disclaimer && (
            <p className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-500">
              {disclaimer}
            </p>
          )}
          {planId && (
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={savingSession}
                onClick={handleSaveSession}
                className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-50"
              >
                {savingSession ? "Saving..." : "Save as study session (45m)"}
              </button>
              {sessionSavedMessage && (
                <span className="text-xs font-medium text-teal-800">
                  {sessionSavedMessage}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
