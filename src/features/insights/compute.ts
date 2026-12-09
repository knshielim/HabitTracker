import { CATEGORIES, TIMES_OF_DAY } from '@/lib/categories';
import { addDays, formatDate, startOfWeekKey, weekday, weekdayNames } from '@/lib/date';
import { dailySeries, globalStreak, habitRatio, timeOfDayRates } from '@/lib/habits/stats';
import { computeStreak, type StreakResult } from '@/lib/habits/streaks';
import type { Category, DateKey, Habit, ProfileData, TimeOfDay } from '@/lib/types';
import { pct } from '@/lib/utils';

export type RangeKey = '7d' | '30d' | '90d' | '1y';

export const RANGES: Record<RangeKey, { days: number; label: string; long: string }> = {
  '7d': { days: 7, label: '7d', long: 'the last 7 days' },
  '30d': { days: 30, label: '30d', long: 'the last 30 days' },
  '90d': { days: 90, label: '90d', long: 'the last 90 days' },
  '1y': { days: 365, label: '1y', long: 'the last year' },
};

export interface SeriesPoint { key: DateKey; label: string; full: string; rate: number; done: number; due: number }
export interface HabitBar { habit: Habit; rate: number; done: number; due: number }
export interface CategorySlice { category: Category; label: string; emoji: string; done: number; share: number }
export interface WeekdayBar { day: number; short: string; long: string; rate: number; due: number }
export interface SlotBar { slot: TimeOfDay; label: string; emoji: string; rate: number; due: number; count: number }
export interface StreakRow { habit: Habit; streak: StreakResult }

export interface InsightsView {
  from: DateKey;
  to: DateKey;
  bucket: 'day' | 'week';
  rate: number;
  done: number;
  due: number;
  checkIns: number;
  showUp: { current: number; best: number };
  series: SeriesPoint[];
  byHabit: HabitBar[];
  byCategory: CategorySlice[];
  byWeekday: WeekdayBar[];
  bestWeekday: WeekdayBar | null;
  byTime: SlotBar[];
  streaks: StreakRow[];
}

/** Number of distinct days with at least one logged check-in. */
export function trackedDays(data: ProfileData): number {
  const days = new Set<string>();
  for (const ci of Object.values(data.checkIns)) if (ci.completed || ci.skipped || ci.value > 0) days.add(ci.date);
  return days.size;
}

/** All the aggregates the Insights page renders, for an inclusive range ending today. */
export function computeInsightsView(data: ProfileData, today: DateKey, range: RangeKey): InsightsView {
  const ws = data.profile.settings.weekStart;
  const from = addDays(today, -(RANGES[range].days - 1));
  const to = today;
  const active = data.habits.filter((h) => h.status === 'active');
  const daily = dailySeries(active, data.checkIns, from, to, ws);

  const done = daily.reduce((a, d) => a + d.done, 0);
  const due = daily.reduce((a, d) => a + d.due, 0);

  const bucket: InsightsView['bucket'] = RANGES[range].days > 31 ? 'week' : 'day';
  let series: SeriesPoint[];
  if (bucket === 'day') {
    series = daily.map((d) => ({
      key: d.date,
      label: formatDate(d.date, range === '7d' ? { weekday: 'short' } : { month: 'short', day: 'numeric' }),
      full: formatDate(d.date, { weekday: 'long', month: 'long', day: 'numeric' }),
      rate: d.rate,
      done: d.done,
      due: d.due,
    }));
  } else {
    const weeks = new Map<DateKey, { done: number; due: number }>();
    for (const d of daily) {
      const k = startOfWeekKey(d.date, ws);
      const w = weeks.get(k) ?? { done: 0, due: 0 };
      w.done += d.done;
      w.due += d.due;
      weeks.set(k, w);
    }
    series = [...weeks.entries()].map(([k, w]) => ({
      key: k,
      label: formatDate(k, { month: 'short', day: 'numeric' }),
      full: `Week of ${formatDate(k, { month: 'long', day: 'numeric' })}`,
      rate: pct(w.done, w.due),
      done: w.done,
      due: w.due,
    }));
  }

  const byHabit = active
    .map((habit) => ({ habit, ...habitRatio(habit, data.checkIns, from, to, ws) }))
    .filter((r) => r.due > 0)
    .sort((a, b) => b.rate - a.rate || b.done - a.done);

  let checkIns = 0;
  const catDone = new Map<Category, number>();
  const habitById = new Map(data.habits.map((h) => [h.id, h]));
  for (const ci of Object.values(data.checkIns)) {
    if (ci.date < from || ci.date > to || !ci.completed || ci.skipped) continue;
    checkIns++;
    const h = habitById.get(ci.habitId);
    if (h) catDone.set(h.category, (catDone.get(h.category) ?? 0) + 1);
  }
  const byCategory = [...catDone.entries()]
    .map(([category, n]) => ({ category, label: CATEGORIES[category].label, emoji: CATEGORIES[category].emoji, done: n, share: pct(n, checkIns) }))
    .sort((a, b) => b.done - a.done);

  const longNames = weekdayNames(0, 'long');
  const shortNames = weekdayNames(0, 'short');
  const wd = Array.from({ length: 7 }, () => ({ done: 0, due: 0 }));
  for (const d of daily) {
    const w = weekday(d.date);
    wd[w].done += d.done;
    wd[w].due += d.due;
  }
  const order = Array.from({ length: 7 }, (_, i) => (i + ws) % 7);
  const byWeekday = order.map((day) => ({ day, short: shortNames[day], long: longNames[day], rate: pct(wd[day].done, wd[day].due), due: wd[day].due }));
  const withData = byWeekday.filter((d) => d.due > 0);
  const bestWeekday = withData.length ? withData.reduce((a, b) => (b.rate > a.rate ? b : a)) : null;

  const byTime = timeOfDayRates(active, data.checkIns, from, to, ws)
    .filter((r) => r.count > 0)
    .map((r) => ({ slot: r.slot, label: TIMES_OF_DAY[r.slot].label, emoji: TIMES_OF_DAY[r.slot].emoji, rate: r.rate, due: r.due, count: r.count }));

  const streaks = active
    .map((habit) => ({ habit, streak: computeStreak(habit, data.checkIns, today, ws) }))
    .sort((a, b) => b.streak.current - a.streak.current || b.streak.best - a.streak.best);

  return {
    from,
    to,
    bucket,
    rate: pct(done, due),
    done,
    due,
    checkIns,
    showUp: globalStreak(data.checkIns, today),
    series,
    byHabit,
    byCategory,
    byWeekday,
    bestWeekday,
    byTime,
    streaks,
  };
}

export interface HabitTrend { habit: Habit; recent: number; before: number; delta: number }

/** Two-week vs previous two-week completion change per active habit (largest gain first). */
export function habitTrends(data: ProfileData, today: DateKey): HabitTrend[] {
  const ws = data.profile.settings.weekStart;
  return data.habits
    .filter((h) => h.status === 'active')
    .map((habit) => {
      const r = habitRatio(habit, data.checkIns, addDays(today, -14), addDays(today, -1), ws);
      const b = habitRatio(habit, data.checkIns, addDays(today, -28), addDays(today, -15), ws);
      return { habit, recent: r.rate, before: b.rate, delta: r.rate - b.rate, ok: r.due >= 3 && b.due >= 3 };
    })
    .filter((t) => t.ok)
    .map(({ ok: _ok, ...t }) => t)
    .sort((a, b) => b.delta - a.delta);
}
