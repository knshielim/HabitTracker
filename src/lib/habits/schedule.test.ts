import { ci, doneOn, makeHabit, mapOf } from '@/test/factories';
import { isDue, isScheduled, periodBounds, periodCount, progressLabel, scheduleLabel } from './schedule';
import { dayRatio, globalStreak, habitRatio, rangeRatio, weekdayRates, averageValue, totalCompletions, timeOfDayRates, habitWeekdayRates, dailySeries } from './stats';

describe('schedule', () => {
  it('respects start and end dates', () => {
    const h = makeHabit({ startDate: '2024-06-05', endDate: '2024-06-07' });
    expect(isScheduled(h, '2024-06-04')).toBe(false);
    expect(isScheduled(h, '2024-06-06')).toBe(true);
    expect(isScheduled(h, '2024-06-08')).toBe(false);
  });
  it('handles weekdays and every-n-days', () => {
    const wd = makeHabit({ schedule: { kind: 'weekdays', days: [0, 6] } });
    expect(isScheduled(wd, '2024-06-08')).toBe(true); // Sat
    expect(isScheduled(wd, '2024-06-10')).toBe(false); // Mon
    const n = makeHabit({ schedule: { kind: 'everyNDays', n: 2 }, startDate: '2024-06-01' });
    expect(isScheduled(n, '2024-06-03')).toBe(true);
    expect(isScheduled(n, '2024-06-04')).toBe(false);
  });
  it('computes period bounds for weeks and months', () => {
    expect(periodBounds(makeHabit({ schedule: { kind: 'timesPerWeek', n: 3 } }), '2024-06-05', 1)).toEqual(['2024-06-03', '2024-06-09']);
    expect(periodBounds(makeHabit({ schedule: { kind: 'timesPerMonth', n: 3 } }), '2024-02-10')).toEqual(['2024-02-01', '2024-02-29']);
  });
  it('periodic habits stop being due once the quota is met', () => {
    const h = makeHabit({ schedule: { kind: 'timesPerWeek', n: 2 }, startDate: '2024-06-01' });
    const m = mapOf(...doneOn('h1', ['2024-06-03', '2024-06-04']));
    expect(periodCount(h, m, '2024-06-05')).toBe(2);
    expect(isDue(h, m, '2024-06-05')).toBe(false);
    expect(isDue(h, m, '2024-06-04')).toBe(true); // done that day
    expect(isDue(h, {}, '2024-06-05')).toBe(true);
  });
  it('paused habits are never due', () => {
    expect(isDue(makeHabit({ status: 'paused' }), {}, '2024-06-05')).toBe(false);
  });
  it('labels schedules', () => {
    expect(scheduleLabel(makeHabit())).toBe('Every day');
    expect(scheduleLabel(makeHabit({ schedule: { kind: 'weekdays', days: [1, 2, 3, 4, 5] } }))).toBe('Weekdays');
    expect(scheduleLabel(makeHabit({ schedule: { kind: 'weekdays', days: [6, 0] } }))).toBe('Weekends');
    expect(scheduleLabel(makeHabit({ schedule: { kind: 'weekdays', days: [1, 3] } }))).toBe('Mon, Wed');
    expect(scheduleLabel(makeHabit({ schedule: { kind: 'everyNDays', n: 2 } }))).toBe('Every other day');
    expect(scheduleLabel(makeHabit({ schedule: { kind: 'everyNDays', n: 3 } }))).toBe('Every 3 days');
    expect(scheduleLabel(makeHabit({ schedule: { kind: 'timesPerWeek', n: 3 } }))).toBe('3× per week');
    expect(scheduleLabel(makeHabit({ schedule: { kind: 'timesPerMonth', n: 2 } }))).toBe('2× per month');
  });
  it('labels progress for each habit type', () => {
    const count = makeHabit({ type: 'count', target: 8, unit: 'glasses' });
    expect(progressLabel(count, ci('h1', '2024-06-01', { value: 5, completed: false }))).toBe('5/8 glasses');
    expect(progressLabel(makeHabit({ type: 'duration', target: 20 }), undefined)).toBe('0/20 min');
    expect(progressLabel(makeHabit(), ci('h1', '2024-06-01'))).toBe('Completed');
    expect(progressLabel(makeHabit(), undefined)).toBe('Not completed');
    expect(progressLabel(count, ci('h1', '2024-06-01', { value: 2, tiny: true }))).toBe('Tiny version done 🌱');
    expect(progressLabel(makeHabit({ type: 'quit' }), ci('h1', '2024-06-01'))).toBe('Stayed on track');
    expect(progressLabel(makeHabit({ type: 'quit' }), ci('h1', '2024-06-01', { completed: false, value: 1 }))).toMatch(/Slipped/);
    expect(progressLabel(makeHabit(), ci('h1', '2024-06-01', { skipped: true }))).toBe('Rest day');
    expect(progressLabel(makeHabit(), ci('h1', '2024-06-01', { frozen: true }))).toMatch(/freeze/);
  });
});

describe('stats', () => {
  const a = makeHabit({ id: 'a', startDate: '2024-06-01' });
  const b = makeHabit({ id: 'b', startDate: '2024-06-01', timeOfDay: 'morning' });
  const m = mapOf(...doneOn('a', ['2024-06-01', '2024-06-02', '2024-06-03']), ...doneOn('b', ['2024-06-01']), ci('b', '2024-06-02', { skipped: true, completed: false }));

  it('computes per-habit ratios excluding rest days', () => {
    expect(habitRatio(a, m, '2024-06-01', '2024-06-04')).toMatchObject({ done: 3, due: 4, rate: 75 });
    expect(habitRatio(b, m, '2024-06-01', '2024-06-04')).toMatchObject({ done: 1, due: 3, rate: 33 });
    expect(habitRatio(a, m, '2024-05-01', '2024-05-10')).toMatchObject({ due: 0, rate: 0 });
  });
  it('computes day and range ratios', () => {
    expect(dayRatio([a, b], m, '2024-06-01')).toMatchObject({ done: 2, due: 2, rate: 100 });
    expect(dayRatio([a, b], m, '2024-06-02')).toMatchObject({ done: 1, due: 1 });
    expect(rangeRatio([a, b], m, '2024-06-01', '2024-06-03')).toMatchObject({ done: 4, due: 5 });
    expect(dailySeries([a, b], m, '2024-06-01', '2024-06-03')).toHaveLength(3);
  });
  it('prorates periodic habits', () => {
    const p = makeHabit({ id: 'p', schedule: { kind: 'timesPerWeek', n: 3 }, startDate: '2024-06-03' });
    const pm = mapOf(...doneOn('p', ['2024-06-03', '2024-06-05', '2024-06-06', '2024-06-07']));
    expect(habitRatio(p, pm, '2024-06-03', '2024-06-09')).toMatchObject({ done: 3, due: 3, rate: 100 });
  });
  it('computes a forgiving global streak', () => {
    const g = globalStreak(m, '2024-06-04');
    expect(g.current).toBe(3);
    expect(g.best).toBe(3);
    expect(globalStreak({}, '2024-06-04')).toEqual({ current: 0, best: 0 });
  });
  it('groups by weekday and time of day', () => {
    const wr = weekdayRates([a, b], m, '2024-06-01', '2024-06-07');
    expect(wr).toHaveLength(7);
    expect(wr[6]).toMatchObject({ day: 6, done: 2, due: 2 }); // 2024-06-01 is a Saturday
    const tod = timeOfDayRates([a, b], m, '2024-06-01', '2024-06-04');
    expect(tod.find((x) => x.slot === 'morning')).toMatchObject({ count: 1, done: 1 });
    expect(habitWeekdayRates(a, m, '2024-06-01', '2024-06-07')[0]).toMatchObject({ day: 0, done: 1, due: 1 });
  });
  it('averages values and counts completions', () => {
    const c = makeHabit({ id: 'c', type: 'count', target: 8 });
    const cm = mapOf(ci('c', '2024-06-01', { value: 6 }), ci('c', '2024-06-02', { value: 9 }));
    expect(averageValue(c, cm, '2024-06-01', '2024-06-05')).toBe(7.5);
    expect(totalCompletions(m)).toBe(4);
  });
});
