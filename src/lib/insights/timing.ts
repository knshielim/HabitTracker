import { addDays, todayKey } from '../date';
import type { CheckInMap, DateKey, Habit, TimeOfDay } from '../types';

export type LoggedSlot = Exclude<TimeOfDay, 'anytime'>;

/** Which part of the day an hour (0–23) falls in. Small hours count as the evening before. */
export function slotForHour(hour: number): LoggedSlot {
  if (hour >= 4 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'evening';
}

/**
 * The slot a check-in was logged in, or null when it was logged on another day (a backfill),
 * which says nothing about when the habit actually happens. Respects the day-rollover hour,
 * so a 1 AM check-in for "yesterday" by a night owl counts as that evening.
 */
export function loggedSlot(date: DateKey, createdAt: number, rolloverHour = 0): LoggedSlot | null {
  if (!createdAt) return null;
  const at = new Date(createdAt);
  if (todayKey(rolloverHour, at) !== date) return null;
  return slotForHour(at.getHours());
}

export interface TimingSuggestion {
  from: LoggedSlot;
  to: LoggedSlot;
  /** Same-day check-ins in the window, and how many landed in `to`. */
  samples: number;
  hits: number;
}

export interface SlotCounts {
  counts: Record<LoggedSlot, number>;
  samples: number;
  /** The most common slot (null with no samples) and how many logs landed there. */
  top: LoggedSlot | null;
  hits: number;
}

/** When same-day check-ins for the given habits were logged over the last four weeks. */
export function slotCounts(checkIns: CheckInMap, today: DateKey, rolloverHour: number, habitIds: Set<string>): SlotCounts {
  const since = addDays(today, -(TIMING_WINDOW - 1));
  const counts: Record<LoggedSlot, number> = { morning: 0, afternoon: 0, evening: 0 };
  let samples = 0;
  for (const c of Object.values(checkIns)) {
    if (!habitIds.has(c.habitId) || !c.completed || c.skipped || c.frozen || c.date < since || c.date > today) continue;
    const slot = loggedSlot(c.date, c.createdAt, rolloverHour);
    if (!slot) continue;
    counts[slot]++;
    samples++;
  }
  const [top, hits] = (Object.entries(counts) as [LoggedSlot, number][]).sort((a, b) => b[1] - a[1])[0];
  return { counts, samples, top: samples ? top : null, hits: samples ? hits : 0 };
}

export const TIMING_WINDOW = 28;
export const TIMING_MIN_SAMPLES = 8;
export const TIMING_MIN_SHARE = 0.7;

/**
 * Suggest moving a habit's time of day when the user reliably checks it off at another time.
 * Only habits with a set slot qualify ("Anytime" has nothing to correct), and only same-day
 * logs in the last four weeks count, so backfills and old routines don't skew it.
 */
export function timingSuggestion(habit: Habit, checkIns: CheckInMap, today: DateKey, rolloverHour = 0): TimingSuggestion | null {
  if (habit.status !== 'active' || habit.timeOfDay === 'anytime' || habit.type === 'quit') return null;
  const { samples, top: to, hits } = slotCounts(checkIns, today, rolloverHour, new Set([habit.id]));
  if (samples < TIMING_MIN_SAMPLES || !to) return null;
  if (to === habit.timeOfDay || hits / samples < TIMING_MIN_SHARE) return null;
  return { from: habit.timeOfDay, to, samples, hits };
}
