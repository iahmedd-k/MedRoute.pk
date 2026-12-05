"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  completeOnboardingInputSchema,
  onboardingErrorResponseSchema,
  onboardingResponseSchema,
  studyStageOptions,
  studyStageSchema,
} from "../model";

export function OnboardingForm() {
  const router = useRouter();
  const [studyStage, setStudyStage] = useState("unsure");
  const [planTitle, setPlanTitle] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const input = completeOnboardingInputSchema.safeParse({
      studyStage,
      planTitle,
      targetDate: targetDate || null,
    });
    if (!input.success) {
      setErrorMessage(input.error.issues[0]?.message ?? "Check your details and try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      let response: Response;
      try {
        response = await fetch("/api/onboarding", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(input.data),
        });
      } catch {
        setErrorMessage("We could not connect to the local service. Check that the app is running and try again.");
        return;
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        setErrorMessage("The service returned an unreadable response. Try again.");
        return;
      }

      if (!response.ok) {
        const error = onboardingErrorResponseSchema.safeParse(payload);
        setErrorMessage(
          error.success ? error.data.error : "We could not save your onboarding details. Try again.",
        );
        return;
      }

      if (!onboardingResponseSchema.safeParse(payload).success) {
        setErrorMessage("The server returned an unexpected response. Refresh and try again.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit} noValidate>
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="study-stage">
          What best describes your current study stage?
        </label>
        <select
          autoComplete="off"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          id="study-stage"
          onChange={(event) => {
            const value = studyStageSchema.safeParse(event.target.value);
            if (value.success) {
              setStudyStage(value.data);
            }
          }}
          value={studyStage}
        >
          {studyStageOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-slate-500">You can choose “Not sure yet” and change direction later.</p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="plan-title">
          Name your study plan
        </label>
        <input
          autoComplete="off"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          id="plan-title"
          maxLength={120}
          onChange={(event) => setPlanTitle(event.target.value)}
          placeholder="For example, My first study plan"
          required
          value={planTitle}
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="target-date">
          Target date <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          id="target-date"
          onChange={(event) => setTargetDate(event.target.value)}
          type="date"
          value={targetDate}
        />
        <p className="mt-2 text-xs text-slate-500">
          This is your personal planning date, not an official exam deadline.
        </p>
      </div>

      {errorMessage && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {errorMessage}
        </p>
      )}

      <button
        className="w-full rounded-xl bg-teal-800 px-4 py-3 font-semibold text-white transition hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Saving your plan..." : "Create my study plan"}
      </button>
    </form>
  );
}
