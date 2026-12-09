import { Palmtree } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { useToday } from '@/hooks/useToday';
import { addDays, diffDays, formatDate } from '@/lib/date';
import { MAX_BREAK_DAYS, breakSlots, normaliseRange } from '@/lib/habits/breaks';
import { toast, undoToast } from '@/lib/toast';
import { useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';

const PRESETS = [
  { label: 'Weekend', days: 2 },
  { label: 'A week', days: 7 },
  { label: 'Two weeks', days: 14 },
];

/** Plan a holiday or sick stretch: every scheduled habit in the range becomes a rest day, so streaks pause instead of breaking. */
export default function BreakDialog() {
  const today = useToday();
  const data = useData();
  const close = () => useUI.getState().set({ breakDialog: false });
  const [from, setFrom] = useState(addDays(today, 1));
  const [to, setTo] = useState(addDays(today, 7));

  const invalid = !from || !to;
  const tooLong = !invalid && Math.abs(diffDays(from, to)) >= MAX_BREAK_DAYS;
  const [a, b] = invalid ? [today, today] : normaliseRange(from, to);
  const slots = useMemo(() => (invalid ? [] : breakSlots(data.habits, data.checkIns, a, b)), [invalid, data.habits, data.checkIns, a, b]);
  const habitCount = new Set(slots.map((s) => s.habitId)).size;
  const days = diffDays(a, b) + 1;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (slots.length === 0) return;
    const undo = useStore.getState().setRestDays(slots, true);
    close();
    undoToast(`Break planned: ${formatDate(a)} – ${formatDate(b)}`, () => {
      useStore.getState().restoreCheckIns(undo);
      toast({ title: 'Break cancelled', emoji: '👍' });
    }, '🌴');
  };

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent
        size="sm"
        title={
          <span className="inline-flex items-center gap-2">
            <Palmtree className="size-5 text-primary" aria-hidden /> Take a break
          </span>
        }
        description="Travelling, unwell or just need a pause? Every habit in this stretch becomes a rest day, so your streaks wait for you — no freeze tokens needed."
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick lengths">
            {PRESETS.map((p) => (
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
                : `${days} ${days === 1 ? 'day' : 'days'} off · ${slots.length} rest ${slots.length === 1 ? 'day' : 'days'} across ${habitCount} ${habitCount === 1 ? 'habit' : 'habits'}.`}
            {tooLong && ` Breaks are capped at ${MAX_BREAK_DAYS} days — longer than that, pausing a habit is kinder.`}
            {!invalid && slots.length > 0 && ' Anything you already checked off stays as it is.'}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={slots.length === 0}>
              Plan break
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
