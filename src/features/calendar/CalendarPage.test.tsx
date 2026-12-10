import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { todayKey } from '@/lib/date';
import { selectActive, useStore } from '@/store/store';
import CalendarPage from './CalendarPage';
import PrintPage from './PrintPage';

function seed() {
  useStore.getState().loadDemo('Test');
  useStore.setState((s) => {
    s.profiles[s.activeProfileId].profile.onboarded = true;
  });
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/print" element={<PrintPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('CalendarPage', () => {
  beforeEach(() => {
    useStore.getState().resetEverything();
  });

  it('shows a friendly empty state without habits', () => {
    renderAt('/calendar');
    expect(screen.getByText('Your calendar is ready to bloom')).toBeInTheDocument();
  });

  it('renders the month grid and opens the day panel', () => {
    seed();
    renderAt('/calendar');
    const today = todayKey();
    const grid = screen.getByRole('group', { name: /Days of/ });
    const todayBtn = within(grid).getByRole('button', { name: /\(today\)/ });
    expect(todayBtn).toHaveAttribute('aria-current', 'date');
    fireEvent.click(todayBtn);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Today' })).toBeInTheDocument();
    expect(within(dialog).getByText('Habits')).toBeInTheDocument();
    // Mood picker writes to the day log.
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Great' }));
    expect(selectActive(useStore.getState()).dayLogs[today]?.mood).toBe(5);
  });

  it('marks days with a tiny version in the cell label', () => {
    seed();
    const today = todayKey();
    const habit = selectActive(useStore.getState()).habits.find(
      (h) => h.status === 'active' && h.type !== 'quit',
    )!;
    useStore.getState().logTiny(habit.id, today);
    renderAt('/calendar');
    const grid = screen.getByRole('group', { name: /Days of/ });
    expect(
      within(grid).getByRole('button', { name: /\(today\).*1 tiny version/ }),
    ).toBeInTheDocument();
  });

  it('switches to the year views', () => {
    seed();
    renderAt('/calendar?view=year');
    expect(screen.getByText('Your year at a glance')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /Completion heatmap/ })).toBeInTheDocument();
  });

  it('renders year in pixels', () => {
    seed();
    renderAt('/calendar?view=pixels');
    expect(screen.getByRole('img', { name: /Year in pixels/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export as image' })).toBeInTheDocument();
  });
});

describe('PrintPage', () => {
  beforeEach(() => useStore.getState().resetEverything());

  it('renders a monthly table with habits and days', () => {
    seed();
    renderAt('/print?month=2024-02');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/February 2024/);
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader')).toHaveLength(30); // Habit + 29 days (leap year)
    expect(within(table).getByRole('rowheader', { name: /Read/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Print/ })).toBeInTheDocument();
  });

  it('prints a half mark for tiny versions', () => {
    seed();
    const today = todayKey();
    const habit = selectActive(useStore.getState()).habits.find(
      (h) => h.status === 'active' && h.type !== 'quit',
    )!;
    useStore.getState().logTiny(habit.id, today);
    renderAt(`/print?month=${today.slice(0, 7)}`);
    expect(
      screen.getByText(`${habit.name}, ${Number(today.slice(8))}: tiny version`),
    ).toBeInTheDocument();
  });
});
