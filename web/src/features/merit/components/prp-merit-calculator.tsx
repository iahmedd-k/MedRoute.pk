"use client";

import { useMemo, useState } from "react";
import { calculatePrpMerit } from "../model";

export function PrpMeritCalculator() {
  const [mdcatMarks, setMdcatMarks] = useState("1.5");
  const [mbbsBdsPercent, setMbbsBdsPercent] = useState("72");
  const [universityPositions, setUniversityPositions] = useState("0");
  const [houseJobMarks, setHouseJobMarks] = useState("5");
  const [fcpsOrJcatMarks, setFcpsOrJcatMarks] = useState("4");

  const calculation = useMemo(() => {
    const parsed = {
      mdcatMarks: Number.parseFloat(mdcatMarks) || 0,
      mbbsBdsPercent: Number.parseFloat(mbbsBdsPercent) || 0,
      universityPositions: Number.parseFloat(universityPositions) || 0,
      houseJobMarks: Number.parseFloat(houseJobMarks) || 0,
      fcpsOrJcatMarks: Number.parseFloat(fcpsOrJcatMarks) || 0,
    };
    try {
      return { result: calculatePrpMerit(parsed), error: null };
    } catch {
      return {
        result: null,
        error: "Keep values within allowed bounds (MDCAT 0–2, MBBS 0–100%, Positions 0–3, House Job 0–5, FCPS-I/JCAT 0–5).",
      };
    }
  }, [mdcatMarks, mbbsBdsPercent, universityPositions, houseJobMarks, fcpsOrJcatMarks]);

  return (
    <section className="rounded-2xl border border-slate-200 p-5 space-y-5">
      <div>
        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
          General guidance
        </span>
        <h2 className="mt-2 text-lg font-semibold text-slate-950">
          PRP / CIP 30-Mark Merit Calculator
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Reference planning estimate only. Merit formulas and cutoffs change by induction
          round—always verify current official policy at{" "}
          <a
            href="https://prp.phf.gop.pk"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-teal-800 hover:underline"
          >
            prp.phf.gop.pk ↗
          </a>
          .
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="prp-mdcat" className="block text-xs font-medium text-slate-700">
            MDCAT (0–2)
          </label>
          <input
            id="prp-mdcat"
            type="number"
            step="0.1"
            min={0}
            max={2}
            value={mdcatMarks}
            onChange={(e) => setMdcatMarks(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div>
          <label htmlFor="prp-mbbs" className="block text-xs font-medium text-slate-700">
            MBBS/BDS % (0–100)
          </label>
          <input
            id="prp-mbbs"
            type="number"
            step="0.1"
            min={0}
            max={100}
            value={mbbsBdsPercent}
            onChange={(e) => setMbbsBdsPercent(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div>
          <label htmlFor="prp-pos" className="block text-xs font-medium text-slate-700">
            Positions (0–3)
          </label>
          <input
            id="prp-pos"
            type="number"
            step="0.5"
            min={0}
            max={3}
            value={universityPositions}
            onChange={(e) => setUniversityPositions(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div>
          <label htmlFor="prp-hj" className="block text-xs font-medium text-slate-700">
            House Job (0–5)
          </label>
          <input
            id="prp-hj"
            type="number"
            step="0.5"
            min={0}
            max={5}
            value={houseJobMarks}
            onChange={(e) => setHouseJobMarks(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div>
          <label htmlFor="prp-fcps" className="block text-xs font-medium text-slate-700">
            FCPS-I / JCAT (0–5)
          </label>
          <input
            id="prp-fcps"
            type="number"
            step="0.5"
            min={0}
            max={5}
            value={fcpsOrJcatMarks}
            onChange={(e) => setFcpsOrJcatMarks(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
      </div>

      {calculation.error && (
        <p className="text-xs font-medium text-rose-700">{calculation.error}</p>
      )}

      {calculation.result && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-teal-950">Estimated Score</span>
            <span className="text-2xl font-semibold text-slate-950">
              {calculation.result.totalScore} / {calculation.result.maxScore}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            MDCAT: {calculation.result.breakdown.mdcat} · Degree:{" "}
            {calculation.result.breakdown.mbbsBdsDegree} · Positions:{" "}
            {calculation.result.breakdown.positions} · House Job:{" "}
            {calculation.result.breakdown.houseJob} · FCPS-I/JCAT:{" "}
            {calculation.result.breakdown.fcpsOrJcat}
          </p>
        </div>
      )}
    </section>
  );
}
