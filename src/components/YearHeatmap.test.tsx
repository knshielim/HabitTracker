import { fireEvent, render, screen } from '@testing-library/react';
import { ci, doneOn, makeHabit, mapOf } from '@/test/factories';
import { YearHeatmap } from './YearHeatmap';

const today = '2024-06-12'; // a Wednesday
const habits = [makeHabit({ id: 'a', name: 'Read' }), makeHabit({ id: 'b', name: 'Walk', startDate: '2024-01-01' })];
const checkIns = mapOf(...doneOn('a', ['2024-06-10', '2024-06-11']), ci('b', '2024-06-10'));

describe('YearHeatmap', () => {
  it('renders a summary image when not interactive', () => {
    render(<YearHeatmap habits={habits} checkIns={checkIns} today={today} weekStart={1} weeks={4} />);
    const img = screen.getByRole('img', { name: /completion heatmap/i });
    expect(img).toHaveAccessibleName(/last 4 weeks/);
    expect(screen.getByText('Less')).toBeInTheDocument();
    expect(screen.getByTitle('Mon 10 Jun: 2 of 2 habits (100%)')).toBeInTheDocument();
  });

  it('renders labelled buttons and reports the selected day', () => {
    const onSelect = vi.fn();
    render(<YearHeatmap habits={habits} checkIns={checkIns} today={today} weekStart={1} weeks={2} onSelectDay={onSelect} />);
    // Weeks start Monday 3 Jun → 10 cells up to today (future ones are not buttons).
    expect(screen.getAllByRole('button')).toHaveLength(10);
    // Only one cell is in the tab order (roving tabindex), defaulting to today.
    expect(screen.getByRole('button', { name: /Wed 12 Jun/ })).toHaveAttribute('tabindex', '0');
    const btn = screen.getByRole('button', { name: 'Tue 11 Jun: 1 of 2 habits (50%)' });
    fireEvent.click(btn);
    expect(onSelect).toHaveBeenCalledWith('2024-06-11');
    expect(btn).toHaveAttribute('tabindex', '0');
  });

  it('supports per-habit mode and compact mode', () => {
    const map = mapOf(ci('a', '2024-06-10'), ci('a', '2024-06-11', { completed: false, skipped: true }));
    render(<YearHeatmap habits={habits} checkIns={map} today={today} weekStart={0} weeks={2} habit={habits[0]} compact />);
    expect(screen.queryByText('Less')).not.toBeInTheDocument();
    expect(screen.getByTitle('Mon 10 Jun: Read done')).toBeInTheDocument();
    expect(screen.getByTitle('Tue 11 Jun: Read rest day')).toBeInTheDocument();
    expect(screen.getByTitle('Sun 2 Jun: Read not done')).toBeInTheDocument();
  });
});
