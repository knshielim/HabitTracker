import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { addDays } from '@/lib/date';
import { ci, makeHabit, mapOf } from '@/test/factories';
import { LoggedTimeSplit, loggedTimeSummary } from './LoggedTimeSplit';

const TODAY = '2024-06-20';
/** A same-day check-in logged at the given local hour. */
function at(date: string, hour: number) {
  const [y, m, d] = date.split('-').map(Number);
  return ci('h1', date, { createdAt: new Date(y, m - 1, d, hour, 15).getTime() });
}
function logs(hours: number[]) {
  return mapOf(...hours.map((h, i) => at(addDays(TODAY, -i), h)));
}

describe('loggedTimeSummary', () => {
  it('waits for a few same-day logs before showing a split', () => {
    const s = loggedTimeSummary(makeHabit(), logs([8, 9]), TODAY);
    expect(s.parts).toEqual([]);
    expect(s.message).toMatch(/few more times/);
  });

  it('ignores backfills logged on another day', () => {
    const backfill = ci('h1', addDays(TODAY, -3), { createdAt: new Date(2024, 5, 20, 9).getTime() });
    expect(loggedTimeSummary(makeHabit(), mapOf(backfill), TODAY).samples).toBe(0);
  });

  it('splits logs into shares that add up to 100', () => {
    const s = loggedTimeSummary(makeHabit({ timeOfDay: 'morning' }), logs([7, 8, 14]), TODAY);
    expect(s.parts.map((p) => p.pct)).toEqual([67, 33, 0]);
    expect(s.parts.reduce((a, p) => a + p.pct, 0)).toBe(100);
    expect(s.message).toMatch(/Spread across the day/);
  });

  it('says when the habit happens where it was planned', () => {
    const s = loggedTimeSummary(makeHabit({ timeOfDay: 'morning' }), logs([7, 8, 9, 10]), TODAY);
    expect(s.message).toBe('Mostly in the morning, right where you planned it.');
  });

  it('points out a mismatch with the planned slot', () => {
    const s = loggedTimeSummary(makeHabit({ timeOfDay: 'morning' }), logs([20, 21, 22, 23]), TODAY);
    expect(s.message).toBe('Mostly in the evening, though it’s planned for the morning.');
  });

  it('just names the slot for Anytime habits', () => {
    expect(loggedTimeSummary(makeHabit(), logs([13, 14, 15]), TODAY).message).toBe('Mostly in the afternoon.');
  });
});

describe('LoggedTimeSplit', () => {
  it('describes the bar for screen readers', () => {
    render(<LoggedTimeSplit summary={loggedTimeSummary(makeHabit(), logs([7, 8, 20]), TODAY)} color="#2f7d4f" />);
    expect(screen.getByRole('img', { name: 'Morning: 67% (2), Afternoon: 0% (0), Evening: 33% (1)' })).toBeInTheDocument();
    expect(screen.getByText('3 same-day check-ins in the last 4 weeks')).toBeInTheDocument();
  });

  it('shows only the hint without enough data', () => {
    render(<LoggedTimeSplit summary={loggedTimeSummary(makeHabit(), logs([]), TODAY)} color="#2f7d4f" />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(/few more times/)).toBeInTheDocument();
  });
});
