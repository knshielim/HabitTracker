import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, diffDays, friendlyDay } from '@/lib/date';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import type { DateKey } from '@/lib/types';

/** Prev / picker / next control for viewing and backfilling past days (limited by settings). */
export function DateNavigator({ date, today, backfillDays, onChange }: { date: DateKey; today: DateKey; backfillDays: number; onChange: (d: DateKey) => void }) {
  const min = addDays(today, -Math.max(backfillDays, 0));
  const canPrev = date > min;
  const canNext = date < today;
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1 shadow-xs">
      <button type="button" onClick={() => canPrev && onChange(addDays(date, -1))} disabled={!canPrev} className="grid size-8 place-items-center rounded-md text-fg-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30" aria-label="Previous day">
        <ChevronLeft className="size-4" />
      </button>
      <Popover>
        <PopoverTrigger className="flex h-8 items-center gap-2 rounded-md px-2.5 text-sm font-semibold hover:bg-surface-2" aria-label={`Choose day, currently ${friendlyDay(date, today)}`}>
          <CalendarDays className="size-4 text-primary" aria-hidden />
          {friendlyDay(date, today)}
        </PopoverTrigger>
        <PopoverContent className="w-64">
          <label htmlFor="day-picker" className="text-sm font-medium">Jump to a day</label>
          <input
            id="day-picker"
            type="date"
            min={min}
            max={today}
            value={date}
            onChange={(e) => e.target.value && e.target.value >= min && e.target.value <= today && onChange(e.target.value)}
            className="mt-2 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-fg"
          />
          <p className="mt-2 text-xs text-fg-muted">
            You can backfill up to {backfillDays} day{backfillDays === 1 ? '' : 's'} back. Change this in Settings.
          </p>
          {date !== today && (
            <Button size="sm" variant="soft" className="mt-3 w-full" onClick={() => onChange(today)}>
              Back to today
            </Button>
          )}
        </PopoverContent>
      </Popover>
      <button type="button" onClick={() => canNext && onChange(addDays(date, 1))} disabled={!canNext} className="grid size-8 place-items-center rounded-md text-fg-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30" aria-label="Next day">
        <ChevronRight className="size-4" />
      </button>
      {diffDays(date, today) > 0 && <span className="sr-only">Viewing a past day</span>}
    </div>
  );
}
