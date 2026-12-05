import { describe, expect, it } from "vitest";
import { expandRecurringBlocks, SHIFT_PRESETS } from "./recurrence";

const PLAN_ID = "11111111-1111-4111-8111-111111111111";

describe("recurring shift & availability expansion", () => {
  it("expands overnight night shift presets with exact 12-hour duration", () => {
    const preset = SHIFT_PRESETS.night;
    const blocks = expandRecurringBlocks({
      planId: PLAN_ID,
      title: "Medicine Night Call",
      kind: preset.kind,
      preset: "night",
      startDate: "2026-12-07",
      startTime: preset.startTime,
      durationMinutes: preset.durationMinutes,
      cadence: "every_n_days",
      intervalDays: 3,
      occurrences: 3,
    });

    expect(blocks).toHaveLength(3);
    expect(blocks[0]!.endsAtMs - blocks[0]!.startsAtMs).toBe(12 * 3_600_000);
    expect(blocks[1]!.startsAtMs - blocks[0]!.startsAtMs).toBe(3 * 86_400_000);
    expect(blocks[2]!.startsAtMs - blocks[1]!.startsAtMs).toBe(3 * 86_400_000);
  });

  it("skips Saturday and Sunday when cadence is weekdays", () => {
    // 2026-12-04 is a Friday
    const blocks = expandRecurringBlocks({
      planId: PLAN_ID,
      title: "Morning Study Slot",
      kind: "study",
      preset: "custom",
      startDate: "2026-12-04",
      startTime: "07:00",
      durationMinutes: 90,
      cadence: "weekdays",
      occurrences: 3,
    });

    expect(blocks).toHaveLength(3);
    const days = blocks.map((b) => new Date(b.startsAtMs).getDay());
    expect(days).toEqual([5, 1, 2]); // Fri -> Mon -> Tue
  });

  it("supports 24-hour call preset", () => {
    const preset = SHIFT_PRESETS.call_24h;
    const blocks = expandRecurringBlocks({
      planId: PLAN_ID,
      title: "24h Emergency Call",
      kind: preset.kind,
      preset: "call_24h",
      startDate: "2026-12-05",
      startTime: preset.startTime,
      durationMinutes: preset.durationMinutes,
      cadence: "daily",
      occurrences: 1,
    });

    expect(blocks).toHaveLength(1);
    expect(blocks[0]!.endsAtMs - blocks[0]!.startsAtMs).toBe(24 * 3_600_000);
  });
});
