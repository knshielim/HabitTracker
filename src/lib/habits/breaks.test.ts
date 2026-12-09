import { ci, doneOn, makeHabit, mapOf } from '@/test/factories';
import { rangeKeys } from '../date';
import type { CheckInMap } from '../types';
import { MAX_BREAK_DAYS, breakSlots, currentBreak, endBreakSlots, normaliseRange } from './breaks';
import { computeStreak } from './streaks';

const apply = (m: CheckInMap, slots: { habitId: string; date: string }[]) => {
  const next = { ...m };
  for (const s of slots) next[`${s.habitId}|${s.date}`] = ci(s.habitId, s.date, { skipped: true, completed: false, value: 0 });
  return next;
};

describe('take a break', () => {
  const daily = makeHabit({ id: 'd', startDate: '2024-06-01' });
  const mwf = makeHabit({ id: 'w', startDate: '2024-06-01', schedule: { kind: 'weekdays', days: [1, 3, 5] } });
  const paused = makeHabit({ id: 'p', startDate: '2024-06-01', status: 'paused' });

  it('orders and caps the range', () => {
    expect(normaliseRange('2024-06-10', '2024-06-01')).toEqual(['2024-06-01', '2024-06-10']);
    const [a, b] = normaliseRange('2024-06-01', '2024-12-01');
    expect(rangeKeys(a, b)).toHaveLength(MAX_BREAK_DAYS);
  });

  it('only rests scheduled days of active habits', () => {
    // 2024-06-10 is a Monday → Mon..Wed
    const slots = breakSlots([daily, mwf, paused], {}, '2024-06-10', '2024-06-12');
    expect(slots.filter((s) => s.habitId === 'd')).toHaveLength(3);
    expect(slots.filter((s) => s.habitId === 'w').map((s) => s.date)).toEqual(['2024-06-10', '2024-06-12']);
    expect(slots.some((s) => s.habitId === 'p')).toBe(false);
  });

  it('never overwrites real check-ins', () => {
    const m = mapOf(ci('d', '2024-06-11', { completed: true, value: 1 }), ci('d', '2024-06-12', { value: 2, completed: false }));
    expect(breakSlots([daily], m, '2024-06-10', '2024-06-12').map((s) => s.date)).toEqual(['2024-06-10']);
  });

  it('keeps a streak intact across the break', () => {
    const before = mapOf(...doneOn('d', rangeKeys('2024-06-01', '2024-06-09')));
    const m = { ...apply(before, breakSlots([daily], before, '2024-06-10', '2024-06-14')), ...mapOf(...doneOn('d', ['2024-06-15'])) };
    expect(computeStreak(daily, m, '2024-06-15').current).toBe(10);
  });

  it('detects the break in progress, bridging days with nothing scheduled', () => {
    // MWF-only user resting Mon 10 → Fri 14; Tue/Thu have nothing scheduled.
    const m = apply({}, breakSlots([mwf], {}, '2024-06-10', '2024-06-14'));
    expect(currentBreak([mwf], m, '2024-06-10')).toEqual({ from: '2024-06-10', to: '2024-06-14', days: 5 });
    expect(currentBreak([mwf], m, '2024-06-11')).toBeNull(); // nothing scheduled today
    expect(currentBreak([mwf], m, '2024-06-17')).toBeNull();
  });

  it('counts a break planned mid-day, after some habits were already done', () => {
    const done = mapOf(ci('d', '2024-06-10'));
    const m = { ...done, ...apply(done, breakSlots([daily, mwf], done, '2024-06-10', '2024-06-12')) };
    expect(currentBreak([daily, mwf], m, '2024-06-10')).toMatchObject({ to: '2024-06-12' });
    // …but a single mixed rest day on its own is just a rest day, not a break.
    const one = { ...done, ...apply(done, breakSlots([mwf], done, '2024-06-10', '2024-06-10')) };
    expect(currentBreak([daily, mwf], one, '2024-06-10')).toBeNull();
  });

  it('is not a break when only some habits rest', () => {
    const m = apply({}, breakSlots([daily], {}, '2024-06-10', '2024-06-12'));
    expect(currentBreak([daily, mwf], m, '2024-06-10')).toBeNull();
  });

  it('coming back early removes plain rest days but keeps ones with notes or mood', () => {
    const m = { ...apply({}, breakSlots([daily], {}, '2024-06-10', '2024-06-12')), ...mapOf(ci('d', '2024-06-12', { skipped: true, completed: false, value: 0, note: 'sick' })) };
    expect(endBreakSlots([daily], m, '2024-06-10', '2024-06-12').map((s) => s.date)).toEqual(['2024-06-10', '2024-06-11']);
  });
});
