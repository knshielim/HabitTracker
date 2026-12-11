import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { todayKey, addDays } from '@/lib/date';
import { currentBreak } from '@/lib/habits/breaks';
import { selectActive, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import BreakDialog from './BreakDialog';
import { BreakBanner } from './BreakBanner';

const data = () => selectActive(useStore.getState());

describe('Take a break', () => {
  beforeEach(() => {
    act(() => {
      useStore.getState().resetEverything();
      useStore.getState().addHabit({ name: 'Stretch', emoji: '🧘', color: 'teal', category: 'fitness', type: 'boolean', schedule: { kind: 'daily' }, timeOfDay: 'morning', reminders: [], startDate: '2024-01-01' });
      useUI.getState().set({ breakDialog: true });
    });
  });

  it('previews and plans a week of rest days, then closes', async () => {
    render(<BreakDialog />);
    await userEvent.click(screen.getByRole('button', { name: 'A week' }));
    expect(screen.getByText(/7 days off · 7 rest days across 1 habit/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Plan break' }));
    const today = todayKey();
    expect(Object.values(data().checkIns).filter((c) => c.skipped)).toHaveLength(7);
    expect(currentBreak(data().habits, data().checkIns, addDays(today, 1))?.to).toBe(addDays(today, 7));
    expect(useUI.getState().breakDialog).toBe(false);
  });

  it('shows a banner during the break and lets you come back early', async () => {
    const today = todayKey();
    act(() => {
      const h = data().habits[0];
      useStore.getState().setRestDays([0, 1, 2].map((i) => ({ habitId: h.id, date: addDays(today, i) })), true);
    });
    const { rerender } = render(<BreakBanner data={data()} today={today} />);
    expect(screen.getByText(/You're on a break until/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: "I'm back early" }));
    expect(Object.values(data().checkIns).filter((c) => c.skipped)).toHaveLength(0);
    rerender(<BreakBanner data={data()} today={today} />);
    expect(screen.queryByText(/on a break/)).not.toBeInTheDocument();
  });

  it('rests just one habit when opened from its menu', async () => {
    act(() => {
      useStore.getState().addHabit({ name: 'Run', emoji: '🏃', color: 'orange', category: 'fitness', type: 'boolean', schedule: { kind: 'daily' }, timeOfDay: 'morning', reminders: [], startDate: '2024-01-01' });
      const run = data().habits.find((h) => h.name === 'Run')!;
      useUI.getState().set({ breakDialog: true, breakHabitId: run.id });
    });
    render(<BreakDialog />);
    expect(screen.getByRole('heading', { name: /Give Run a rest/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'A week' }));
    expect(screen.getByText(/7 days · 7 rest days for Run/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Rest habit' }));
    const skipped = Object.values(data().checkIns).filter((c) => c.skipped);
    expect(skipped).toHaveLength(7);
    expect(new Set(skipped.map((c) => c.habitId)).size).toBe(1);
    expect(useUI.getState().breakHabitId).toBeNull();
  });
});
