import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { InsightCard } from '@/components/InsightCard';
import { selectActive, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import InsightsPage from './InsightsPage';

const renderPage = () => render(<MemoryRouter><InsightsPage /></MemoryRouter>);

describe('InsightsPage', () => {
  beforeEach(() => act(() => useStore.getState().resetEverything()));

  it('shows a friendly empty state without habits', async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByRole('heading', { name: 'Insights' })).toBeInTheDocument();
    expect(screen.getByText(/No insights… yet!/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Add a habit/ }));
    expect(useUI.getState().editor.open).toBe(true);
  });

  it('renders KPIs, charts, leaderboard and insight cards for demo data', async () => {
    act(() => useStore.getState().loadDemo('Test'));
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByRole('radiogroup', { name: 'Date range' })).toBeInTheDocument();
    expect(screen.getByText('Completion rate')).toBeInTheDocument();
    expect(screen.getByText('Check-ins')).toBeInTheDocument();
    expect(screen.getByRole('figure', { name: 'Completion over time' })).toBeInTheDocument();
    expect(screen.getByRole('figure', { name: 'By habit' })).toBeInTheDocument();
    expect(screen.getByText('Streak leaderboard')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'All insights' })).toBeInTheDocument();
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('radio', { name: '90d' }));
    expect(screen.getByRole('radio', { name: '90d' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText(/Weekly completion rate/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ask your coach/ }));
    expect(useUI.getState().coach).toBe(true);
  });

  it('downloads a weekly report', async () => {
    act(() => useStore.getState().loadDemo('Test'));
    const create = vi.fn(() => 'blob:x');
    const revoke = vi.fn();
    const orig = { createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL };
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: /Weekly report/ }));
    expect(create).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    click.mockRestore();
    Object.assign(URL, orig);
  });
});

describe('InsightCard', () => {
  it('runs a weekly-review action', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <InsightCard insight={{ id: 'x', rule: 'r', severity: 'info', title: 'Title', message: 'Msg', emoji: '🧭', score: 1, metric: { label: 'Last week', value: '50%' }, action: { label: 'Start weekly review', command: 'weekly-review' } }} />
      </MemoryRouter>,
    );
    expect(screen.getByText('50%')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Start weekly review/ }));
    expect(useUI.getState().review).toBe(true);
  });

  it('moves a habit to the suggested time of day', async () => {
    act(() => useStore.getState().loadDemo('Test'));
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <InsightCard insight={{ id: 't', rule: 'timing', severity: 'tip', title: 'Evening habit', message: 'Msg', emoji: '🌙', score: 1, action: { label: 'Move to Evening', command: 'set-time-of-day', payload: { habitId: 'demo-spanish', timeOfDay: 'evening' } } }} />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: /Move to Evening/ }));
    const spanish = () => selectActive(useStore.getState()).habits.find((h) => h.id === 'demo-spanish');
    expect(spanish()?.timeOfDay).toBe('evening');
  });
});

