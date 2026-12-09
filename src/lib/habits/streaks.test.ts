import { ci, doneOn, makeHabit, mapOf } from '@/test/factories';
import { rangeKeys } from '../date';
import { computeStreak, daysSinceLastSuccess } from './streaks';

const TODAY = '2024-06-10'; // Monday

describe('computeStreak — daily habits', () => {
  const h = makeHabit({ startDate: '2024-06-01' });

  it('is zero with no check-ins', () => {
    expect(computeStreak(h, {}, TODAY)).toMatchObject({ current: 0, best: 0, atRisk: false });
  });

  it('counts consecutive days ending yesterday without breaking on an open today', () => {
    const m = mapOf(...doneOn('h1', rangeKeys('2024-06-05', '2024-06-09')));
    const s = computeStreak(h, m, TODAY);
    expect(s.current).toBe(5);
    expect(s.pendingToday).toBe(true);
    expect(s.atRisk).toBe(true);
  });

  it('includes today once completed', () => {
    const m = mapOf(...doneOn('h1', rangeKeys('2024-06-05', TODAY)));
    expect(computeStreak(h, m, TODAY)).toMatchObject({ current: 6, atRisk: false, pendingToday: false });
  });

  it('breaks on a missed past day and tracks best', () => {
    const m = mapOf(...doneOn('h1', ['2024-06-01', '2024-06-02', '2024-06-03', '2024-06-04', '2024-06-06', '2024-06-07']));
    const s = computeStreak(h, m, TODAY);
    expect(s.current).toBe(0);
    expect(s.best).toBe(4);
  });

  it('treats skipped rest days as neutral', () => {
    const m = mapOf(
      ...doneOn('h1', ['2024-06-07', '2024-06-09']),
      ci('h1', '2024-06-08', { skipped: true, completed: false, value: 0 }),
    );
    expect(computeStreak(h, m, TODAY).current).toBe(2);
  });

  it('treats frozen days as neutral', () => {
    const m = mapOf(...doneOn('h1', ['2024-06-07', '2024-06-09']), ci('h1', '2024-06-08', { frozen: true, completed: false, value: 0 }));
    expect(computeStreak(h, m, TODAY).current).toBe(2);
  });

  it('ignores an incomplete check-in (partial count) as a miss', () => {
    const m = mapOf(...doneOn('h1', ['2024-06-08']), ci('h1', '2024-06-09', { completed: false, value: 3 }));
    expect(computeStreak(h, m, TODAY).current).toBe(0);
  });

  it('does not count days before the start date', () => {
    const late = makeHabit({ startDate: '2024-06-09' });
    const m = mapOf(...doneOn('h1', ['2024-06-09']));
    expect(computeStreak(late, m, TODAY).current).toBe(1);
  });

  it('stops at the end date', () => {
    const ended = makeHabit({ startDate: '2024-06-01', endDate: '2024-06-05' });
    const m = mapOf(...doneOn('h1', rangeKeys('2024-06-01', '2024-06-05')));
    const s = computeStreak(ended, m, TODAY);
    expect(s.current).toBe(5);
    expect(s.atRisk).toBe(false);
  });

  it('is never at risk for paused habits', () => {
    const paused = makeHabit({ startDate: '2024-06-01', status: 'paused' });
    const m = mapOf(...doneOn('h1', ['2024-06-09']));
    expect(computeStreak(paused, m, TODAY).atRisk).toBe(false);
  });
});

describe('computeStreak — weekday schedules', () => {
  // Mon/Wed/Fri
  const h = makeHabit({ schedule: { kind: 'weekdays', days: [1, 3, 5] }, startDate: '2024-05-27' });

  it('does not break on unscheduled days', () => {
    // Mon 3, Wed 5, Fri 7 June
    const m = mapOf(...doneOn('h1', ['2024-06-03', '2024-06-05', '2024-06-07']));
    const s = computeStreak(h, m, TODAY);
    expect(s.current).toBe(3);
    expect(s.atRisk).toBe(true); // Monday today, not done
  });

  it('breaks when a scheduled day is missed', () => {
    const m = mapOf(...doneOn('h1', ['2024-06-03', '2024-06-07']));
    expect(computeStreak(h, m, TODAY).current).toBe(1);
  });

  it('is not pending on an unscheduled today', () => {
    const m = mapOf(...doneOn('h1', ['2024-06-03']));
    const s = computeStreak(h, m, '2024-06-04'); // Tuesday
    expect(s.pendingToday).toBe(false);
    expect(s.current).toBe(1);
  });
});

describe('computeStreak — every N days', () => {
  const h = makeHabit({ schedule: { kind: 'everyNDays', n: 3 }, startDate: '2024-06-01' });
  it('only counts every third day', () => {
    // scheduled: 1, 4, 7, 10
    const m = mapOf(...doneOn('h1', ['2024-06-01', '2024-06-04', '2024-06-07']));
    const s = computeStreak(h, m, TODAY);
    expect(s.current).toBe(3);
    expect(s.pendingToday).toBe(true);
  });
});

describe('computeStreak — periodic habits', () => {
  const h = makeHabit({ schedule: { kind: 'timesPerWeek', n: 2 }, startDate: '2024-05-20' });

  it('counts consecutive weeks that hit the quota', () => {
    const m = mapOf(...doneOn('h1', ['2024-05-21', '2024-05-23', '2024-05-28', '2024-05-30', '2024-06-04', '2024-06-08']));
    const s = computeStreak(h, m, TODAY, 1);
    expect(s.unit).toBe('week');
    expect(s.current).toBe(3);
    expect(s.best).toBe(3);
    expect(s.pendingToday).toBe(true);
  });

  it('breaks on a past week below quota', () => {
    const m = mapOf(...doneOn('h1', ['2024-05-21', '2024-05-23', '2024-05-28', '2024-06-04', '2024-06-08']));
    expect(computeStreak(h, m, TODAY, 1).current).toBe(1);
  });

  it('includes the current week once the quota is met', () => {
    const m = mapOf(...doneOn('h1', ['2024-06-10', '2024-06-11']));
    expect(computeStreak(h, m, '2024-06-11', 1)).toMatchObject({ current: 1, pendingToday: false });
  });

  it('supports monthly quotas', () => {
    const mh = makeHabit({ schedule: { kind: 'timesPerMonth', n: 2 }, startDate: '2024-04-01' });
    const m = mapOf(...doneOn('h1', ['2024-04-02', '2024-04-20', '2024-05-03', '2024-05-09']));
    const s = computeStreak(mh, m, TODAY);
    expect(s.unit).toBe('month');
    expect(s.current).toBe(2);
  });

  it('treats an all-rest week as neutral', () => {
    const m = mapOf(
      ...doneOn('h1', ['2024-05-21', '2024-05-23', '2024-06-04', '2024-06-08']),
      ci('h1', '2024-05-29', { skipped: true, completed: false }),
    );
    expect(computeStreak(h, m, TODAY, 1).current).toBe(2);
  });
});

describe('daysSinceLastSuccess', () => {
  it('returns gap or Infinity', () => {
    const h = makeHabit({ startDate: '2024-06-01' });
    expect(daysSinceLastSuccess(h, {}, TODAY)).toBe(Infinity);
    expect(daysSinceLastSuccess(h, mapOf(ci('h1', '2024-06-07')), TODAY)).toBe(3);
  });
});

import { missedYesterday } from './streaks';
describe('missedYesterday (never miss twice)', () => {
  const h = makeHabit({ startDate: '2024-06-01' });
  it('flags a real miss yesterday when today is still open', () => {
    expect(missedYesterday(h, mapOf(ci('h1', '2024-06-08')), TODAY)).toBe(true);
  });
  it('ignores rest days, freezes, completed today and unscheduled days', () => {
    expect(missedYesterday(h, mapOf(ci('h1', '2024-06-09', { skipped: true, completed: false })), TODAY)).toBe(false);
    expect(missedYesterday(h, mapOf(ci('h1', '2024-06-09', { frozen: true, completed: false })), TODAY)).toBe(false);
    expect(missedYesterday(h, mapOf(ci('h1', TODAY)), TODAY)).toBe(false);
    expect(missedYesterday(makeHabit({ schedule: { kind: 'weekdays', days: [1] }, startDate: '2024-06-01' }), {}, TODAY)).toBe(false);
    expect(missedYesterday(makeHabit({ startDate: '2024-06-10' }), {}, TODAY)).toBe(false);
  });
});
