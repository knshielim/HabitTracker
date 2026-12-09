import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { selectActive, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import JournalPage from './JournalPage';
import { buildTimeline, filterTimeline } from './timeline';

vi.mock('@/lib/feedback', () => ({
  confetti: vi.fn(),
  sounds: { celebrate: vi.fn() },
  prefersReducedMotion: () => true,
}));

const data = () => selectActive(useStore.getState());
const renderPage = () =>
  render(
    <MemoryRouter>
      <JournalPage />
    </MemoryRouter>,
  );

describe('JournalPage', () => {
  it('shows the empty state for a fresh profile', () => {
    act(() => useStore.getState().resetEverything());
    renderPage();
    expect(screen.getByText('Your journal is a blank page')).toBeInTheDocument();
  });

  describe('with demo data', () => {
    beforeEach(() => act(() => useStore.getState().loadDemo('Test')));

    it('filters by type and searches text', async () => {
      renderPage();
      const total = buildTimeline(data()).length;
      expect(screen.getAllByRole('article')).toHaveLength(total);

      await userEvent.click(screen.getByRole('radio', { name: 'Weekly reviews' }));
      const reviews = data().journal.filter((j) => j.type === 'weekly-review').length;
      expect(screen.getAllByRole('article')).toHaveLength(reviews);
      screen
        .getAllByRole('article')
        .forEach((a) => expect(within(a).getByText('Weekly review')).toBeInTheDocument());

      await userEvent.click(screen.getByRole('radio', { name: 'All' }));
      await userEvent.type(
        screen.getByRole('searchbox', { name: 'Search journal' }),
        'zzzz-no-match',
      );
      expect(screen.getByText('No matching entries')).toBeInTheDocument();
    });

    it('creates an entry with validation, and deletes with undo', async () => {
      renderPage();
      const before = data().journal.length;
      await userEvent.click(screen.getByRole('button', { name: /New entry/ }));
      const dialog = await screen.findByRole('dialog');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save entry' }));
      expect(within(dialog).getByRole('alert')).toHaveTextContent(/Write a few words/);
      await userEvent.type(
        within(dialog).getByLabelText("What's on your mind?"),
        'Unique sunrise walk',
      );
      await userEvent.click(within(dialog).getByRole('radio', { name: 'Great' }));
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save entry' }));
      expect(data().journal).toHaveLength(before + 1);
      const created = data().journal.find((j) => j.content === 'Unique sunrise walk')!;
      expect(created.mood).toBe(5);

      await userEvent.clear(screen.getByRole('searchbox', { name: 'Search journal' }));
      await userEvent.type(
        screen.getByRole('searchbox', { name: 'Search journal' }),
        'Unique sunrise',
      );
      const [card] = screen.getAllByRole('article');
      await userEvent.click(within(card).getByRole('button', { name: /Actions for/ }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
      expect(data().journal.some((j) => j.id === created.id)).toBe(false);
      act(() => useStore.getState().restoreJournal(created));
      expect(data().journal.some((j) => j.id === created.id)).toBe(true);
    });

    it('opens the weekly review', async () => {
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: /Start weekly review/ }));
      expect(useUI.getState().review).toBe(true);
      act(() => useUI.getState().set({ review: false }));
    });
  });
});

describe('timeline helpers', () => {
  it('matches habit names in search', () => {
    act(() => useStore.getState().loadDemo('Test'));
    const items = buildTimeline(data());
    const withHabit = items.find((i) => i.kind === 'checkin' && i.habit);
    expect(withHabit).toBeDefined();
    const res = filterTimeline(items, 'checkin', withHabit!.habit!.name);
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((r) => r.kind === 'checkin')).toBe(true);
  });
});
