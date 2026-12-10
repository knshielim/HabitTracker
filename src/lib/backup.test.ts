import type { CheckIn, CheckInMap } from '@/lib/types';
import {
  backupStatus,
  markBackedUp,
  NUDGE_MIN_CHECKINS,
  readBackupSnooze,
  readLastBackup,
  snoozeBackup,
  SNOOZE_DAYS,
} from './backup';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 10, 12);

function map(
  n: number,
  opts: { createdAt?: number; prefix?: string; completed?: boolean } = {},
): CheckInMap {
  const out: CheckInMap = {};
  for (let i = 0; i < n; i++) {
    const c: CheckIn = {
      id: `${opts.prefix ?? 'c_'}${i}`,
      habitId: 'h',
      date: `2026-11-${String((i % 28) + 1).padStart(2, '0')}`,
      value: 1,
      completed: opts.completed ?? true,
      createdAt: opts.createdAt ?? NOW - DAY,
    };
    out[`h|${c.date}|${i}`] = c;
  }
  return out;
}

describe('backupStatus', () => {
  it('stays quiet for a brand-new garden', () => {
    expect(backupStatus(map(5), null, null, NOW)).toEqual({
      unsaved: 5,
      daysSince: null,
      due: false,
    });
  });

  it('nudges once enough real check-ins have never been backed up', () => {
    const s = backupStatus(map(NUDGE_MIN_CHECKINS), null, null, NOW);
    expect(s.due).toBe(true);
    expect(s.unsaved).toBe(NUDGE_MIN_CHECKINS);
  });

  it('ignores seeded demo check-ins and empty placeholder rows', () => {
    expect(backupStatus(map(200, { prefix: 'ci-' }), null, null, NOW).unsaved).toBe(0);
    expect(backupStatus(map(40, { completed: false }), null, null, NOW).unsaved).toBe(0);
  });

  it('only counts check-ins logged after the last backup', () => {
    const last = NOW - 20 * DAY;
    const checkIns = {
      ...map(40, { createdAt: last - DAY }),
      ...map(10, { createdAt: last + DAY, prefix: 'c_new' }),
    };
    const s = backupStatus(checkIns, last, null, NOW);
    expect(s.unsaved).toBe(10);
    expect(s.daysSince).toBe(20);
    expect(s.due).toBe(false);
  });

  it('waits until the last backup is two weeks old', () => {
    const recent = backupStatus(map(50), NOW - 10 * DAY - DAY / 2, null, NOW);
    expect(recent.daysSince).toBe(10);
    expect(recent.due).toBe(false);
    expect(backupStatus(map(50), NOW - 14 * DAY, null, NOW).due).toBe(true);
  });

  it('respects a snooze until it runs out', () => {
    expect(backupStatus(map(50), null, NOW + DAY, NOW).due).toBe(false);
    expect(backupStatus(map(50), null, NOW - 1, NOW).due).toBe(true);
  });
});

describe('backup timestamps', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips the last backup and the snooze through localStorage', () => {
    expect(readLastBackup()).toBeNull();
    markBackedUp(NOW);
    expect(readLastBackup()).toBe(NOW);
    snoozeBackup(NOW);
    expect(readBackupSnooze()).toBe(NOW + SNOOZE_DAYS * DAY);
  });

  it('treats junk values as missing', () => {
    localStorage.setItem('sprig:last-backup', 'soon');
    expect(readLastBackup()).toBeNull();
  });
});
