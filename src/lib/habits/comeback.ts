import { addDays, diffDays } from '@/lib/date';
import type { CheckInMap, DateKey, Habit } from '@/lib/types';
import { breakSlots, currentBreak, type Slot } from './breaks';
import { ciKey, isScheduled } from './schedule';
import { habitRatio } from './stats';

/**
 * "Welcome back": after a few quiet days, Sprig greets the user instead of showing
 * a wall of broken streaks. It can turn the quiet days (within the backfill limit)
 * into rest days, which is the same thing a break planned in advance would have done,
 * and it suggests one easy habit to restart with.
 *
 * Nothing new is stored: the card is derived from check-ins, and accepting it writes
 * ordinary rest days, so undo, export and the streak engine stay unchanged.
 */

/** Quiet days needed before the card appears. Two missed days is "never miss twice" territory. */
export const AWAY_MIN_DAYS = 3;
/** How far back we look for the last sign of life. */
export const AWAY_LOOKBACK = 30;

export interface AwayStretch {
  /** First and last quiet day (both before today). */
  from: DateKey;
  to: DateKey;
  days: number;
  /** Habit/day pairs that can still become rest days (inside the backfill window). */
  slots: Slot[];
}

const active = (habits: Habit[]) => habits.filter((h) => h.status === 'active');

/** Did the user touch any habit that day (done, partly done, rested or noted)? Auto-freezes don't count. */
function touched(habits: Habit[], map: CheckInMap, date: DateKey): boolean {
  return habits.some((h) => {
    const ci = map[ciKey(h.id, date)];
    return !!ci && (ci.completed || ci.skipped || ci.value > 0 || !!ci.note || !!ci.mood);
  });
}

/**
 * The quiet stretch that ended yesterday, or null when there isn't one worth mentioning:
 * fewer than AWAY_MIN_DAYS quiet days, nothing ever logged before (a brand-new user),
 * something already logged today, or a planned break in progress.
 */
export function awayStretch(habits: Habit[], map: CheckInMap, today: DateKey, backfillDays: number): AwayStretch | null {
  const list = active(habits);
  if (list.length === 0) return null;
  if (touched(habits, map, today)) return null;
  if (currentBreak(habits, map, today)) return null;

  const to = addDays(today, -1);
  let from: DateKey | null = null;
  let sawLife = false;
  let scheduledAny = false;
  for (let i = 1; i <= AWAY_LOOKBACK; i++) {
    const d = addDays(today, -i);
    if (touched(habits, map, d)) {
      sawLife = true;
      break;
    }
    if (list.some((h) => h.startDate <= d && isScheduled(h, d))) scheduledAny = true;
    from = d;
  }
  if (!sawLife || !from || !scheduledAny) return null;
  const days = diffDays(from, to) + 1;
  if (days < AWAY_MIN_DAYS) return null;

  const earliest = addDays(today, -Math.max(0, backfillDays));
  const slotFrom = from < earliest ? earliest : from;
  const slots = slotFrom <= to ? breakSlots(list, map, slotFrom, to).filter((s) => {
    const h = list.find((x) => x.id === s.habitId);
    return !!h && h.startDate <= s.date;
  }) : [];
  return { from, to, days, slots };
}

/**
 * The habit most likely to give an easy first win today: due today, not done yet,
 * with the best completion rate over the 30 days before the quiet stretch. Habits with
 * a tiny version get a small boost, because "one page" is easier to restart than "30 pages".
 */
export function restartHabit(habits: Habit[], map: CheckInMap, today: DateKey, before: DateKey, weekStart: 0 | 1 = 1): Habit | null {
  const due = active(habits).filter((h) => h.type !== 'quit' && isScheduled(h, today) && !map[ciKey(h.id, today)]?.completed);
  if (due.length === 0) return null;
  const end = addDays(before, -1);
  const start = addDays(end, -29);
  let best: Habit | null = null;
  let bestScore = -1;
  for (const h of due) {
    const score = habitRatio(h, map, start, end, weekStart).rate + (h.tinyVersion ? 10 : 0);
    if (score > bestScore || (score === bestScore && best && h.order < best.order)) {
      best = h;
      bestScore = score;
    }
  }
  return best;
}
