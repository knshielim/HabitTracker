import { addDays, rangeKeys, startOfWeekKey } from '../date';
import { computeStreak } from '../habits/streaks';
import { dayRatio, globalStreak } from '../habits/stats';
import { getCheckIn, isSuccess } from '../habits/schedule';
import type { DateKey, ProfileData } from '../types';

/** Pre-computed facts used by achievements, XP and insights. */
export interface GameContext {
  today: DateKey;
  totalCompletions: number;
  habitCount: number;
  activeHabitCount: number;
  bestHabitStreak: number;
  currentGlobalStreak: number;
  bestGlobalStreak: number;
  perfectDays: number;
  perfectWeeks: number;
  earlyCheckIns: number;
  lateCheckIns: number;
  comebacks: number;
  notes: number;
  moods: number;
  journalEntries: number;
  weeklyReviews: number;
  focusMinutes: number;
  focusSessions: number;
  challengesCompleted: number;
  routines: number;
  categoriesUsed: number;
  freezesUsed: number;
  restDays: number;
  /** Max completions of a category (e.g. learning). */
  completionsByCategory: Record<string, number>;
  /** Days a water-like habit hit its target. */
  hydrationDays: number;
  quitBest: number;
  countTotal: number;
}

const WATER = /water|hydrat|glass/i;

export function buildContext(data: ProfileData, today: DateKey): GameContext {
  const ws = data.profile.settings.weekStart;
  const habits = data.habits;
  const byId = new Map(habits.map((h) => [h.id, h]));
  const cis = Object.values(data.checkIns);

  let early = 0;
  let late = 0;
  let notes = 0;
  let moods = 0;
  let total = 0;
  let freezes = 0;
  let rests = 0;
  let hydration = 0;
  let countTotal = 0;
  const byCat: Record<string, number> = {};
  const activeDays = new Set<string>();
  let firstDay = today;

  for (const c of cis) {
    if (c.frozen) freezes++;
    if (c.skipped) rests++;
    if (c.note) notes++;
    if (c.mood) moods++;
    if (!c.completed || c.skipped) continue;
    total++;
    activeDays.add(c.date);
    if (c.date < firstDay) firstDay = c.date;
    const hour = new Date(c.createdAt).getHours();
    if (c.createdAt && hour < 8 && hour >= 4) early++;
    if (c.createdAt && (hour >= 22 || hour < 2)) late++;
    const h = byId.get(c.habitId);
    if (h) {
      byCat[h.category] = (byCat[h.category] ?? 0) + 1;
      if (h.type === 'count' && WATER.test(h.name + (h.unit ?? ''))) hydration++;
      if (h.type === 'count') countTotal += c.value;
    }
  }

  // Comebacks: an active day after ≥3 inactive days.
  const sortedDays = [...activeDays].sort();
  let comebacks = 0;
  for (let i = 1; i < sortedDays.length; i++) {
    const gap = rangeKeys(sortedDays[i - 1], sortedDays[i]).length - 2;
    if (gap >= 3) comebacks++;
  }

  // Perfect days & weeks over the last year of activity.
  let perfectDays = 0;
  const perfectByWeek = new Map<string, { perfect: number; days: number }>();
  const start = firstDay < addDays(today, -400) ? addDays(today, -400) : firstDay;
  if (habits.length) {
    for (const d of rangeKeys(start, today)) {
      const r = dayRatio(habits, data.checkIns, d, ws);
      const wk = startOfWeekKey(d, ws);
      const w = perfectByWeek.get(wk) ?? { perfect: 0, days: 0 };
      w.days++;
      if (r.due > 0 && r.done === r.due) {
        perfectDays++;
        w.perfect++;
      }
      perfectByWeek.set(wk, w);
    }
  }
  const perfectWeeks = [...perfectByWeek.values()].filter((w) => w.days === 7 && w.perfect === 7).length;

  let bestHabitStreak = 0;
  let quitBest = 0;
  for (const h of habits) {
    const s = computeStreak(h, data.checkIns, today, ws);
    const best = s.unit === 'day' ? s.best : s.best * 7;
    bestHabitStreak = Math.max(bestHabitStreak, s.unit === 'day' ? s.best : 0);
    if (h.type === 'quit') quitBest = Math.max(quitBest, best);
  }
  const g = globalStreak(data.checkIns, today);

  return {
    today,
    totalCompletions: total,
    habitCount: habits.length,
    activeHabitCount: habits.filter((h) => h.status === 'active').length,
    bestHabitStreak,
    currentGlobalStreak: g.current,
    bestGlobalStreak: g.best,
    perfectDays,
    perfectWeeks,
    earlyCheckIns: early,
    lateCheckIns: late,
    comebacks,
    notes,
    moods: moods + Object.values(data.dayLogs).filter((d) => d.mood).length,
    journalEntries: data.journal.length,
    weeklyReviews: data.journal.filter((j) => j.type === 'weekly-review').length,
    focusMinutes: data.focusSessions.reduce((a, s) => a + s.minutes, 0),
    focusSessions: data.focusSessions.length,
    challengesCompleted: data.challenges.filter((c) => c.status === 'completed').length,
    routines: data.routines.length,
    categoriesUsed: new Set(habits.map((h) => h.category)).size,
    freezesUsed: freezes,
    restDays: rests,
    completionsByCategory: byCat,
    hydrationDays: hydration,
    quitBest,
    countTotal,
  };
}

/** Convenience used by tests: was a habit completed on a date? */
export function wasDone(data: ProfileData, habitId: string, date: DateKey) {
  const h = data.habits.find((x) => x.id === habitId);
  return h ? isSuccess(h, getCheckIn(data.checkIns, habitId, date)) : false;
}
