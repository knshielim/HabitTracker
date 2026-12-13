import { addDays, rangeKeys } from '../date';
import { getCheckIn, isPeriodic, isScheduled, isSuccess } from '../habits/schedule';
import type { CheckInMap, DateKey, Habit, Routine } from '../types';
import { phi } from './math';

export const PAIR_WINDOW = 60;
export const PAIR_MIN_DAYS = 20;
export const PAIR_MIN_PHI = 0.3;

export interface HabitPair {
  a: Habit;
  b: Habit;
  /** Phi coefficient over shared scheduled days. */
  r: number;
  /** Shared scheduled days looked at. */
  days: number;
  /** Of the days `a` was done, the share (0–100) where `b` was done too. */
  together: number;
}

/** How strongly two daily-scheduled habits rise and fall together over the last 60 days (before today). */
export function pairStrength(a: Habit, b: Habit, checkIns: CheckInMap, today: DateKey): HabitPair | null {
  if (isPeriodic(a) || isPeriodic(b)) return null;
  const both = rangeKeys(addDays(today, -PAIR_WINDOW), addDays(today, -1)).filter((d) => isScheduled(a, d) && isScheduled(b, d));
  if (both.length < PAIR_MIN_DAYS) return null;
  const sa = both.map((d) => isSuccess(a, getCheckIn(checkIns, a.id, d)));
  const sb = both.map((d) => isSuccess(b, getCheckIn(checkIns, b.id, d)));
  const aDays = sa.filter(Boolean).length;
  const joint = sa.filter((x, i) => x && sb[i]).length;
  return { a, b, r: phi(sa, sb), days: both.length, together: aDays ? Math.round((joint / aDays) * 100) : 0 };
}

/** The habit most linked to `habit` (phi ≥ 0.3), for "often done with" hints and habit stacking. */
export function bestPartner(habit: Habit, habits: Habit[], checkIns: CheckInMap, today: DateKey): HabitPair | null {
  let best: HabitPair | null = null;
  for (const other of habits) {
    if (other.id === habit.id || other.status !== 'active' || other.type === 'quit') continue;
    const p = pairStrength(habit, other, checkIns, today);
    if (p && p.r >= PAIR_MIN_PHI && (!best || p.r > best.r)) best = p;
  }
  return best;
}

/** The routine that already bundles both habits, if any. */
export function sharedRoutine(a: Habit, b: Habit, routines: Routine[]): Routine | null {
  return routines.find((r) => r.habitIds.includes(a.id) && r.habitIds.includes(b.id)) ?? null;
}

/** A two-habit routine draft for a pair: named after both, at the first habit's time of day. */
export function pairRoutineDraft(a: Habit, b: Habit): Omit<Routine, 'id'> {
  const short = (n: string) => (n.length > 18 ? `${n.slice(0, 17).trimEnd()}…` : n);
  return { name: `${short(a.name)} + ${short(b.name)}`, emoji: '🔗', habitIds: [a.id, b.id], timeOfDay: a.timeOfDay };
}
