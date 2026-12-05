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

function startOfUtcDayMs(ms: number): number {
  const d = new Date(ms);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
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

  const dayMap = new Map<string, CalendarDayBucket>();
  const days: CalendarDayBucket[] = [];

  for (let i = 0; i < 7; i += 1) {
    const dayStartMs = weekStartMs + i * MS_PER_DAY;
    const dateKey = new Date(dayStartMs).toISOString().slice(0, 10);
    const bucket: CalendarDayBucket = {
      dateKey,
      dayStartMs,
      blocks: [],
      sessions: [],
    };
    days.push(bucket);
    dayMap.set(dateKey, bucket);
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

  return { weekStartMs, days, unscheduledSessions };
}
