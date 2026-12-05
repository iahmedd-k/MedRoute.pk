"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { practiceModeSchema, type PracticeAttempt, type PracticeMode } from "../model";

export function PracticeWorkspace() {
  const router = useRouter();
  const [count, setCount] = useState(10);
  const [minutes, setMinutes] = useState(30);
  const [mode, setMode] = useState<PracticeMode>("timed");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validCount = Number.isInteger(count) && count >= 1 && count <= 100;
  const validDuration = Number.isInteger(minutes) && minutes >= 1 && minutes <= 360;

  async function start() {
    setError(null);
    setStarting(true);
    try {
      const response = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          questionCount: count,
          durationMinutes: mode === "timed" ? minutes : null,
        }),
      });
      const payload = (await response.json()) as { attempt?: PracticeAttempt; error?: string };
      if (!response.ok || !payload.attempt) {
        setError(payload.error ?? "Could not start practice attempt.");
        return;
      }

      router.push(`/flashcards?attemptId=${encodeURIComponent(payload.attempt.id)}`);
    } catch {
      setError("Network error while starting practice. Check your connection and try again.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 p-6">
      <h2 className="text-xl font-semibold text-slate-950">Choose your practice</h2>
      <p className="mt-2 text-sm text-slate-600">
        Start a reviewed MCQ attempt. Your questions will open one at a time in the MCQ cards view.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <label className="text-sm text-slate-700">
          Mode
          <select
            value={mode}
            onChange={(event) => {
              const parsed = practiceModeSchema.safeParse(event.currentTarget.value);
              if (parsed.success) setMode(parsed.data);
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-slate-900"
          >
            <option value="timed">Timed · answers after submit</option>
            <option value="practice">Practice · feedback after each answer</option>
            <option value="review">Review · feedback after each answer</option>
          </select>
        </label>

        <label className="text-sm text-slate-700">
          Questions
          <input
            type="number"
            min="1"
            max="100"
            value={count}
            onChange={(event) => setCount(Number(event.currentTarget.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-slate-900"
          />
        </label>

        {mode === "timed" && (
          <label className="text-sm text-slate-700">
            Minutes
            <input
              type="number"
              min="1"
              max="360"
              value={minutes}
              onChange={(event) => setMinutes(Number(event.currentTarget.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-slate-900"
            />
          </label>
        )}
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={starting || !validCount || (mode === "timed" && !validDuration)}
        onClick={start}
        className="mt-5 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {starting ? "Starting..." : "Start practice"}
      </button>
    </section>
  );
}
