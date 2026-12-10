import { addDays } from '../date';
import type { CheckInMap, DateKey } from '../types';

export type CompanionStage = 0 | 1 | 2 | 3 | 4 | 5;
export const STAGE_NAMES = ['Seed', 'Sprout', 'Seedling', 'Young plant', 'Blooming', 'Flourishing'] as const;

/** Stage grows with level: 1, 3, 6, 10, 15 thresholds. */
export function companionStage(level: number): CompanionStage {
  if (level >= 15) return 5;
  if (level >= 10) return 4;
  if (level >= 6) return 3;
  if (level >= 3) return 2;
  if (level >= 2) return 1;
  return 0;
}

/**
 * Wilt 0–1 based on inactivity. Never dies — it just droops until you come back.
 * 0 days → 0, 1 day → 0, 2 days → 0.35, 3 days → 0.6, 5+ days → 1.
 */
export function companionWilt(map: CheckInMap, today: DateKey): { wilt: number; daysAway: number } {
  const active = new Set(Object.values(map).filter((c) => c.completed).map((c) => c.date));
  let daysAway = 0;
  for (let i = 0; i < 30; i++) {
    if (active.has(addDays(today, -i))) break;
    daysAway = i + 1;
  }
  if (active.size === 0) return { wilt: 0, daysAway: 0 };
  // Today not yet checked in doesn't count against you.
  const away = Math.max(0, daysAway - 1);
  const wilt = away <= 1 ? 0 : away === 2 ? 0.35 : away === 3 ? 0.6 : away === 4 ? 0.8 : 1;
  return { wilt, daysAway: away };
}

/** A one-line mood for the companion. `tinyToday` = tiny versions logged today. */
export function companionMood(wilt: number, todayRate: number, tinyToday = 0): string {
  if (wilt >= 0.6) return 'is feeling a little droopy — one check-in will perk it right up.';
  if (wilt > 0) return 'misses you. A small win today would help it stretch.';
  if (todayRate >= 100) return 'is absolutely glowing. Perfect day!';
  if (tinyToday > 0) return 'loves a small step. Tiny roots still hold the soil.';
  if (todayRate >= 50) return 'is soaking up the sunshine.';
  return 'is ready to grow with you today.';
}
