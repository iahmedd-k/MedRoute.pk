"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  adjacentQuestionIndex,
  isAttemptExpired,
  practiceAttemptIdSchema,
  type PracticeAnswerFeedback,
  type PracticeAttempt,
  type PracticeResult,
} from "@/features/practice/model";

type FlashcardWorkspaceProps = {
  attemptId: string | null;
};

export function FlashcardWorkspace({ attemptId }: FlashcardWorkspaceProps) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<PracticeAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        let selectedAttemptId = attemptId;
        if (!selectedAttemptId) {
          const latestResponse = await fetch("/api/practice");
          const latestPayload = (await latestResponse.json()) as {
            attemptId?: string | null;
            error?: string;
          };
          if (!latestResponse.ok) {
            throw new Error(latestPayload.error ?? "Could not restore your practice attempt.");
          }
          if (latestPayload.attemptId) {
            const parsedId = practiceAttemptIdSchema.safeParse(latestPayload.attemptId);
            if (!parsedId.success) throw new Error("The saved practice link is invalid.");
            selectedAttemptId = parsedId.data;
            router.replace(`/flashcards?attemptId=${encodeURIComponent(selectedAttemptId)}`);
          } else {
            if (active) {
              setAttempt(null);
              setLoadError(null);
            }
            return;
          }
        }

        const response = await fetch(
          `/api/practice/${encodeURIComponent(selectedAttemptId)}`,
        );
        const payload = (await response.json()) as { attempt?: PracticeAttempt; error?: string };
        if (!response.ok || !payload.attempt) {
          throw new Error(payload.error ?? "Could not load this practice attempt.");
        }
        if (active) {
          setAttempt(payload.attempt);
          setIndex(0);
          setLoadError(null);
          setActionError(null);
          setNow(Date.now());
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Could not load practice. Check your connection and try again.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [attemptId, reloadKey, router]);

  useEffect(() => {
    if (!attempt || attempt.status !== "in_progress" || attempt.expiresAtMs === null) return;
    const timerId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timerId);
  }, [attempt]);

  async function saveAnswer(questionId: string, selectedOptionIndex: number | null) {
    if (!attempt || savingQuestionId || submitting) return;
    if (isAttemptExpired(attempt.expiresAtMs, now)) {
      setActionError("Time is up. Submit this attempt to see your results.");
      return;
    }

    setActionError(null);
    setSavingQuestionId(questionId);
    try {
      const response = await fetch(
        `/api/practice/${encodeURIComponent(attempt.id)}/answer?questionId=${encodeURIComponent(questionId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ selectedOptionIndex }),
        },
      );
      const payload = (await response.json()) as {
        feedback?: PracticeAnswerFeedback | null;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Could not save your answer.");
      }

      setAttempt((current) => {
        if (!current) return current;
        const feedback = { ...current.feedback };
        if (payload.feedback) feedback[questionId] = payload.feedback;
        else delete feedback[questionId];
        return {
          ...current,
          answers: { ...current.answers, [questionId]: selectedOptionIndex },
          feedback,
        };
      });
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Network error while saving. Your previous answer is unchanged.",
      );
    } finally {
      setSavingQuestionId(null);
    }
  }

  async function submitAttempt() {
    if (!attempt || submitting || savingQuestionId) return;
    setActionError(null);
    setSubmitting(true);
    try {
      const response = await fetch(`/api/practice/${encodeURIComponent(attempt.id)}/submit`, {
        method: "POST",
      });
      const payload = (await response.json()) as { attempt?: PracticeAttempt; error?: string };
      if (!response.ok || !payload.attempt) {
        throw new Error(payload.error ?? "Could not submit this attempt.");
      }
      setAttempt(payload.attempt);
      setIndex(0);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Network error while submitting. Try again to finish your attempt.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function retryLoad() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  if (loading) {
    return (
      <div className="mt-8 rounded-2xl border border-slate-200 p-6" role="status">
        <p className="text-sm text-slate-600">Loading your MCQ practice...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <section className="mt-8 rounded-2xl border border-rose-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-950">Practice could not be loaded</h2>
        <p className="mt-2 text-sm text-rose-800" role="alert">
          {loadError}
        </p>
        <button
          type="button"
          onClick={retryLoad}
          className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Retry loading
        </button>
      </section>
    );
  }

  if (!attempt) {
    return (
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-950">No active practice attempt</h2>
        <p className="mt-2 text-sm text-slate-600">
          Start a practice from the setup page. Your active attempt will be restored here if you
          leave and return.
        </p>
        <Link
          href="/practice"
          className="mt-4 inline-flex rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900"
        >
          Choose practice
        </Link>
      </section>
    );
  }

  if (attempt.result) {
    return <PracticeResults result={attempt.result} status={attempt.status} />;
  }

  const question = attempt.questions[index];
  if (!question) {
    return (
      <section className="mt-8 rounded-2xl border border-rose-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-950">This attempt has no questions</h2>
        <p className="mt-2 text-sm text-rose-800">
          The saved attempt could not be restored. Start a new practice or contact support.
        </p>
        <Link href="/practice" className="mt-4 inline-flex text-sm font-medium text-teal-800">
          Start a new practice
        </Link>
      </section>
    );
  }

  const selectedOptionIndex = attempt.answers[question.id] ?? null;
  const feedback = attempt.feedback[question.id];
  const expired = isAttemptExpired(attempt.expiresAtMs, now);
  const answeredCount = Object.values(attempt.answers).filter((answer) => answer !== null).length;
  const remainingSeconds =
    attempt.expiresAtMs === null
      ? null
      : Math.max(0, Math.ceil((attempt.expiresAtMs - now) / 1000));

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-700">
            Question {index + 1} of {attempt.questions.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {answeredCount} answered · {question.topicTitle}
          </p>
        </div>
        {remainingSeconds !== null && (
          <p
            className={`rounded-lg px-3 py-1.5 font-mono text-sm ${
              expired ? "bg-rose-50 text-rose-800" : "bg-slate-100 text-slate-800"
            }`}
            aria-label="Time remaining"
          >
            {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, "0")}
          </p>
        )}
      </div>

      {expired && (
        <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="status">
          Time is up. Your saved answers are safe; submit this attempt to see your results.
        </p>
      )}

      <article className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <h2 className="text-lg font-semibold leading-7 text-slate-950">{question.stem}</h2>
        <div className="mt-4 space-y-2">
          {question.options.map((option, optionIndex) => {
            const selected = selectedOptionIndex === optionIndex;
            const correct = feedback?.correctOptionIndex === optionIndex;
            return (
              <button
                key={`${question.id}-${optionIndex}`}
                type="button"
                disabled={
                  Boolean(savingQuestionId) ||
                  submitting ||
                  expired ||
                  attempt.status !== "in_progress"
                }
                onClick={() => void saveAnswer(question.id, optionIndex)}
                aria-pressed={selected}
                className={`block w-full rounded-xl border p-3 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                  correct
                    ? "border-teal-700 bg-teal-50 text-teal-950"
                    : selected && feedback && !feedback.isCorrect
                      ? "border-rose-400 bg-rose-50 text-rose-950"
                      : selected
                        ? "border-teal-700 bg-white text-teal-950 ring-1 ring-teal-700"
                        : "border-slate-200 bg-white text-slate-800 hover:border-slate-400"
                }`}
              >
                <span className="mr-2 font-semibold">{String.fromCharCode(65 + optionIndex)}.</span>
                {option}
                {feedback?.correctOptionIndex === optionIndex && (
                  <span className="ml-2 text-xs font-semibold">(correct answer)</span>
                )}
              </button>
            );
          })}
        </div>

        {savingQuestionId === question.id && (
          <p className="mt-3 text-sm text-slate-600" role="status">
            Saving answer...
          </p>
        )}
        {feedback && (
          <div
            className={`mt-4 rounded-xl border p-4 ${
              feedback.isCorrect
                ? "border-teal-200 bg-teal-50 text-teal-950"
                : "border-amber-200 bg-amber-50 text-amber-950"
            }`}
            aria-live="polite"
          >
            <p className="font-semibold">{feedback.isCorrect ? "Correct" : "Review this answer"}</p>
            <p className="mt-1 text-sm">
              Correct answer: {question.options[feedback.correctOptionIndex]}
            </p>
            <p className="mt-2 text-sm">{feedback.explanation}</p>
          </div>
        )}
        {attempt.mode === "timed" && selectedOptionIndex !== null && (
          <p className="mt-3 text-sm text-slate-600" role="status">
            Answer saved. Correct answers appear after you submit.
          </p>
        )}
        {selectedOptionIndex !== null && !expired && attempt.status === "in_progress" && (
          <button
            type="button"
            disabled={Boolean(savingQuestionId) || submitting}
            onClick={() => void saveAnswer(question.id, null)}
            className="mt-3 text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-slate-900 disabled:opacity-50"
          >
            Clear answer
          </button>
        )}
      </article>

      {actionError && (
        <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">
          {actionError}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={index === 0 || Boolean(savingQuestionId) || submitting}
          onClick={() =>
            setIndex((current) =>
              adjacentQuestionIndex(current, attempt.questions.length, -1),
            )
          }
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <div className="flex flex-wrap gap-2">
          {index < attempt.questions.length - 1 && (
            <button
              type="button"
              disabled={Boolean(savingQuestionId) || submitting}
              onClick={() =>
                setIndex((current) =>
                  adjacentQuestionIndex(current, attempt.questions.length, 1),
                )
              }
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Next
            </button>
          )}
          <button
            type="button"
            disabled={submitting || Boolean(savingQuestionId)}
            onClick={() => void submitAttempt()}
            className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit & see results"}
          </button>
        </div>
      </div>
    </section>
  );
}

function PracticeResults({
  result,
  status,
}: {
  result: PracticeResult;
  status: PracticeAttempt["status"];
}) {
  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <p className="text-sm font-semibold text-teal-800">Practice complete</p>
      <h2 className="mt-1 text-2xl font-semibold text-slate-950">Your results</h2>
      <p className="mt-3 text-xl font-semibold text-slate-950">
        {result.score.correct}/{result.score.total} correct · {result.score.percentage}%
      </p>
      <p className="mt-1 text-sm text-slate-600">
        {result.score.answered} answered · {result.score.incorrect} incorrect ·{" "}
        {result.score.unanswered} unanswered
      </p>
      {status === "expired" && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Time expired. These results include the answers saved before the deadline.
        </p>
      )}

      <div className="mt-6 space-y-4">
        {result.answers.map((answer, answerIndex) => (
          <article key={answer.questionId} className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">
              Question {answerIndex + 1} · {answer.topicTitle}
            </p>
            <h3 className="mt-1 font-semibold text-slate-950">{answer.stem}</h3>
            <p
              className={`mt-3 text-sm font-medium ${
                answer.isCorrect ? "text-teal-800" : "text-rose-800"
              }`}
            >
              Your answer:{" "}
              {answer.selectedOptionIndex === null
                ? "Not answered"
                : answer.options[answer.selectedOptionIndex]}
            </p>
            <p className="mt-1 text-sm text-teal-800">
              Correct answer: {answer.options[answer.correctOptionIndex]}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{answer.explanation}</p>
          </article>
        ))}
      </div>

      <Link
        href="/practice"
        className="mt-6 inline-flex rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900"
      >
        Start a new practice
      </Link>
    </section>
  );
}
