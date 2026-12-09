import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { confetti } from '@/lib/feedback';
import { selectActive, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import WeeklyReview from './WeeklyReview';

vi.mock('@/lib/feedback', () => ({
  confetti: vi.fn(),
  sounds: { celebrate: vi.fn() },
  prefersReducedMotion: () => true,
}));

const data = () => selectActive(useStore.getState());

describe('WeeklyReview', () => {
  beforeEach(() => {
    act(() => {
      useStore.getState().loadDemo('Test');
      useUI.getState().set({ review: true });
    });
  });

  it('walks through the three steps and saves a weekly review', async () => {
    const syncSpy = vi.spyOn(useStore.getState(), 'syncAchievements');
    const before = data().journal.filter((j) => j.type === 'weekly-review').length;
    render(<WeeklyReview />);
    expect(screen.getByRole('dialog', { name: 'Weekly review' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Daily completion/ })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('What went well this week?'), 'Read every night');
    await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Busy days threw off my routine.' }),
    );
    expect(screen.getByLabelText('What got in the way?')).toHaveValue(
      'Busy days threw off my routine.',
    );
    await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    await userEvent.type(
      await screen.findByLabelText('What’s your plan for next week?'),
      'Prep gym bag',
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Good' }));
    await userEvent.click(screen.getByRole('button', { name: /Back/ }));
    expect(await screen.findByLabelText('What got in the way?')).toHaveValue(
      'Busy days threw off my routine.',
    );
    await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Finish review/ }));

    const reviews = data().journal.filter((j) => j.type === 'weekly-review');
    expect(reviews).toHaveLength(before + 1);
    const saved = data().journal.find(
      (j) => j.type === 'weekly-review' && j.wins === 'Read every night',
    )!;
    expect(saved).toMatchObject({
      obstacles: 'Busy days threw off my routine.',
      plan: 'Prep gym bag',
      mood: 4,
      content: '',
    });
    expect(confetti).toHaveBeenCalledWith('small');
    expect(syncSpy).toHaveBeenCalled();
    expect(useUI.getState().review).toBe(false);
  });

  it('asks for at least one answer before finishing', async () => {
    render(<WeeklyReview />);
    await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Next/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Finish review/ }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least one thought/);
    expect(useUI.getState().review).toBe(true);
  });
});
