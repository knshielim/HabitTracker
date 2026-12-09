import { Palmtree } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/date';
import { currentBreak, endBreakSlots } from '@/lib/habits/breaks';
import { undoToast } from '@/lib/toast';
import type { DateKey, ProfileData } from '@/lib/types';
import { useStore } from '@/store/store';

/** Shown on the dashboard while every habit due today is part of a planned break. */
export function BreakBanner({ data, today }: { data: ProfileData; today: DateKey }) {
  const brk = useMemo(() => currentBreak(data.habits, data.checkIns, today), [data.habits, data.checkIns, today]);
  if (!brk) return null;
  const until = brk.days === 1 ? 'today' : `until ${formatDate(brk.to, { weekday: 'short', month: 'short', day: 'numeric' })}`;
  const backEarly = () => {
    const undo = useStore.getState().setRestDays(endBreakSlots(data.habits, data.checkIns, brk.from, brk.to), false);
    undoToast('Welcome back! Your habits are live again.', () => useStore.getState().restoreCheckIns(undo), '🌱');
  };
  return (
    <section aria-label="Break in progress" className="flex flex-col gap-3 rounded-lg border border-border bg-gradient-to-r from-primary-soft to-surface px-5 py-4 sm:flex-row sm:items-center">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface text-primary shadow-xs">
        <Palmtree className="size-5" aria-hidden />
      </span>
      <p className="flex-1 text-sm text-fg">
        <strong className="font-semibold">You're on a break {until}.</strong>{' '}
        <span className="text-fg-muted">Streaks are paused, not lost — rest well.</span>
      </p>
      <Button size="sm" variant="secondary" onClick={backEarly}>
        I'm back early
      </Button>
    </section>
  );
}
