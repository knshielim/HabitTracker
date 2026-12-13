import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { addDays, rangeKeys } from '@/lib/date';
import { ci, doneOn, makeHabit, mapOf } from '@/test/factories';
import { HabitCheckRow } from './HabitCheckRow';

const TODAY = '2024-06-10';
const habit = makeHabit({ startDate: '2024-06-01' });

function row(checkIns: ReturnType<typeof mapOf>) {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <HabitCheckRow habit={habit} date={TODAY} today={TODAY} checkIns={checkIns} weekStart={1} />
    </MemoryRouter>,
  );
}

describe('HabitCheckRow', () => {
  it('says how long a multi-day rest lasts', () => {
    row(mapOf(...doneOn('h1', rangeKeys(TODAY, addDays(TODAY, 4)), { skipped: true, completed: false, value: 0 })));
    expect(screen.getByText(/Resting until Jun 14/)).toBeInTheDocument();
  });

  it('keeps the plain label for a single rest day', () => {
    row(mapOf(ci('h1', TODAY, { skipped: true, completed: false, value: 0 })));
    expect(screen.getByText('Rest day')).toBeInTheDocument();
    expect(screen.queryByText(/Resting until/)).not.toBeInTheDocument();
  });
});
