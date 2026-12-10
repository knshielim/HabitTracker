import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addDays, todayKey } from '@/lib/date';
import { computeStreak } from '@/lib/habits/streaks';
import { ciKey } from '@/lib/habits/schedule';
import { selectActive, useData, useStore } from '@/store/store';
import { WelcomeBack } from './WelcomeBack';

vi.mock('@/lib/feedback', () => ({
  confetti: vi.fn(),
  haptic: vi.fn(),
  sounds: { check: vi.fn(), uncheck: vi.fn(), celebrate: vi.fn(), tick: vi.fn() },
  prefersReducedMotion: () => true,
}));

const data = () => selectActive(useStore.getState());

/** Re-renders with the store, like the dashboard does. */
function Live({ today }: { today: string }) {
  return <WelcomeBack data={useData()} today={today} />;
}

describe('Welcome back', () => {
  const today = todayKey();

  beforeEach(() => {
    localStorage.clear();
    act(() => {
      useStore.getState().resetEverything();
      useStore.getState().addHabit({ name: 'Stretch', emoji: '🧘', color: 'teal', category: 'fitness', type: 'boolean', schedule: { kind: 'daily' }, timeOfDay: 'morning', reminders: [], startDate: addDays(today, -30), tinyVersion: 'One stretch' });
      const h = data().habits[0];
      // Ten days in a row, then four quiet days before today.
      for (let i = 14; i >= 5; i--) useStore.getState().toggleCheckIn(h.id, addDays(today, -i));
    });
  });

  it('offers to count the quiet days as rest, which keeps the streak', async () => {
    render(<Live today={today} />);
    expect(screen.getByRole('heading', { name: /Welcome back/ })).toBeInTheDocument();
    expect(screen.getByText(/away 4 days/)).toBeInTheDocument();
    expect(screen.getByText(/One stretch/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Count them as rest' }));
    const h = data().habits[0];
    expect([1, 2, 3, 4].every((i) => data().checkIns[ciKey(h.id, addDays(today, -i))]?.skipped)).toBe(true);
    expect(screen.getByRole('heading', { name: /Streaks saved/ })).toBeInTheDocument();
    expect(screen.getByText(/Those 4 days are rest days now/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Do the tiny version' }));
    expect(data().checkIns[ciKey(h.id, today)]).toMatchObject({ completed: true, tiny: true });
    expect(computeStreak(h, data().checkIns, today).current).toBe(11);
  });

  it('logs the tiny version in one tap', async () => {
    render(<WelcomeBack data={data()} today={today} />);
    await userEvent.click(screen.getByRole('button', { name: 'Do the tiny version' }));
    const h = data().habits[0];
    expect(data().checkIns[ciKey(h.id, today)]).toMatchObject({ completed: true, tiny: true });
  });

  it('stays dismissed for this stretch', async () => {
    const { unmount } = render(<WelcomeBack data={data()} today={today} />);
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('heading', { name: /Welcome back/ })).not.toBeInTheDocument();
    unmount();
    render(<WelcomeBack data={data()} today={today} />);
    expect(screen.queryByRole('heading', { name: /Welcome back/ })).not.toBeInTheDocument();
  });
});
