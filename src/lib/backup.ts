import type { CheckInMap } from '@/lib/types';

/**
 * Sprig keeps everything in this browser, so clearing site data wipes it. This module
 * decides when to gently suggest downloading a backup. The timestamps are per-device
 * conveniences kept in localStorage (a backup is a file on *this* device), not in the store.
 */
export const LAST_BACKUP_KEY = 'sprig:last-backup';
export const BACKUP_SNOOZE_KEY = 'sprig:backup-snoozed-until';

const DAY = 86_400_000;
/** Nudge once this many check-ins exist that no backup has captured… */
export const NUDGE_MIN_CHECKINS = 30;
/** …and the last backup (if any) is at least this old. */
export const NUDGE_MIN_DAYS = 14;
/** "Later" hides the nudge for this long. */
export const SNOOZE_DAYS = 7;

export interface BackupStatus {
  /** Check-ins logged since the last backup (all of them if there's never been one). */
  unsaved: number;
  /** Whole days since the last backup, or null if there's never been one. */
  daysSince: number | null;
  /** Whether the dashboard should show the nudge right now. */
  due: boolean;
}

/**
 * Seeded demo check-ins (ids starting `ci-`) never count: nobody needs to back up sample data.
 * Real check-ins get `c_` ids from the store.
 */
export function backupStatus(
  checkIns: CheckInMap,
  lastBackup: number | null,
  snoozedUntil: number | null,
  now: number,
): BackupStatus {
  let unsaved = 0;
  for (const c of Object.values(checkIns)) {
    if (c.id.startsWith('ci-')) continue;
    if (!c.completed && !c.skipped && !c.note && !c.mood) continue;
    if (lastBackup === null || c.createdAt > lastBackup) unsaved++;
  }
  const daysSince = lastBackup === null ? null : Math.max(0, Math.floor((now - lastBackup) / DAY));
  const snoozed = snoozedUntil !== null && now < snoozedUntil;
  const due =
    !snoozed &&
    unsaved >= NUDGE_MIN_CHECKINS &&
    (daysSince === null || daysSince >= NUDGE_MIN_DAYS);
  return { unsaved, daysSince, due };
}

function read(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function write(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* private mode: the nudge may simply come back next visit */
  }
}

export const readLastBackup = () => read(LAST_BACKUP_KEY);
export const readBackupSnooze = () => read(BACKUP_SNOOZE_KEY);
export const markBackedUp = (now = Date.now()) => write(LAST_BACKUP_KEY, now);
export const snoozeBackup = (now = Date.now()) => write(BACKUP_SNOOZE_KEY, now + SNOOZE_DAYS * DAY);
