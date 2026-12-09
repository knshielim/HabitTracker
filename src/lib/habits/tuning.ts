import { addDays } from '../date';
import type { CheckInMap, DateKey, Habit } from '../types';
import { getCheckIn, isScheduled } from './schedule';

export interface TuningSuggestion {
  habit: Habit;
  direction: 'raise' | 'lower';
  from: number;
  to: number;
  reason: string;
}

/**
 * Difficulty auto-tuning for count/duration habits:
 * - Hit the target on every scheduled day of the last 14 → suggest +~20%.
 * - Average under 30% of target over the last 14 scheduled days → suggest ~-30%.
 */
export function tuningSuggestion(h: Habit, map: CheckInMap, today: DateKey, window = 14): TuningSuggestion | null {
  if ((h.type !== 'count' && h.type !== 'duration') || !h.target || h.status !== 'active') return null;
  const values: number[] = [];
  for (let i = 1; values.length < window && i < window * 4; i++) {
    const d = addDays(today, -i);
    if (d < h.startDate) break;
    if (!isScheduled(h, d)) continue;
    const ci = getCheckIn(map, h.id, d);
    if (ci?.skipped || ci?.frozen) continue;
    values.push(ci?.value ?? 0);
  }
  if (values.length < window) return null;
  const target = h.target;
  const step = h.step ?? 1;
  const roundTo = (n: number) => Math.max(step, Math.round(n / step) * step);
  if (values.every((v) => v >= target)) {
    const to = Math.max(target + step, roundTo(target * 1.2));
    return { habit: h, direction: 'raise', from: target, to, reason: `You've hit ${target} ${h.unit ?? ''} every day for two weeks.`.replace('  ', ' ') };
  }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (mean / target < 0.3) {
    const to = Math.min(target - step, roundTo(Math.max(mean * 1.5, target * 0.5)));
    if (to <= 0 || to >= target) return null;
    return { habit: h, direction: 'lower', from: target, to, reason: `You've averaged ${Math.round(mean)} of ${target} lately — a smaller target builds momentum.` };
  }
  return null;
}
