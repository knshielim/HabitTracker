import { addDays, rangeKeys, weekday } from '../date';
import type { CheckInMap, DateKey, Habit, TimeOfDay } from '../types';
import { avg, pct } from '../utils';
import { getCheckIn, isDue, isPeriodic, isScheduled, isSuccess, periodBounds, periodCount } from './schedule';

export interface Ratio {
  done: number;
  due: number;
  rate: number; // 0-100
}

const ratio = (done: number, due: number): Ratio => ({ done, due, rate: pct(done, due) });

/** Completion ratio for one habit across an inclusive date range. */
export function habitRatio(h: Habit, map: CheckInMap, from: DateKey, to: DateKey, weekStart: 0 | 1 = 1): Ratio {
  const start = from < h.startDate ? h.startDate : from;
  const end = h.endDate && h.endDate < to ? h.endDate : to;
  if (start > end) return ratio(0, 0);
  if (isPeriodic(h)) {
    // Sum min(done, quota) per period, prorating partial periods at the range edges.
    let done = 0;
    let due = 0;
    let d = start;
    const quota = h.schedule.n ?? 1;
    while (d <= end) {
      const [ps, pe] = periodBounds(h, d, weekStart);
      const s = ps < start ? start : ps;
      const e = pe > end ? end : pe;
      const periodLen = rangeKeys(ps, pe).length;
      const overlap = rangeKeys(s, e).length;
      let count = 0;
      for (let x = s; x <= e; x = addDays(x, 1)) if (isSuccess(h, getCheckIn(map, h.id, x))) count++;
      const expected = Math.max(1, Math.round((quota * overlap) / periodLen));
      due += expected;
      done += Math.min(count, expected);
      d = addDays(pe, 1);
    }
    return ratio(done, due);
  }
  let done = 0;
  let due = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue;
    const ci = getCheckIn(map, h.id, d);
    if (ci?.skipped || ci?.frozen) continue;
    due++;
    if (isSuccess(h, ci)) done++;
  }
  return ratio(done, due);
}

/** Overall completion for one day across all active habits. */
export function dayRatio(habits: Habit[], map: CheckInMap, date: DateKey, weekStart: 0 | 1 = 1): Ratio {
  let done = 0;
  let due = 0;
  for (const h of habits) {
    if (h.status !== 'active' || !isDue(h, map, date, weekStart)) continue;
    const ci = getCheckIn(map, h.id, date);
    if (ci?.skipped || ci?.frozen) continue;
    due++;
    if (isSuccess(h, ci)) done++;
  }
  return ratio(done, due);
}

export function rangeRatio(habits: Habit[], map: CheckInMap, from: DateKey, to: DateKey, weekStart: 0 | 1 = 1): Ratio {
  let done = 0;
  let due = 0;
  for (const d of rangeKeys(from, to)) {
    const r = dayRatio(habits, map, d, weekStart);
    done += r.done;
    due += r.due;
  }
  return ratio(done, due);
}

export function dailySeries(habits: Habit[], map: CheckInMap, from: DateKey, to: DateKey, weekStart: 0 | 1 = 1) {
  return rangeKeys(from, to).map((date) => ({ date, ...dayRatio(habits, map, date, weekStart) }));
}

/**
 * Global "show-up" streak: consecutive days where the user completed at least one habit.
 * Today doesn't break it while it's still open. Deliberately forgiving — see DECISIONS.md.
 */
export function globalStreak(map: CheckInMap, today: DateKey, lookback = 3650): { current: number; best: number } {
  const days = new Set<string>();
  let earliest = today;
  for (const ci of Object.values(map)) {
    if (ci.completed && !ci.skipped) {
      days.add(ci.date);
      if (ci.date < earliest) earliest = ci.date;
    }
    if ((ci.skipped || ci.frozen) && ci.date < earliest) earliest = ci.date;
  }
  const neutral = new Set(Object.values(map).filter((c) => c.frozen || c.skipped).map((c) => c.date));
  let current = 0;
  let i = days.has(today) ? 0 : 1;
  for (; i < lookback; i++) {
    const d = addDays(today, -i);
    if (d < earliest) break;
    if (days.has(d)) current++;
    else if (!neutral.has(d)) break;
  }
  let best = 0;
  let run = 0;
  for (let d = earliest; d <= today; d = addDays(d, 1)) {
    if (days.has(d)) run++;
    else if (!neutral.has(d) && d !== today) run = 0;
    best = Math.max(best, run);
  }
  return { current, best: Math.max(best, current) };
}

/** Completion rate grouped by weekday (0=Sun) across a range. */
export function weekdayRates(habits: Habit[], map: CheckInMap, from: DateKey, to: DateKey, weekStart: 0 | 1 = 1) {
  const acc = Array.from({ length: 7 }, () => ({ done: 0, due: 0 }));
  for (const d of rangeKeys(from, to)) {
    const r = dayRatio(habits, map, d, weekStart);
    const w = weekday(d);
    acc[w].done += r.done;
    acc[w].due += r.due;
  }
  return acc.map((a, day) => ({ day, ...ratio(a.done, a.due) }));
}

export function habitWeekdayRates(h: Habit, map: CheckInMap, from: DateKey, to: DateKey) {
  const acc = Array.from({ length: 7 }, () => ({ done: 0, due: 0 }));
  for (const d of rangeKeys(from < h.startDate ? h.startDate : from, to)) {
    if (!isScheduled(h, d)) continue;
    const ci = getCheckIn(map, h.id, d);
    if (ci?.skipped || ci?.frozen) continue;
    const w = weekday(d);
    if (!isPeriodic(h)) acc[w].due++;
    if (isSuccess(h, ci)) {
      acc[w].done++;
      if (isPeriodic(h)) acc[w].due++;
    } else if (isPeriodic(h)) {
      acc[w].due++;
    }
  }
  return acc.map((a, day) => ({ day, ...ratio(a.done, a.due) }));
}

export function timeOfDayRates(habits: Habit[], map: CheckInMap, from: DateKey, to: DateKey, weekStart: 0 | 1 = 1) {
  const slots: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'anytime'];
  return slots.map((slot) => {
    const hs = habits.filter((h) => h.timeOfDay === slot && h.status === 'active');
    let done = 0;
    let due = 0;
    for (const h of hs) {
      const r = habitRatio(h, map, from, to, weekStart);
      done += r.done;
      due += r.due;
    }
    return { slot, count: hs.length, ...ratio(done, due) };
  });
}

/** Average logged value for count/duration habits over a range (only days with a value). */
export function averageValue(h: Habit, map: CheckInMap, from: DateKey, to: DateKey): number {
  const vals: number[] = [];
  for (const d of rangeKeys(from, to)) {
    const ci = getCheckIn(map, h.id, d);
    if (ci && ci.value > 0) vals.push(ci.value);
  }
  return Math.round(avg(vals) * 10) / 10;
}

export function periodProgress(h: Habit, map: CheckInMap, date: DateKey, weekStart: 0 | 1 = 1) {
  return { done: periodCount(h, map, date, weekStart), quota: h.schedule.n ?? 1 };
}

/** Total completions ever. */
export function totalCompletions(map: CheckInMap): number {
  let n = 0;
  for (const ci of Object.values(map)) if (ci.completed && !ci.skipped) n++;
  return n;
}
