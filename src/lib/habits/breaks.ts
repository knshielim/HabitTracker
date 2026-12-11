import { addDays, diffDays, rangeKeys } from '@/lib/date';
import type { CheckInMap, DateKey, Habit } from '@/lib/types';
import { ciKey, isScheduled } from './schedule';

/**
 * "Take a break" — plan a holiday or sick stretch ahead of time. Every scheduled
 * day of every active habit in the range becomes a rest day (a neutral skip), so
 * streaks pause instead of breaking and no freeze tokens are spent.
 *
 * No extra state is stored: a break is just a run of skipped check-ins, which keeps
 * export/import, undo and the streak engine unchanged.
 */

export const MAX_BREAK_DAYS = 30;

export interface Slot {
  habitId: string;
  date: DateKey;
}

const activeHabits = (habits: Habit[]) => habits.filter((h) => h.status === 'active');

/** Clamp a requested range to something sensible: ordered, and at most MAX_BREAK_DAYS long. */
export function normaliseRange(from: DateKey, to: DateKey): [DateKey, DateKey] {
  const [a, b] = from <= to ? [from, to] : [to, from];
  return diffDays(a, b) >= MAX_BREAK_DAYS ? [a, addDays(a, MAX_BREAK_DAYS - 1)] : [a, b];
}

/** Which (habit, day) pairs a break would turn into rest days. Real check-ins are never overwritten. */
export function breakSlots(habits: Habit[], map: CheckInMap, from: DateKey, to: DateKey): Slot[] {
  const [a, b] = normaliseRange(from, to);
  const out: Slot[] = [];
  for (const date of rangeKeys(a, b)) {
    for (const h of activeHabits(habits)) {
      if (!isScheduled(h, date)) continue;
      const ci = map[ciKey(h.id, date)];
      if (ci && (ci.completed || ci.skipped || ci.frozen || ci.value > 0)) continue;
      out.push({ habitId: h.id, date });
    }
  }
  return out;
}

/** Is every habit scheduled on this day resting? `null` when nothing is scheduled at all. */
export function dayResting(habits: Habit[], map: CheckInMap, date: DateKey): boolean | null {
  const due = activeHabits(habits).filter((h) => isScheduled(h, date));
  if (due.length === 0) return null;
  return due.every((h) => map[ciKey(h.id, date)]?.skipped);
}

/**
 * The break the user is on right now, if any. Today counts when every habit due today is
 * resting — or, if the break was planned mid-day, already done or resting with at least one
 * rest day and the break carrying on tomorrow or later. The break runs until the last
 * consecutive all-rest day (days with nothing scheduled don't interrupt it).
 */
export function currentBreak(habits: Habit[], map: CheckInMap, today: DateKey): { from: DateKey; to: DateKey; days: number } | null {
  const dueToday = activeHabits(habits).filter((h) => isScheduled(h, today));
  if (dueToday.length === 0) return null;
  const restingToday = dueToday.filter((h) => map[ciKey(h.id, today)]?.skipped).length;
  const settledToday = dueToday.every((h) => {
    const ci = map[ciKey(h.id, today)];
    return ci?.skipped || ci?.completed;
  });
  if (restingToday === 0 || !settledToday) return null;
  let to = today;
  for (let i = 1; i <= MAX_BREAK_DAYS * 2; i++) {
    const d = addDays(today, i);
    const r = dayResting(habits, map, d);
    if (r === false) break;
    if (r === true) to = d;
  }
  if (restingToday < dueToday.length && to === today) return null;
  return { from: today, to, days: diffDays(today, to) + 1 };
}

/** Rest days to remove when coming back early: plain skips (no note or mood) from `from` to `to`. */
export function endBreakSlots(habits: Habit[], map: CheckInMap, from: DateKey, to: DateKey): Slot[] {
  const out: Slot[] = [];
  for (const date of rangeKeys(from, to)) {
    for (const h of activeHabits(habits)) {
      const ci = map[ciKey(h.id, date)];
      if (ci?.skipped && !ci.note && !ci.mood) out.push({ habitId: h.id, date });
    }
  }
  return out;
}

/**
 * Rest one habit for a while (injury, exams, a busy fortnight) while the rest of the
 * garden carries on. Same mechanics as a break, scoped to a single habit.
 */
export function habitRestSlots(habit: Habit, map: CheckInMap, from: DateKey, to: DateKey): Slot[] {
  return breakSlots([habit], map, from, to);
}

/**
 * The rest stretch a habit is in (or about to start tomorrow): consecutive scheduled days
 * that are rest days, starting today or at the next scheduled day. Days with nothing
 * scheduled don't break it. `null` when the habit isn't resting.
 */
export function habitRestRun(habit: Habit, map: CheckInMap, today: DateKey): { from: DateKey; to: DateKey; days: number } | null {
  if (habit.status !== 'active') return null;
  const resting = (d: DateKey) => !!map[ciKey(habit.id, d)]?.skipped;
  let from: DateKey | null = null;
  let to: DateKey | null = null;
  for (let i = 0; i <= MAX_BREAK_DAYS * 2; i++) {
    const d = addDays(today, i);
    if (!isScheduled(habit, d)) continue;
    if (resting(d)) {
      from ??= d;
      to = d;
      continue;
    }
    // Today may still be open or done with the rest starting next time; anything else ends the search.
    if (from || d !== today) break;
  }
  if (!from || !to) return null;
  return { from, to, days: diffDays(from, to) + 1 };
}

/** Rest days to remove when a single habit comes back early (plain skips only, from `from` on). */
export function endHabitRestSlots(habit: Habit, map: CheckInMap, from: DateKey, to: DateKey): Slot[] {
  return endBreakSlots([habit], map, from, to);
}
