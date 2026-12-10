import { ci, doneOn, makeHabit, mapOf } from '@/test/factories';
import { rangeKeys } from '../date';
import type { CheckInMap } from '../types';
import { AWAY_MIN_DAYS, awayStretch, restartHabit } from './comeback';
import { computeStreak } from './streaks';

const TODAY = '2024-06-20';
const daily = makeHabit({ id: 'd', startDate: '2024-05-01' });
const mwf = makeHabit({ id: 'w', name: 'Gym', startDate: '2024-05-01', schedule: { kind: 'weekdays', days: [1, 3, 5] }, order: 1 });

const history = (to: string) => mapOf(...doneOn('d', rangeKeys('2024-06-01', to)), ...doneOn('w', ['2024-06-03', '2024-06-05', '2024-06-07', '2024-06-10', '2024-06-12', '2024-06-14'].filter((d) => d <= to)));

const rest = (m: CheckInMap, slots: { habitId: string; date: string }[]) => {
  const next = { ...m };
  for (const s of slots) next[`${s.habitId}|${s.date}`] = ci(s.habitId, s.date, { skipped: true, completed: false, value: 0 });
  return next;
};

describe('welcome back', () => {
  it('finds the quiet stretch that ended yesterday', () => {
    const away = awayStretch([daily, mwf], history('2024-06-15'), TODAY, 14);
    expect(away).toMatchObject({ from: '2024-06-16', to: '2024-06-19', days: 4 });
    // 4 daily days + Mon 17 and Wed 19 for the gym.
    expect(away!.slots).toHaveLength(6);
  });

  it(`needs at least ${AWAY_MIN_DAYS} quiet days`, () => {
    expect(awayStretch([daily], history('2024-06-18'), TODAY, 14)).toBeNull(); // only the 19th
    expect(awayStretch([daily], history('2024-06-17'), TODAY, 14)).toBeNull(); // 18th + 19th
    expect(awayStretch([daily], history('2024-06-16'), TODAY, 14)?.days).toBe(3);
  });

  it('stays quiet for brand-new users and once today has a check-in', () => {
    expect(awayStretch([daily], {}, TODAY, 14)).toBeNull();
    const m = { ...history('2024-06-10'), ...mapOf(ci('w', TODAY)) };
    expect(awayStretch([daily, mwf], m, TODAY, 14)).toBeNull();
  });

  it('counts rests, notes and part-done values as showing up, but not auto-freezes', () => {
    const base = history('2024-06-10');
    expect(awayStretch([daily], { ...base, ...mapOf(ci('d', '2024-06-18', { completed: false, value: 0, skipped: true })) }, TODAY, 14)).toBeNull();
    expect(awayStretch([daily], { ...base, ...mapOf(ci('d', '2024-06-19', { completed: false, value: 0, note: 'sick' })) }, TODAY, 14)).toBeNull();
    const frozen = { ...base, ...mapOf(ci('d', '2024-06-11', { completed: false, value: 0, frozen: true })) };
    const away = awayStretch([daily], frozen, TODAY, 14)!;
    expect(away.from).toBe('2024-06-11');
    // The frozen day already protected the streak, so it isn't offered as a rest day.
    expect(away.slots.map((s) => s.date)).not.toContain('2024-06-11');
  });

  it('only offers rest days inside the backfill window', () => {
    const away = awayStretch([daily], history('2024-06-05'), TODAY, 3)!;
    expect(away.days).toBe(14);
    expect(away.slots.map((s) => s.date)).toEqual(['2024-06-17', '2024-06-18', '2024-06-19']);
  });

  it('ignores paused habits and days before a habit started', () => {
    const late = makeHabit({ id: 'n', startDate: '2024-06-18' });
    const paused = makeHabit({ id: 'p', status: 'paused' });
    const away = awayStretch([daily, late, paused], history('2024-06-15'), TODAY, 14)!;
    expect(away.slots.filter((s) => s.habitId === 'n').map((s) => s.date)).toEqual(['2024-06-18', '2024-06-19']);
    expect(away.slots.some((s) => s.habitId === 'p')).toBe(false);
  });

  it('accepting it keeps the streak growing', () => {
    const before = history('2024-06-15');
    expect(computeStreak(daily, { ...before, ...mapOf(ci('d', TODAY)) }, TODAY).current).toBe(1);
    const away = awayStretch([daily], before, TODAY, 14)!;
    const after = { ...rest(before, away.slots), ...mapOf(ci('d', TODAY)) };
    expect(computeStreak(daily, after, TODAY).current).toBe(16);
  });

  it('suggests the easiest habit to restart with', () => {
    const m = history('2024-06-15');
    // Daily was done every day, the gym only 3 of 4 MWF days… but today is Thursday, so only daily is due.
    expect(restartHabit([daily, mwf], m, TODAY, '2024-06-16')?.id).toBe('d');
    // On a Friday both are due; the one with the better record wins.
    expect(restartHabit([daily, mwf], m, '2024-06-21', '2024-06-16')?.id).toBe('d');
    // A steadier record (and a tiny version) wins on a day when both are due.
    const tinyGym = { ...mwf, tinyVersion: 'Ten squats' };
    const flaky = mapOf(...doneOn('d', ['2024-06-03', '2024-06-05', '2024-06-07', '2024-06-10', '2024-06-12', '2024-06-14']), ...doneOn('w', ['2024-06-03', '2024-06-05', '2024-06-07', '2024-06-10', '2024-06-12', '2024-06-14']));
    expect(restartHabit([daily, tinyGym], flaky, '2024-06-21', '2024-06-16')?.id).toBe('w');
  });

  it('skips quit habits and anything already done today', () => {
    const quit = makeHabit({ id: 'q', type: 'quit' });
    expect(restartHabit([quit], {}, TODAY, TODAY)).toBeNull();
    expect(restartHabit([daily], mapOf(ci('d', TODAY)), TODAY, TODAY)).toBeNull();
  });
});
