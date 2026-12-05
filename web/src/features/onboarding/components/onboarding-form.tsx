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
  const [targetExamCode, setTargetExamCode] = useState("");
  const [mbbsYear, setMbbsYear] = useState("");
  const [dutyPattern, setDutyPattern] = useState("none");
  const [hours, setHours] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const input = completeOnboardingInputSchema.safeParse({
      studyStage,
      planTitle,
      targetDate: targetDate || null,
      targetExamCode: targetExamCode || null,
      mbbsYear: mbbsYear ? Number(mbbsYear) : null,
      dutyPattern,
      availableHoursPerWeek: hours ? Number(hours) : null,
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
        setErrorMessage("We could not connect to MedicalTrack. Check your connection and try again.");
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
        <label className="mb-2 block text-sm font-medium text-ink" htmlFor="study-stage">
          What best describes your current study stage?
        </label>
        <select
          autoComplete="off"
          className="w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink outline-none transition focus:border-pine"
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
        <p className="mt-2 text-xs text-ink/50">You can choose “Not sure yet” and change direction later.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink">Target exam (optional)<input value={targetExamCode} onChange={(e) => setTargetExamCode(e.target.value)} placeholder="e.g. FCPS-I, USMLE" className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink outline-none focus:border-pine" /></label>
        <label className="text-sm font-medium text-ink">MBBS year (optional)<select value={mbbsYear} onChange={(e) => setMbbsYear(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink outline-none focus:border-pine"><option value="">Not applicable / not sure</option>{[1,2,3,4,5].map((year) => <option key={year} value={year}>{`Year ${year}`}</option>)}</select></label>
        <label className="text-sm font-medium text-ink">Duty pattern<select value={dutyPattern} onChange={(e) => setDutyPattern(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink outline-none focus:border-pine"><option value="none">No regular duty</option><option value="regular">Regular duty</option><option value="rotating">Rotating shifts</option><option value="on_call">On-call</option><option value="other">Other</option></select></label>
        <label className="text-sm font-medium text-ink">Study hours per week (optional)<input type="number" min="1" max="112" value={hours} onChange={(e) => setHours(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink outline-none focus:border-pine" /></label>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-ink" htmlFor="plan-title">
          Name your study plan
        </label>
        <input
          autoComplete="off"
          className="w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink outline-none transition focus:border-pine"
          id="plan-title"
          maxLength={120}
          onChange={(event) => setPlanTitle(event.target.value)}
          placeholder="For example, My first study plan"
          required
          value={planTitle}
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-ink" htmlFor="target-date">
          Target date <span className="font-normal text-ink/50">(optional)</span>
        </label>
        <input
          className="w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink outline-none transition focus:border-pine"
          id="target-date"
          onChange={(event) => setTargetDate(event.target.value)}
          type="date"
          value={targetDate}
        />
        <p className="mt-2 text-xs text-ink/50">
          This is your personal planning date, not an official exam deadline.
        </p>
      </div>

      {errorMessage && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {errorMessage}
        </p>
      )}

      <button
        className="w-full rounded-md bg-pine px-4 py-3 font-semibold text-paper transition hover:bg-[#0c302b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Saving your plan..." : "Create my study plan"}
      </button>
    </form>
  );
}
