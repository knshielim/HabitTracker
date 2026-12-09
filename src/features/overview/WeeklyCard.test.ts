import { describe, expect, it } from 'vitest';
import { weeklyNote } from './WeeklyCard';

describe('weeklyNote', () => {
  it('invites a first check-in when the week has no data', () => {
    expect(weeklyNote({ hasData: false, hadPrev: false, avg: 0, prevAvg: 0 })).toMatch(/one check-in/);
  });
  it('never says "Up 0 pts"', () => {
    expect(weeklyNote({ hasData: true, hadPrev: true, avg: 50, prevAvg: 50 })).toBe('Steady with last week');
  });
  it('celebrates high consistency first', () => {
    expect(weeklyNote({ hasData: true, hadPrev: false, avg: 90, prevAvg: 0 })).toBe('Great consistency!');
  });
  it('does not compare against an empty previous week', () => {
    expect(weeklyNote({ hasData: true, hadPrev: false, avg: 40, prevAvg: 0 })).toBe('First week on the board');
  });
  it('reports real improvements and frames dips kindly', () => {
    expect(weeklyNote({ hasData: true, hadPrev: true, avg: 60, prevAvg: 45 })).toBe('Up 15 pts on last week');
    expect(weeklyNote({ hasData: true, hadPrev: true, avg: 30, prevAvg: 45 })).toBe('Every day is a fresh start');
  });
});
