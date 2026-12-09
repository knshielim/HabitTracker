import { addDays } from '../date';
import type { CheckInMap, DateKey, Habit } from '../types';
import { getCheckIn, isPeriodic, isScheduled, isSuccess, periodBounds, periodCount } from './schedule';

export interface StreakResult {
  current: number;
  best: number;
  unit: 'day' | 'week' | 'month';
  /** True when today is still open and the streak would continue if completed. */
  pendingToday: boolean;
  /** True when the streak is ≥ 1 and today is scheduled but not yet done. */
  atRisk: boolean;
}

type DayState = 'done' | 'missed' | 'neutral';

function dayState(h: Habit, map: CheckInMap, date: DateKey): DayState {
  const ci = getCheckIn(map, h.id, date);
  if (ci?.skipped || ci?.frozen) return 'neutral';
  if (isSuccess(h, ci)) return 'done';
  return 'missed';
}

/**
 * Compute current + best streak for a habit, respecting its schedule, rest days
 * (skips), freezes, start/end dates and the user's today (which already
 * accounts for the day-rollover hour).
 *
 * - Fixed schedules count scheduled days; unscheduled days are ignored.
 * - Skipped and frozen days are neutral: they neither extend nor break a streak.
 * - Today never breaks a streak — it's still in progress.
 * - Periodic habits (N× per week/month) count consecutive periods that met the quota.
 */
export function computeStreak(h: Habit, map: CheckInMap, today: DateKey, weekStart: 0 | 1 = 1): StreakResult {
  if (isPeriodic(h)) return periodicStreak(h, map, today, weekStart);

  const end = h.endDate && h.endDate < today ? h.endDate : today;
  let best = 0;
  let run = 0;
  // Walk forward from start date to compute best; current is the trailing run.
  for (let d = h.startDate; d <= end; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue;
    const s = dayState(h, map, d);
    if (s === 'done') {
      run++;
      if (run > best) best = run;
    } else if (s === 'missed') {
      if (d === today) continue; // today is still open
      run = 0;
    }
  }
  const todayScheduled = isScheduled(h, today) && end === today;
  const todayState = todayScheduled ? dayState(h, map, today) : 'neutral';
  const pendingToday = todayScheduled && todayState === 'missed';
  return {
    current: run,
    best,
    unit: 'day',
    pendingToday,
    atRisk: pendingToday && run > 0 && h.status === 'active',
  };
}

function periodicStreak(h: Habit, map: CheckInMap, today: DateKey, weekStart: 0 | 1): StreakResult {
  const unit = h.schedule.kind === 'timesPerMonth' ? 'month' : 'week';
  const quota = h.schedule.n ?? 1;
  const end = h.endDate && h.endDate < today ? h.endDate : today;
  let [pStart, pEnd] = periodBounds(h, h.startDate, weekStart);
  let best = 0;
  let run = 0;
  let currentMet = false;
  while (pStart <= end) {
    const count = periodCount(h, map, pStart, weekStart);
    const met = count >= quota;
    const isCurrent = pEnd >= end;
    // A period with only neutral days (all skipped/frozen) is neutral.
    let neutral = false;
    if (!met) {
      let anyNeutral = false;
      for (let d = pStart; d <= pEnd; d = addDays(d, 1)) {
        const ci = getCheckIn(map, h.id, d);
        if (ci?.skipped || ci?.frozen) anyNeutral = true;
      }
      neutral = anyNeutral;
    }
    if (met) {
      run++;
      best = Math.max(best, run);
      if (isCurrent) currentMet = true;
    } else if (!isCurrent && !neutral) {
      run = 0;
    }
    const next = addDays(pEnd, 1);
    [pStart, pEnd] = periodBounds(h, next, weekStart);
  }
  const pendingToday = !currentMet && end === today;
  return { current: run, best, unit, pendingToday, atRisk: pendingToday && run > 0 && h.status === 'active' };
}

/**
 * Days since the habit was last completed — used by "fresh start" copy and
 * the comeback achievement. Returns Infinity if never completed.
 */
export function daysSinceLastSuccess(h: Habit, map: CheckInMap, today: DateKey, lookback = 400): number {
  for (let i = 0; i <= lookback; i++) {
    const d = addDays(today, -i);
    if (d < h.startDate) break;
    if (isSuccess(h, getCheckIn(map, h.id, d))) return i;
  }
  return Infinity;
}

/**
 * "Never miss twice": the habit was scheduled yesterday and genuinely missed
 * (not rested or frozen), and today is scheduled and not done yet.
 */
export function missedYesterday(h: Habit, map: CheckInMap, today: DateKey): boolean {
  if (h.status !== 'active' || isPeriodic(h)) return false;
  const y = addDays(today, -1);
  if (!isScheduled(h, y) || !isScheduled(h, today)) return false;
  return dayState(h, map, y) === 'missed' && !isSuccess(h, getCheckIn(map, h.id, today));
}
