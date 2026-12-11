import { ci, doneOn, makeHabit, mapOf } from '@/test/factories';
import { rangeKeys } from '../date';
import type { CheckInMap } from '../types';
import { MAX_BREAK_DAYS, breakSlots, currentBreak, endBreakSlots, endHabitRestSlots, habitRestRun, habitRestSlots, normaliseRange } from './breaks';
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

describe('rest one habit', () => {
  const daily = makeHabit({ id: 'd', startDate: '2024-06-01' });
  const mwf = makeHabit({ id: 'w', startDate: '2024-06-01', schedule: { kind: 'weekdays', days: [1, 3, 5] } });
  const other = makeHabit({ id: 'o', startDate: '2024-06-01' });

  it('only rests the chosen habit', () => {
    const slots = habitRestSlots(daily, {}, '2024-06-10', '2024-06-16');
    expect(slots).toHaveLength(7);
    expect(slots.every((s) => s.habitId === 'd')).toBe(true);
    expect(breakSlots([daily, other], {}, '2024-06-10', '2024-06-16')).toHaveLength(14);
  });

  it('finds a rest run starting today or next time, and none otherwise', () => {
    const m = apply({}, habitRestSlots(daily, {}, '2024-06-11', '2024-06-14'));
    expect(habitRestRun(daily, m, '2024-06-10')).toEqual({ from: '2024-06-11', to: '2024-06-14', days: 4 });
    expect(habitRestRun(daily, m, '2024-06-12')).toEqual({ from: '2024-06-12', to: '2024-06-14', days: 3 });
    expect(habitRestRun(daily, m, '2024-06-09')).toBeNull();
    expect(habitRestRun(daily, m, '2024-06-15')).toBeNull();
    expect(habitRestRun(other, m, '2024-06-12')).toBeNull();
  });

  it('skips unscheduled days inside the run', () => {
    // Fri 14 → Mon 17 → Wed 19 resting, Thu/Sat/Sun/Tue unscheduled
    const m = apply({}, habitRestSlots(mwf, {}, '2024-06-14', '2024-06-19'));
    expect(habitRestRun(mwf, m, '2024-06-13')).toEqual({ from: '2024-06-14', to: '2024-06-19', days: 6 });
  });

  it('ignores paused habits and comes back early cleanly', () => {
    const m = apply({}, habitRestSlots(daily, {}, '2024-06-10', '2024-06-12'));
    expect(habitRestRun({ ...daily, status: 'paused' }, m, '2024-06-10')).toBeNull();
    const withNote = { ...m, 'd|2024-06-12': ci('d', '2024-06-12', { skipped: true, completed: false, value: 0, note: 'sore knee' }) };
    expect(endHabitRestSlots(daily, withNote, '2024-06-10', '2024-06-12').map((s) => s.date)).toEqual(['2024-06-10', '2024-06-11']);
  });
});
