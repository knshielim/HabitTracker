import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ACHIEVEMENTS } from '@/lib/gamification/achievements';
import { selectActive, useStore } from '@/store/store';
import AchievementsPage from './AchievementsPage';

vi.mock('@/lib/feedback', () => ({
  confetti: vi.fn(),
  sounds: { celebrate: vi.fn() },
  prefersReducedMotion: () => true,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <AchievementsPage />
    </MemoryRouter>,
  );

describe('AchievementsPage', () => {
  beforeEach(() => {
    act(() => useStore.getState().resetEverything());
    localStorage.clear();
  });

  it('shows an encouraging empty state when nothing is unlocked', () => {
    renderPage();
    expect(screen.getByText('Your trophy shelf is waiting')).toBeInTheDocument();
    expect(screen.getByText(`0 of ${ACHIEVEMENTS.length} unlocked`)).toBeInTheDocument();
  });

  it('renders level, gallery and filters with demo data', async () => {
    act(() => useStore.getState().loadDemo('Test'));
    const unlocked = Object.keys(selectActive(useStore.getState()).achievements).length;
    expect(unlocked).toBeGreaterThan(0);
    renderPage();
    expect(screen.getByRole('heading', { name: 'Achievements', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Level \d+/ })).toBeInTheDocument();
    const gallery = screen.getByRole('list', { name: 'Achievements' });
    expect(within(gallery).getAllByRole('listitem')).toHaveLength(ACHIEVEMENTS.length);

    await userEvent.click(screen.getByRole('radio', { name: 'Unlocked' }));
    expect(
      within(screen.getByRole('list', { name: 'Achievements' })).getAllByRole('listitem'),
    ).toHaveLength(unlocked);
    expect(screen.getByRole('heading', { name: 'Recently unlocked' })).toBeInTheDocument();
  });

  it('celebrates a level-up compared to the last seen level', () => {
    act(() => useStore.getState().loadDemo('Test'));
    const id = selectActive(useStore.getState()).profile.id;
    localStorage.setItem(`sprig-last-level-${id}`, '1');
    renderPage();
    expect(screen.getByRole('dialog')).toHaveTextContent(/You're now a/);
    expect(Number(localStorage.getItem(`sprig-last-level-${id}`))).toBeGreaterThan(1);
  });
});
