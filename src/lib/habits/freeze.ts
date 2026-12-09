import { addDays } from '../date';
import type { CheckIn, CheckInMap, DateKey, Habit } from '../types';
import { ciKey, getCheckIn, isPeriodic, isScheduled } from './schedule';
import { computeStreak } from './streaks';

export const MAX_FREEZE_TOKENS = 3;
export const FREEZE_EVERY = 7;
/** Only streaks at least this long are worth protecting automatically. */
export const FREEZE_MIN_STREAK = 3;

/**
 * After a completion: if the habit's streak just hit a multiple of 7, award a token
 * (once per milestone, max 3 held). Returns the award key or null.
 */
export function freezeAwardFor(
  h: Habit,
  map: CheckInMap,
  date: DateKey,
  awarded: string[],
  tokens: number,
  weekStart: 0 | 1 = 1,
): string | null {
  if (tokens >= MAX_FREEZE_TOKENS || isPeriodic(h)) return null;
  const s = computeStreak(h, map, date, weekStart);
  if (s.current === 0 || s.current % FREEZE_EVERY !== 0) return null;
  const key = `${h.id}|${date}|${s.current}`;
  return awarded.includes(key) ? null : key;
}

export interface FreezeResult {
  checkIns: CheckIn[];
  saved: { habit: Habit; streak: number }[];
}

/**
 * Auto-apply freeze tokens to protect streaks that would break because yesterday
 * was missed. Biggest streaks are protected first. Pure — returns new check-ins.
 */
export function autoApplyFreezes(
  habits: Habit[],
  map: CheckInMap,
  today: DateKey,
  tokens: number,
  weekStart: 0 | 1 = 1,
  now = Date.now(),
): FreezeResult {
  const yesterday = addDays(today, -1);
  const candidates: { habit: Habit; streak: number }[] = [];
  for (const h of habits) {
    if (h.status !== 'active' || isPeriodic(h) || !isScheduled(h, yesterday)) continue;
    const ci = getCheckIn(map, h.id, yesterday);
    if (ci && (ci.completed || ci.skipped || ci.frozen)) continue;
    // Streak as seen from yesterday: pending + atRisk means it would break today.
    const s = computeStreak(h, map, yesterday, weekStart);
    if (s.atRisk && s.current >= FREEZE_MIN_STREAK) candidates.push({ habit: h, streak: s.current });
  }
  candidates.sort((a, b) => b.streak - a.streak);
  const saved = candidates.slice(0, tokens);
  return {
    saved,
    checkIns: saved.map(({ habit }) => ({
      id: `frz-${ciKey(habit.id, yesterday)}`,
      habitId: habit.id,
      date: yesterday,
      value: 0,
      completed: false,
      frozen: true,
      createdAt: now,
    })),
  };
}
