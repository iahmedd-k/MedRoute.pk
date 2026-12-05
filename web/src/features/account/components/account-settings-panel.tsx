"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  studyStageOptions,
  type UserProfile,
} from "@/features/onboarding/model";

type StudyStage = UserProfile["studyStage"];

interface AccountSettingsPanelProps {
  email: string | null;
  initialProfile: UserProfile | null;
}

export function AccountSettingsPanel({
  email,
  initialProfile,
}: AccountSettingsPanelProps) {
  const router = useRouter();
  const [studyStage, setStudyStage] = useState<StudyStage>(
    initialProfile?.studyStage ?? "unsure",
  );
  const [targetExamCode, setTargetExamCode] = useState(
    initialProfile?.targetExamCode ?? "",
  );
  const [specialtyInterest, setSpecialtyInterest] = useState(
    initialProfile?.specialtyInterest ?? "",
  );
  const [mbbsYear, setMbbsYear] = useState(
    initialProfile?.mbbsYear ? String(initialProfile.mbbsYear) : "",
  );
  const [dutyPattern, setDutyPattern] = useState(
    initialProfile?.dutyPattern ?? "",
  );
  const [availableHoursPerWeek, setAvailableHoursPerWeek] = useState(
    initialProfile?.availableHoursPerWeek
      ? String(initialProfile.availableHoursPerWeek)
      : "",
  );
  const [resourcePreference, setResourcePreference] = useState(
    initialProfile?.resourcePreference ?? "",
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  const [healthStatus, setHealthStatus] = useState<{
    ok: boolean;
    database: string;
    timestamp: string;
  } | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleSaveProfile(event: FormEvent) {
    event.preventDefault();
    setProfileMessage(null);
    setSavingProfile(true);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studyStage,
          targetExamCode: targetExamCode.trim() || null,
          specialtyInterest: specialtyInterest.trim() || null,
          mbbsYear: mbbsYear ? Number(mbbsYear) : null,
          dutyPattern: dutyPattern || null,
          availableHoursPerWeek: availableHoursPerWeek
            ? Number(availableHoursPerWeek)
            : null,
          resourcePreference: resourcePreference || null,
        }),
      });
      const payload = (await response.json()) as {
        profile?: UserProfile;
        error?: string;
      };
      if (!response.ok || !payload.profile) {
        setProfileMessage({
          kind: "err",
          text: payload.error ?? "Could not update profile.",
        });
        return;
      }
      setProfileMessage({ kind: "ok", text: "Study profile saved." });
      router.refresh();
    } catch {
      setProfileMessage({
        kind: "err",
        text: "Network error while saving profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCheckHealth() {
    setCheckingHealth(true);
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      const payload = (await response.json()) as {
        ok: boolean;
        database: string;
        timestamp: string;
      };
      setHealthStatus(payload);
    } catch {
      setHealthStatus({
        ok: false,
        database: "unreachable",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setCheckingHealth(false);
    }
  }

  async function handleDelete(event: FormEvent) {
    event.preventDefault();
    setDeleteError(null);
    setDeleting(true);

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation }),
      });
      const payload = (await response.json()) as { deleted?: boolean; error?: string };
      if (!response.ok || !payload.deleted) {
        setDeleteError(payload.error ?? "Could not delete account.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setDeleteError("Network error while deleting account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      {initialProfile && (
        <section className="rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-semibold text-slate-950">
            Study profile &amp; preferences
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Update your stage, target exam, duty pattern, and weekly hours anytime.
          </p>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pref-stage" className="block text-xs font-medium text-slate-700">
                  Study stage
                </label>
                <select
                  id="pref-stage"
                  value={studyStage}
                  onChange={(e) => setStudyStage(e.target.value as StudyStage)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  {studyStageOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pref-exam" className="block text-xs font-medium text-slate-700">
                  Target exam code (optional)
                </label>
                <input
                  id="pref-exam"
                  type="text"
                  maxLength={40}
                  value={targetExamCode}
                  onChange={(e) => setTargetExamCode(e.target.value)}
                  placeholder="e.g. FCPS_PART_1"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="pref-specialty" className="block text-xs font-medium text-slate-700">
                  Specialty interest (optional)
                </label>
                <input
                  id="pref-specialty"
                  type="text"
                  maxLength={100}
                  value={specialtyInterest}
                  onChange={(e) => setSpecialtyInterest(e.target.value)}
                  placeholder="e.g. Medicine & Allied"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="pref-hours" className="block text-xs font-medium text-slate-700">
                  Available hours / week
                </label>
                <input
                  id="pref-hours"
                  type="number"
                  min={1}
                  max={112}
                  value={availableHoursPerWeek}
                  onChange={(e) => setAvailableHoursPerWeek(e.target.value)}
                  placeholder="e.g. 24"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="pref-duty" className="block text-xs font-medium text-slate-700">
                  Duty pattern
                </label>
                <select
                  id="pref-duty"
                  value={dutyPattern}
                  onChange={(e) => setDutyPattern(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">Not specified</option>
                  <option value="none">Full-time study (no duty)</option>
                  <option value="regular">Regular daytime</option>
                  <option value="rotating">Rotating shifts</option>
                  <option value="on_call">On-call / 24h duties</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="pref-resource" className="block text-xs font-medium text-slate-700">
                  Resource preference
                </label>
                <select
                  id="pref-resource"
                  value={resourcePreference}
                  onChange={(e) => setResourcePreference(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">Not specified</option>
                  <option value="books">Textbooks &amp; notes</option>
                  <option value="videos">Video lectures</option>
                  <option value="questions">Question banks</option>
                  <option value="mixed">Mixed</option>
                  <option value="unsure">Unsure</option>
                </select>
              </div>
              {studyStage === "mbbs_bds_student" && (
                <div>
                  <label htmlFor="pref-year" className="block text-xs font-medium text-slate-700">
                    MBBS / BDS year (1–5)
                  </label>
                  <input
                    id="pref-year"
                    type="number"
                    min={1}
                    max={5}
                    value={mbbsYear}
                    onChange={(e) => setMbbsYear(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              )}
            </div>
            {profileMessage && (
              <p
                className={`text-xs font-medium ${
                  profileMessage.kind === "ok" ? "text-teal-800" : "text-rose-700"
                }`}
              >
                {profileMessage.text}
              </p>
            )}
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50"
            >
              {savingProfile ? "Saving..." : "Save profile"}
            </button>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-950">System health</h2>
            <p className="mt-1 text-xs text-slate-600">
              Verify live database connectivity via <code className="font-mono">/api/health</code>.
            </p>
          </div>
          <button
            type="button"
            disabled={checkingHealth}
            onClick={handleCheckHealth}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {checkingHealth ? "Checking..." : "Check connection"}
          </button>
        </div>
        {healthStatus && (
          <p
            className={`mt-3 text-xs font-medium ${
              healthStatus.ok ? "text-teal-800" : "text-rose-700"
            }`}
          >
            Database: {healthStatus.database} (checked {healthStatus.timestamp})
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 p-5">
        <h2 className="text-base font-semibold text-slate-950">Export your data</h2>
        <p className="mt-1 text-sm text-slate-600">
          Download a JSON copy of your profile, study plans, availability blocks, and sessions
          {email ? ` (${email})` : ""}.
        </p>
        <a
          href="/api/account/export"
          download="medicaltrack-export.json"
          className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Download JSON export
        </a>
      </section>

      <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
        <h2 className="text-base font-semibold text-rose-950">Delete account</h2>
        <p className="mt-1 text-sm text-rose-900">
          This permanently deletes your MedicalTrack account and all associated plans, blocks, and
          sessions. This action cannot be undone.
        </p>
        <form onSubmit={handleDelete} className="mt-4 space-y-3">
          <div>
            <label htmlFor="delete-confirm" className="block text-xs font-medium text-rose-950">
              Type <span className="font-mono font-bold">DELETE</span> to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              required
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="DELETE"
              className="mt-1 w-full max-w-xs rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>
          {deleteError && <p className="text-xs font-medium text-rose-700">{deleteError}</p>}
          <button
            type="submit"
            disabled={deleting || confirmation !== "DELETE"}
            className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800 disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Permanently delete account"}
          </button>
        </form>
      </section>
    </div>
  );
}
