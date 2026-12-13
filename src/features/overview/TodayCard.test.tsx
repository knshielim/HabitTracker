import { act, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { addDays, todayKey } from '@/lib/date';
import { getCheckIn } from '@/lib/habits/schedule';
import { selectActive, useData, useStore } from '@/store/store';
import { TodayCard } from './TodayCard';

vi.mock('@/lib/feedback', () => ({
  confetti: vi.fn(),
  haptic: vi.fn(),
  sounds: { check: vi.fn(), uncheck: vi.fn(), celebrate: vi.fn(), tick: vi.fn() },
  prefersReducedMotion: () => true,
}));

const data = () => selectActive(useStore.getState());
const done = (id: string, date: string) => !!getCheckIn(data().checkIns, id, date)?.completed;

function Live({ date, today }: { date: string; today: string }) {
  return (
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <TodayCard data={useData()} date={date} today={today} />
    </MemoryRouter>
  );
}

describe('TodayCard number keys', () => {
  const today = todayKey();
  const base = { emoji: '🌱', color: 'teal' as const, category: 'health' as const, type: 'boolean' as const, schedule: { kind: 'daily' as const }, reminders: [], startDate: addDays(today, -3) };

  beforeEach(() => {
    localStorage.clear();
    act(() => {
      useStore.getState().resetEverything();
      useStore.getState().addHabit({ ...base, name: 'Evening walk', timeOfDay: 'evening' });
      useStore.getState().addHabit({ ...base, name: 'Morning stretch', timeOfDay: 'morning' });
    });
  });

  it('toggles the nth habit in list order', async () => {
    render(<Live date={today} today={today} />);
    const [walk, stretch] = data().habits;
    await userEvent.keyboard('1');
    expect(done(stretch.id, today)).toBe(true);
    expect(done(walk.id, today)).toBe(false);
    await userEvent.keyboard('2');
    expect(done(walk.id, today)).toBe(true);
    await userEvent.keyboard('1');
    expect(done(stretch.id, today)).toBe(false);
  });

  it('ignores keys with no habit and keys typed into a field', async () => {
    const { getByLabelText } = render(
      <>
        <input aria-label="field" />
        <Live date={today} today={today} />
      </>,
    );
    await userEvent.keyboard('9');
    await userEvent.type(getByLabelText('field'), '1');
    expect(data().habits.some((h) => done(h.id, today))).toBe(false);
  });

  it('does nothing on a read-only day', async () => {
    render(<Live date={addDays(today, 1)} today={today} />);
    await userEvent.keyboard('1');
    expect(data().habits.some((h) => done(h.id, addDays(today, 1)))).toBe(false);
  });

  it('reveals 1–n key badges only while Shift is held', async () => {
    const user = userEvent.setup();
    const { container } = render(<Live date={today} today={today} />);
    expect(container.querySelectorAll('kbd')).toHaveLength(0);
    await user.keyboard('{Shift>}');
    expect([...container.querySelectorAll('kbd')].map((k) => k.textContent)).toEqual(['1', '2']);
    await user.keyboard('[Digit2]');
    expect(done(data().habits[0].id, today)).toBe(true);
    await user.keyboard('{/Shift}');
    expect(container.querySelectorAll('kbd')).toHaveLength(0);
  });
});
