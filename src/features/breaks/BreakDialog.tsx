import { Palmtree } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { useToday } from '@/hooks/useToday';
import { addDays, diffDays, formatDate } from '@/lib/date';
import { MAX_BREAK_DAYS, breakSlots, habitRestSlots, normaliseRange } from '@/lib/habits/breaks';
import { toast, undoToast } from '@/lib/toast';
import { useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';

const HABIT_PRESETS = [
  { label: 'A few days', days: 3 },
  { label: 'A week', days: 7 },
  { label: 'Two weeks', days: 14 },
];

const PRESETS = [
  { label: 'Weekend', days: 2 },
  { label: 'A week', days: 7 },
  { label: 'Two weeks', days: 14 },
];

/**
 * Plan a holiday or sick stretch: every scheduled habit in the range becomes a rest day, so
 * streaks pause instead of breaking. With `breakHabitId` set, only that habit rests.
 */
export default function BreakDialog() {
  const today = useToday();
  const data = useData();
  const habitId = useUI((s) => s.breakHabitId);
  const habit = habitId ? data.habits.find((h) => h.id === habitId) : undefined;
  const close = () => useUI.getState().set({ breakDialog: false, breakHabitId: null });
  const [from, setFrom] = useState(addDays(today, 1));
  const [to, setTo] = useState(addDays(today, 7));

  const invalid = !from || !to;
  const tooLong = !invalid && Math.abs(diffDays(from, to)) >= MAX_BREAK_DAYS;
  const [a, b] = invalid ? [today, today] : normaliseRange(from, to);
  const slots = useMemo(() => (invalid ? [] : habit ? habitRestSlots(habit, data.checkIns, a, b) : breakSlots(data.habits, data.checkIns, a, b)), [invalid, habit, data.habits, data.checkIns, a, b]);
  const habitCount = new Set(slots.map((s) => s.habitId)).size;
  const days = diffDays(a, b) + 1;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (slots.length === 0) return;
    const undo = useStore.getState().setRestDays(slots, true);
    close();
    const title = habit ? `${habit.name} rests ${formatDate(a)} – ${formatDate(b)}` : `Break planned: ${formatDate(a)} – ${formatDate(b)}`;
    undoToast(title, () => {
      useStore.getState().restoreCheckIns(undo);
      toast({ title: habit ? 'Rest cancelled' : 'Break cancelled', emoji: '👍' });
    }, '🌴');
  };

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent
        size="sm"
        title={
          <span className="inline-flex items-center gap-2">
            <Palmtree className="size-5 text-primary" aria-hidden /> {habit ? `Give ${habit.name} a rest` : 'Take a break'}
          </span>
        }
        description={
          habit
            ? `Sore, swamped or just not the season for it? ${habit.name} takes rest days for this stretch while your other habits carry on, and its streak waits for you.`
            : 'Travelling, unwell or just need a pause? Every habit in this stretch becomes a rest day, so your streaks wait for you — no freeze tokens needed.'
        }
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick lengths">
            {(habit ? HABIT_PRESETS : PRESETS).map((p) => (
              <Button key={p.days} type="button" size="sm" variant="secondary" onClick={() => { setFrom(addDays(today, 1)); setTo(addDays(today, p.days)); }}>
                {p.label}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="First day">{(p) => <Input {...p} type="date" min={today} value={from} onChange={(e) => setFrom(e.target.value)} required />}</Field>
            <Field label="Last day">{(p) => <Input {...p} type="date" min={from || today} value={to} onChange={(e) => setTo(e.target.value)} required />}</Field>
          </div>
          <p className="rounded-lg bg-surface-2 px-4 py-3 text-sm text-fg-muted" aria-live="polite">
            {invalid
              ? 'Pick the first and last day of your break.'
              : slots.length === 0
                ? 'Nothing is scheduled in those days — enjoy, your streaks are safe already.'
                : habit
                  ? `${days} ${days === 1 ? 'day' : 'days'} · ${slots.length} rest ${slots.length === 1 ? 'day' : 'days'} for ${habit.name}.`
                  : `${days} ${days === 1 ? 'day' : 'days'} off · ${slots.length} rest ${slots.length === 1 ? 'day' : 'days'} across ${habitCount} ${habitCount === 1 ? 'habit' : 'habits'}.`}
            {tooLong && ` Rest stretches are capped at ${MAX_BREAK_DAYS} days — longer than that, pausing ${habit ? 'it' : 'a habit'} is kinder.`}
            {!invalid && slots.length > 0 && ' Anything you already checked off stays as it is.'}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={slots.length === 0}>
              {habit ? 'Rest habit' : 'Plan break'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
