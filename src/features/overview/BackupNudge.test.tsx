import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { markBackedUp, readBackupSnooze, readLastBackup } from '@/lib/backup';
import { addDays, todayKey } from '@/lib/date';
import { selectActive, useData, useStore } from '@/store/store';
import { BackupNudge } from './BackupNudge';

const exportJSON = vi.fn(() => markBackedUp());
vi.mock('@/features/data/io', () => ({ exportJSON: () => exportJSON() }));
vi.mock('@/lib/feedback', () => ({
  confetti: vi.fn(),
  haptic: vi.fn(),
  sounds: { check: vi.fn(), uncheck: vi.fn(), celebrate: vi.fn(), tick: vi.fn() },
  prefersReducedMotion: () => true,
}));

function Live() {
  return <BackupNudge data={useData()} />;
}

function logDays(n: number) {
  const today = todayKey();
  act(() => {
    useStore.getState().resetEverything();
    useStore.getState().addHabit({ name: 'Read', emoji: '📚', color: 'violet', category: 'learning', type: 'boolean', schedule: { kind: 'daily' }, timeOfDay: 'evening', reminders: [], startDate: addDays(today, -60) });
    const h = selectActive(useStore.getState()).habits[0];
    for (let i = n; i >= 1; i--) useStore.getState().toggleCheckIn(h.id, addDays(today, -i));
  });
}

describe('Backup nudge', () => {
  beforeEach(() => {
    localStorage.clear();
    exportJSON.mockClear();
  });

  it('stays hidden while there is little to lose', () => {
    logDays(10);
    render(<Live />);
    expect(screen.queryByRole('heading', { name: /garden in safely/ })).not.toBeInTheDocument();
  });

  it('offers a backup once real progress piles up, and downloading it records the time', async () => {
    logDays(35);
    render(<Live />);
    expect(screen.getByRole('heading', { name: /garden in safely/ })).toBeInTheDocument();
    expect(screen.getByText(/35 check-ins/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Download a backup/ }));
    expect(exportJSON).toHaveBeenCalledOnce();
    expect(readLastBackup()).not.toBeNull();
    expect(screen.queryByRole('heading', { name: /garden in safely/ })).not.toBeInTheDocument();
  });

  it('"Remind me next week" snoozes it', async () => {
    logDays(35);
    const { unmount } = render(<Live />);
    await userEvent.click(screen.getByRole('button', { name: /Remind me next week/ }));
    expect(readBackupSnooze()).toBeGreaterThan(Date.now());
    unmount();
    render(<Live />);
    expect(screen.queryByRole('heading', { name: /garden in safely/ })).not.toBeInTheDocument();
  });
});
