import { describe, expect, it } from "vitest";
import { calculatePrpMerit } from "./model";

describe("PRP 30-mark merit calculator", () => {
  it("computes weighted degree marks and total out of 30", () => {
    const result = calculatePrpMerit({
      mdcatMarks: 1.5,
      mbbsBdsPercent: 72,
      universityPositions: 1,
      houseJobMarks: 5,
      fcpsOrJcatMarks: 4,
    });

    expect(result.breakdown.mbbsBdsDegree).toBe(10.8);
    expect(result.totalScore).toBe(22.3);
    expect(result.maxScore).toBe(30);
  });

  it("rejects out-of-range component marks", () => {
    expect(() =>
      calculatePrpMerit({
        mdcatMarks: 3, // max 2
        mbbsBdsPercent: 70,
        universityPositions: 0,
        houseJobMarks: 5,
        fcpsOrJcatMarks: 5,
      }),
    ).toThrow();
  });
});
