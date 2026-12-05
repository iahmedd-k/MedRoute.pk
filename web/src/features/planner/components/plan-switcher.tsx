"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { StudyPlan } from "../model";

export function PlanSwitcher({ plans }: { plans: StudyPlan[] }) {
  const router = useRouter(); const [title, setTitle] = useState(""); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  async function save(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); try { const r = await fetch("/api/planner/plans", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, targetDate: null }) }); const p = await r.json() as { error?: string }; if (!r.ok) { setError(p.error ?? "Could not save the plan."); return; } setTitle(""); router.refresh(); } catch { setError("Network error while saving the plan."); } finally { setBusy(false); } }
  async function activate(id: string) { setBusy(true); setError(null); try { const r = await fetch(`/api/planner/plans/${id}/activate`, { method: "POST" }); const p = await r.json() as { error?: string }; if (!r.ok) { setError(p.error ?? "Could not switch plans."); return; } router.refresh(); } catch { setError("Network error while switching plans."); } finally { setBusy(false); } }
  async function archive(id: string) { setBusy(true); setError(null); try { const r = await fetch(`/api/planner/plans/${id}`, { method: "DELETE" }); const p = await r.json() as { error?: string }; if (!r.ok) { setError(p.error ?? "Could not archive the plan."); return; } router.refresh(); } catch { setError("Network error while archiving the plan."); } finally { setBusy(false); } }

  return (
    <section
      aria-labelledby="saved-plans-heading"
      className="mt-6 rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="saved-plans-heading" className="text-lg font-semibold text-slate-950">
            Saved study plans
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Switch plans or save another one for later.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {plans.length} {plans.length === 1 ? "plan" : "plans"}
        </span>
      </header>

      <ul className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-100">
        {plans.map((plan) => (
          <li
            key={plan.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{plan.title}</p>
              <span
                className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                  plan.status === "active"
                    ? "bg-teal-50 text-teal-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {plan.status === "active" ? "Active" : "Saved"}
              </span>
            </div>
            {plan.status === "inactive" && (
              <div className="flex gap-2">
                <button type="button" disabled={busy} onClick={() => activate(plan.id)} className="min-h-9 rounded-lg border border-teal-700 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50">Make active</button>
                <button type="button" disabled={busy} onClick={() => archive(plan.id)} className="min-h-9 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:cursor-not-allowed disabled:opacity-50">Archive</button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={save} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="new-plan-title">
          New plan name
        </label>
        <input
          id="new-plan-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          required
          placeholder="Name a future plan"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
        />
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save plan"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}
    </section>
  );
}
