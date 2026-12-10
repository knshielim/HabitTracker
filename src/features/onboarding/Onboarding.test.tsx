import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { selectActive, useStore } from '@/store/store';
import Onboarding from './Onboarding';

vi.mock('@/lib/feedback', () => ({
  confetti: vi.fn(),
  sounds: { check: vi.fn(), uncheck: vi.fn(), celebrate: vi.fn(), tick: vi.fn() },
  haptic: vi.fn(),
  prefersReducedMotion: () => true,
}));

const active = () => selectActive(useStore.getState());

describe('Onboarding', () => {
  beforeEach(() => useStore.getState().resetEverything());

  it('walks through every step and starts fresh with the selected habits', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Onboarding />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Welcome to Sprig' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /get started/i }));

    const nameInput = await screen.findByLabelText('Your name');
    await user.type(nameInput, 'Sam');
    await user.click(screen.getByRole('radio', { name: 'Avatar 🦊' }));
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Preferences apply live.
    await screen.findByRole('heading', { name: /make it feel like yours/i });
    await user.click(screen.getByRole('radio', { name: 'Sunday' }));
    await user.click(screen.getByRole('radio', { name: /pond/i }));
    expect(active().profile.settings.weekStart).toBe(0);
    expect(active().profile.settings.accent).toBe('ocean');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await screen.findByRole('heading', { name: /pick a few starting habits/i });
    await user.click(screen.getByRole('checkbox', { name: /drink water/i }));
    await user.click(screen.getByRole('checkbox', { name: /^read/i }));
    expect(screen.getByText('2 of 6 selected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await screen.findByRole('heading', { name: /you’re all set, sam/i });
    await user.click(screen.getByRole('button', { name: /start fresh/i }));

    const d = active();
    expect(d.profile.onboarded).toBe(true);
    expect(d.profile.name).toBe('Sam');
    expect(d.profile.avatar).toBe('🦊');
    expect(d.profile.settings.weekStart).toBe(0);
    expect(d.habits.map((h) => h.name).sort()).toEqual(['Drink water', 'Read']);
  });

  it('supports Back and defaults the name to Friend when loading demo data', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Onboarding />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: /get started/i }));
    await screen.findByLabelText('Your name');
    await user.click(screen.getByRole('button', { name: /back/i }));
    await screen.findByRole('heading', { name: 'Welcome to Sprig' });
    for (let i = 0; i < 4; i++) await user.click(screen.getByRole('button', { name: /get started|continue|skip for now/i }));
    await user.click(await screen.findByRole('button', { name: /load demo data/i }));
    const d = active();
    expect(d.profile.onboarded).toBe(true);
    expect(d.profile.name).toBe('Friend');
    expect(d.habits.length).toBeGreaterThan(0);
    expect(Object.keys(d.checkIns).length).toBeGreaterThan(50);
  });
});
