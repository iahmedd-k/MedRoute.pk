import { z } from "zod";

export const prpMeritInputSchema = z.object({
  mdcatMarks: z.number().min(0).max(2),
  mbbsBdsPercent: z.number().min(0).max(100),
  universityPositions: z.number().min(0).max(3),
  houseJobMarks: z.number().min(0).max(5),
  fcpsOrJcatMarks: z.number().min(0).max(5),
});

export type PrpMeritInput = z.infer<typeof prpMeritInputSchema>;

export interface PrpMeritResult {
  totalScore: number;
  maxScore: 30;
  breakdown: {
    mdcat: number;
    mbbsBdsDegree: number;
    positions: number;
    houseJob: number;
    fcpsOrJcat: number;
  };
  formulaLabel: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Pure reference calculator for the Punjab Residency Program (PRP) 30-mark
 * induction policy. Never guarantees selection; verify current official policy.
 */
export function calculatePrpMerit(rawInput: PrpMeritInput): PrpMeritResult {
  const input = prpMeritInputSchema.parse(rawInput);

  const mdcat = round2(input.mdcatMarks);
  const mbbsBdsDegree = round2((input.mbbsBdsPercent / 100) * 15);
  const positions = round2(input.universityPositions);
  const houseJob = round2(input.houseJobMarks);
  const fcpsOrJcat = round2(input.fcpsOrJcatMarks);

  const totalScore = round2(
    mdcat + mbbsBdsDegree + positions + houseJob + fcpsOrJcat,
  );

  return {
    totalScore,
    maxScore: 30,
    breakdown: {
      mdcat,
      mbbsBdsDegree,
      positions,
      houseJob,
      fcpsOrJcat,
    },
    formulaLabel: "PRP 30-Mark Reference Formula (General Guidance)",
  };
}
