import { addDays, diffDays, endOfMonthKey, rangeKeys, startOfWeekKey, todayKey, weekday, weekdayNames, friendlyDay, greeting, toKey, fromKey } from './date';

describe('date utils', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2024-01-31', 1)).toBe('2024-02-01');
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });
  it('diffs days across DST changes', () => {
    expect(diffDays('2024-03-09', '2024-03-11')).toBe(2);
    expect(diffDays('2024-11-02', '2024-11-04')).toBe(2);
    expect(diffDays('2024-01-10', '2024-01-01')).toBe(-9);
  });
  it('round trips keys', () => {
    expect(toKey(fromKey('2024-07-04'))).toBe('2024-07-04');
  });
  it('returns weekday', () => {
    expect(weekday('2024-06-03')).toBe(1); // Monday
  });
  it('honours the rollover hour', () => {
    const lateNight = new Date(2024, 5, 4, 1, 30); // Tue 01:30
    expect(todayKey(0, lateNight)).toBe('2024-06-04');
    expect(todayKey(3, lateNight)).toBe('2024-06-03');
    expect(todayKey(3, new Date(2024, 5, 4, 3, 1))).toBe('2024-06-04');
  });
  it('computes week starts for Monday and Sunday weeks', () => {
    expect(startOfWeekKey('2024-06-05', 1)).toBe('2024-06-03');
    expect(startOfWeekKey('2024-06-05', 0)).toBe('2024-06-02');
    expect(startOfWeekKey('2024-06-02', 1)).toBe('2024-05-27');
  });
  it('builds ranges and month ends', () => {
    expect(rangeKeys('2024-02-27', '2024-03-01')).toEqual(['2024-02-27', '2024-02-28', '2024-02-29', '2024-03-01']);
    expect(endOfMonthKey('2023-02-10')).toBe('2023-02-28');
  });
  it('names weekdays from the chosen week start', () => {
    expect(weekdayNames(1, 'short', 'en-US')[0]).toBe('Mon');
    expect(weekdayNames(0, 'short', 'en-US')[0]).toBe('Sun');
  });
  it('labels friendly days', () => {
    expect(friendlyDay('2024-06-04', '2024-06-04')).toBe('Today');
    expect(friendlyDay('2024-06-03', '2024-06-04')).toBe('Yesterday');
  });
  it('greets by time of day', () => {
    expect(greeting(new Date(2024, 0, 1, 8))).toBe('Good morning');
    expect(greeting(new Date(2024, 0, 1, 14))).toBe('Good afternoon');
    expect(greeting(new Date(2024, 0, 1, 19))).toBe('Good evening');
  });
});
