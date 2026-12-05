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
    <section className="space-y-5 rounded-xl border border-line bg-white p-5 sm:p-6">
      <div>
        <span className="font-mono text-[10px] tracking-[0.16em] text-clay uppercase">
          Planning estimate
        </span>
        <h2 className="mt-2 font-serif text-2xl text-ink">PRP / CIP 30-mark merit calculator</h2>
        <p className="mt-2 text-sm leading-6 text-ink/65">
          A reference figure for planning. Formulas and cutoffs change by induction round. Verify
          the current official policy at{" "}
          <a
            href="https://prp.phf.gop.pk"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-pine underline decoration-pine/30 underline-offset-4"
          >
            prp.phf.gop.pk
          </a>
          .
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="prp-mdcat" className="block text-xs font-medium text-ink/70">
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
            className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-pine"
          />
        </div>
        <div>
          <label htmlFor="prp-mbbs" className="block text-xs font-medium text-ink/70">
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
            className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-pine"
          />
        </div>
        <div>
          <label htmlFor="prp-pos" className="block text-xs font-medium text-ink/70">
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
            className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-pine"
          />
        </div>
        <div>
          <label htmlFor="prp-hj" className="block text-xs font-medium text-ink/70">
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
            className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-pine"
          />
        </div>
        <div>
          <label htmlFor="prp-fcps" className="block text-xs font-medium text-ink/70">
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
            className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-pine"
          />
        </div>
      </div>

      {calculation.error && (
        <p className="text-sm font-medium text-clay">{calculation.error}</p>
      )}

      {calculation.result && (
        <div className="rounded-xl border border-pine/20 bg-pine/5 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-pine">Estimated score</span>
            <span className="font-serif text-3xl text-ink">
              {calculation.result.totalScore} / {calculation.result.maxScore}
            </span>
          </div>
          <p className="mt-2 text-xs leading-5 text-ink/65">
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
