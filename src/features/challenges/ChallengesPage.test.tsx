import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { todayKey } from '@/lib/date';
import { makeHabit } from '@/test/factories';
import { selectActive, useStore } from '@/store/store';
import ChallengesPage from './ChallengesPage';
import { challengeProgress } from './challengeProgress';

vi.mock('@/lib/feedback', () => ({
  confetti: vi.fn(),
  sounds: { celebrate: vi.fn() },
  prefersReducedMotion: () => true,
}));

const data = () => selectActive(useStore.getState());
const renderPage = () =>
  render(
    <MemoryRouter>
      <ChallengesPage />
    </MemoryRouter>,
  );

describe('ChallengesPage', () => {
  beforeEach(() => act(() => useStore.getState().loadDemo('Test')));

  it('shows the demo challenge with a progress path', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Active challenges' })).toBeInTheDocument();
    expect(screen.getByText(/Transform 30 · Day \d+ of 30/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /done, \d+ rest, \d+ missed/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Finished challenges' })).toBeInTheDocument();
  });

  it('starts a new challenge and prevents duplicates', async () => {
    renderPage();
    const before = data().challenges.filter((c) => c.status === 'active').length;
    await userEvent.click(screen.getByRole('button', { name: /Start a challenge/ }));
    const dialog = await screen.findByRole('dialog');
    const select = dialog.querySelector('select')!;
    const options = Array.from(select.options).map((o) => o.value);
    expect(options).not.toContain('demo-read'); // already has an active challenge
    await userEvent.selectOptions(select, options[0]);
    await userEvent.click(screen.getByRole('radio', { name: /Spark 7/ }));
    await userEvent.click(screen.getByRole('button', { name: /Start challenge/ }));
    const active = data().challenges.filter((c) => c.status === 'active');
    expect(active).toHaveLength(before + 1);
    const created = active.find((c) => c.habitId === options[0])!;
    expect(created.length).toBe(7);
    expect(created.startDate).toBe(todayKey(data().profile.settings.dayRolloverHour));
  });

  it('abandons a challenge after confirmation', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Abandon' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Abandon challenge' }));
    expect(data().challenges.find((c) => c.id === 'c-read30')?.status).toBe('abandoned');
    expect(screen.getByText(/Past attempts/)).toBeInTheDocument();
  });
});

describe('challengeProgress', () => {
  it('classifies days as done, rest, missed, today and upcoming', () => {
    const h = makeHabit({ id: 'h', startDate: '2024-01-01' });
    const map = {
      'h|2024-03-01': {
        id: 'a',
        habitId: 'h',
        date: '2024-03-01',
        value: 1,
        completed: true,
        createdAt: 0,
      },
      'h|2024-03-02': {
        id: 'b',
        habitId: 'h',
        date: '2024-03-02',
        value: 0,
        completed: false,
        skipped: true,
        createdAt: 0,
      },
    };
    const p = challengeProgress(
      { id: 'c', habitId: 'h', length: 7, startDate: '2024-03-01', status: 'active' },
      h,
      map,
      '2024-03-04',
    );
    expect(p.nodes.map((n) => n.state)).toEqual([
      'done',
      'rest',
      'missed',
      'today',
      'upcoming',
      'upcoming',
      'upcoming',
    ]);
    expect(p).toMatchObject({
      day: 4,
      done: 1,
      rest: 1,
      missed: 1,
      counted: 2,
      total: 7,
      percent: 29,
    });
  });
});
