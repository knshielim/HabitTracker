import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFoundPage from '@/features/misc/NotFoundPage';
import ShareCard from '@/features/share/ShareCard';
import { useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import DesignPage from './DesignPage';
import { channelsToHex } from './tokens';

describe('showcase screens render', () => {
  beforeEach(() => useStore.getState().resetEverything());

  it('renders the design system page', () => {
    render(
      <MemoryRouter>
        <DesignPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: /sprig, by design/i })).toBeInTheDocument();
    for (const name of ['Brand', 'Colour tokens', 'Typography', 'Buttons', 'Motion & feedback']) expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    expect(channelsToHex('91 75 234')).toBe('#5b4bea');
  });

  it('renders a friendly 404 with a way home', () => {
    render(
      <MemoryRouter initialEntries={['/nope']}>
        <NotFoundPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /hasn’t sprouted yet/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to today/i })).toHaveAttribute('href', '/');
  });

  it('renders the share card with demo stats', () => {
    useStore.getState().completeOnboarding({ name: 'Sam', demo: true });
    useUI.getState().set({ share: true });
    render(<ShareCard />);
    expect(screen.getByRole('dialog', { name: /share your progress/i })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /progress card/i })).toBeInTheDocument();
    expect(screen.getByText(/Sam’s show-up streak/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download png/i })).toBeInTheDocument();
    act(() => useUI.getState().set({ share: false }));
  });
});
