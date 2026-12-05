import type { AvailabilityBlock, StudySession } from "./model";

const MS_PER_DAY = 86_400_000;

export interface CalendarDayBucket {
  dateKey: string; // YYYY-MM-DD (UTC)
  dayStartMs: number;
  blocks: AvailabilityBlock[];
  sessions: StudySession[];
}

export interface WeekCalendarView {
  weekStartMs: number;
  days: CalendarDayBucket[];
  unscheduledSessions: StudySession[];
}

export interface MonthCalendarDayBucket extends CalendarDayBucket {
  inCurrentMonth: boolean;
}

export interface MonthCalendarView {
  year: number;
  month: number; // 0-11 (UTC)
  monthStartMs: number;
  days: MonthCalendarDayBucket[];
  unscheduledSessions: StudySession[];
}

function startOfUtcDayMs(ms: number): number {
  const d = new Date(ms);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function populateDayBuckets<T extends CalendarDayBucket>(
  days: T[],
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
): StudySession[] {
  const dayMap = new Map<string, T>();
  for (const bucket of days) {
    dayMap.set(bucket.dateKey, bucket);
  }

  for (const block of blocks) {
    const key = new Date(block.startsAtMs).toISOString().slice(0, 10);
    dayMap.get(key)?.blocks.push(block);
  }

  const unscheduledSessions: StudySession[] = [];
  for (const session of sessions) {
    if (session.scheduledAtMs === null) {
      unscheduledSessions.push(session);
      continue;
    }
    const key = new Date(session.scheduledAtMs).toISOString().slice(0, 10);
    dayMap.get(key)?.sessions.push(session);
  }

  for (const day of days) {
    day.blocks.sort((a, b) => a.startsAtMs - b.startsAtMs);
    day.sessions.sort(
      (a, b) => (a.scheduledAtMs ?? 0) - (b.scheduledAtMs ?? 0),
    );
  }

  return unscheduledSessions;
}

/**
 * Shift an anchor timestamp by `deltaMonths` in UTC, landing on the 1st of the target month.
 */
export function shiftMonthAnchorMs(anchorMs: number, deltaMonths: number): number {
  const d = new Date(anchorMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + deltaMonths, 1);
}

/**
 * Build a 7-day Monday-Sunday calendar grid containing `anchorMs`, grouping
 * availability blocks and scheduled sessions chronologically into each day.
 */
export function buildWeekCalendar(
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
  anchorMs: number,
): WeekCalendarView {
  const anchorDayStart = startOfUtcDayMs(anchorMs);
  const utcDay = new Date(anchorDayStart).getUTCDay(); // 0=Sun..6=Sat
  const offsetFromMonday = utcDay === 0 ? 6 : utcDay - 1;
  const weekStartMs = anchorDayStart - offsetFromMonday * MS_PER_DAY;

  const days: CalendarDayBucket[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dayStartMs = weekStartMs + i * MS_PER_DAY;
    days.push({
      dateKey: new Date(dayStartMs).toISOString().slice(0, 10),
      dayStartMs,
      blocks: [],
      sessions: [],
    });
  }

  const unscheduledSessions = populateDayBuckets(days, blocks, sessions);
  return { weekStartMs, days, unscheduledSessions };
}

/**
 * Build a Mon-Sun padded Month calendar grid containing `anchorMs`.
 */
export function buildMonthCalendar(
  blocks: readonly AvailabilityBlock[],
  sessions: readonly StudySession[],
  anchorMs: number,
): MonthCalendarView {
  const anchor = new Date(anchorMs);
  const year = anchor.getUTCFullYear();
  const month = anchor.getUTCMonth();
  const monthStartMs = Date.UTC(year, month, 1);
  const monthEndMs = Date.UTC(year, month + 1, 0);

  const startDay = new Date(monthStartMs).getUTCDay();
  const startOffset = startDay === 0 ? 6 : startDay - 1;
  const gridStartMs = monthStartMs - startOffset * MS_PER_DAY;

  const endDay = new Date(monthEndMs).getUTCDay();
  const endOffset = endDay === 0 ? 0 : 7 - endDay;
  const gridEndMs = monthEndMs + endOffset * MS_PER_DAY;

  const totalDays = Math.round((gridEndMs - gridStartMs) / MS_PER_DAY) + 1;
  const days: MonthCalendarDayBucket[] = [];
  for (let i = 0; i < totalDays; i += 1) {
    const dayStartMs = gridStartMs + i * MS_PER_DAY;
    const d = new Date(dayStartMs);
    days.push({
      dateKey: d.toISOString().slice(0, 10),
      dayStartMs,
      inCurrentMonth: d.getUTCFullYear() === year && d.getUTCMonth() === month,
      blocks: [],
      sessions: [],
    });
  }

  const unscheduledSessions = populateDayBuckets(days, blocks, sessions);
  return { year, month, monthStartMs, days, unscheduledSessions };
}
