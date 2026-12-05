import { z } from "zod";
import {
  availabilityBlockKindSchema,
  dateOnlySchema,
  type CreateAvailabilityBlockInput,
} from "./model";

export const shiftPresetSchema = z.enum([
  "morning",
  "evening",
  "night",
  "call_24h",
  "custom",
]);

export const repeatCadenceSchema = z.enum([
  "daily",
  "weekdays",
  "every_n_days",
]);

export const recurringBlocksInputSchema = z.object({
  planId: z.string().uuid(),
  title: z.string().trim().min(1, "Enter a block name.").max(120),
  kind: availabilityBlockKindSchema,
  preset: shiftPresetSchema,
  startDate: dateOnlySchema,
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Enter a valid HH:MM start time."),
  durationMinutes: z.number().int().min(15).max(1440),
  cadence: repeatCadenceSchema,
  intervalDays: z.number().int().min(1).max(14).optional(),
  occurrences: z.number().int().min(1).max(14),
});

export type ShiftPreset = z.infer<typeof shiftPresetSchema>;
export type RepeatCadence = z.infer<typeof repeatCadenceSchema>;
export type RecurringBlocksInput = z.infer<typeof recurringBlocksInputSchema>;

export const SHIFT_PRESETS: Record<
  Exclude<ShiftPreset, "custom">,
  { label: string; kind: CreateAvailabilityBlockInput["kind"]; startTime: string; durationMinutes: number }
> = {
  morning: { label: "Morning shift (08:00–14:00)", kind: "shift", startTime: "08:00", durationMinutes: 360 },
  evening: { label: "Evening shift (14:00–20:00)", kind: "shift", startTime: "14:00", durationMinutes: 360 },
  night: { label: "Night shift (20:00–08:00)", kind: "shift", startTime: "20:00", durationMinutes: 720 },
  call_24h: { label: "24-hour call (08:00–08:00)", kind: "shift", startTime: "08:00", durationMinutes: 1440 },
};

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/**
 * Expand a recurring shift or study availability pattern into concrete
 * `CreateAvailabilityBlockInput` intervals.
 */
export function expandRecurringBlocks(
  rawInput: RecurringBlocksInput,
): CreateAvailabilityBlockInput[] {
  const input = recurringBlocksInputSchema.parse(rawInput);

  const [yearStr, monthStr, dayStr] = input.startDate.split("-");
  const [hourStr, minuteStr] = input.startTime.split(":");
  const baseStart = new Date(
    Number(yearStr),
    Number(monthStr) - 1,
    Number(dayStr),
    Number(hourStr),
    Number(minuteStr),
    0,
    0,
  );

  const stepDays = input.cadence === "every_n_days" ? (input.intervalDays ?? 2) : 1;
  const results: CreateAvailabilityBlockInput[] = [];
  let dayOffset = 0;

  while (results.length < input.occurrences) {
    const candidateMs = baseStart.getTime() + dayOffset * MS_PER_DAY;
    const candidateDay = new Date(candidateMs).getDay(); // 0 = Sun, 6 = Sat

    if (input.cadence === "weekdays" && (candidateDay === 0 || candidateDay === 6)) {
      dayOffset += 1;
      continue;
    }

    results.push({
      planId: input.planId,
      title: input.title,
      kind: input.kind,
      startsAtMs: candidateMs,
      endsAtMs: candidateMs + input.durationMinutes * MS_PER_MINUTE,
    });

    dayOffset += stepDays;
  }

  return results;
}
