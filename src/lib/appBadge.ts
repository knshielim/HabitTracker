import { dayRatio } from '@/lib/habits/stats';
import type { CheckInMap, DateKey, Habit } from '@/lib/types';

/**
 * App icon badge: when Sprig is installed, its icon shows how many habits are still left
 * today (the Badging API). It clears itself once the day is done, so the badge is a quiet
 * reminder rather than a notification. Browsers without the API simply ignore it.
 */
type BadgeNavigator = Navigator & {
  setAppBadge?: (n?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/** Habits still to do today: due, active, not rested or frozen, and not yet done. */
export function habitsLeft(
  habits: Habit[],
  map: CheckInMap,
  today: DateKey,
  weekStart: 0 | 1,
): number {
  const r = dayRatio(habits, map, today, weekStart);
  return Math.max(0, r.due - r.done);
}

export function badgeSupported(
  nav: Navigator | undefined = typeof navigator === 'undefined' ? undefined : navigator,
): boolean {
  return !!nav && typeof (nav as BadgeNavigator).setAppBadge === 'function';
}

/** Sets or clears the badge. Returns what it did, which keeps it easy to test. */
export async function syncAppBadge(
  count: number,
  enabled: boolean,
  nav: Navigator | undefined = typeof navigator === 'undefined' ? undefined : navigator,
): Promise<'set' | 'cleared' | 'unsupported'> {
  const n = nav as BadgeNavigator | undefined;
  if (!n || typeof n.setAppBadge !== 'function') return 'unsupported';
  try {
    if (enabled && count > 0) {
      await n.setAppBadge(count);
      return 'set';
    }
    if (typeof n.clearAppBadge === 'function') await n.clearAppBadge();
    else await n.setAppBadge(0);
    return 'cleared';
  } catch {
    // Some browsers expose the API but refuse outside an installed app.
    return 'unsupported';
  }
}
