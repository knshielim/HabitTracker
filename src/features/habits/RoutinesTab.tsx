import { Pencil, Plus, Trash2, Zap } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { EmptyState } from '@/components/EmptyState';
import { PlantIllustration } from '@/components/Illustrations';
import { HabitIcon } from '@/components/HabitIcon';
import { useHabitActions } from '@/hooks/useHabitActions';
import { useToday } from '@/hooks/useToday';
import { TIMES_OF_DAY, TIME_KEYS } from '@/lib/categories';
import { getCheckIn, isSuccess } from '@/lib/habits/schedule';
import { undoToast, toast } from '@/lib/toast';
import type { Routine, TimeOfDay } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useData, useStore } from '@/store/store';

function RoutineDialog({ routine, open, onOpenChange }: { routine?: Routine; open: boolean; onOpenChange: (o: boolean) => void }) {
  const data = useData();
  const [name, setName] = useState(routine?.name ?? '');
  const [emoji, setEmoji] = useState(routine?.emoji ?? '🌅');
  const [time, setTime] = useState<TimeOfDay>(routine?.timeOfDay ?? 'morning');
  const [ids, setIds] = useState<string[]>(routine?.habitIds ?? []);
  const [error, setError] = useState('');
  const active = data.habits.filter((h) => h.status === 'active');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={routine ? 'Edit routine' : 'New routine'} description="Bundle habits you do together, then complete them all with one tap.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return setError('Give your routine a name');
            if (ids.length < 2) return setError('Pick at least two habits');
            useStore.getState().saveRoutine({ id: routine?.id, name: name.trim(), emoji, habitIds: ids, timeOfDay: time });
            toast({ title: routine ? 'Routine updated' : `“${name.trim()}” routine created`, emoji });
            onOpenChange(false);
          }}
        >
          <div className="grid grid-cols-[80px_1fr] gap-3">
            <Field label="Emoji">{(p) => <Input {...p} value={emoji} maxLength={4} onChange={(e) => setEmoji(e.target.value)} className="text-center text-lg" />}</Field>
            <Field label="Name" error={error && !name.trim() ? error : undefined}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} placeholder="Morning routine" autoFocus />}</Field>
          </div>
          <Field label="Time of day">
            {(p) => (
              <Select {...p} value={time} onChange={(e) => setTime(e.target.value as TimeOfDay)}>
                {TIME_KEYS.map((k) => <option key={k} value={k}>{TIMES_OF_DAY[k].emoji} {TIMES_OF_DAY[k].label}</option>)}
              </Select>
            )}
          </Field>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Habits in this routine</legend>
            <div className="grid max-h-64 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {active.map((h) => {
                const on = ids.includes(h.id);
                return (
                  <button key={h.id} type="button" aria-pressed={on} onClick={() => setIds(on ? ids.filter((x) => x !== h.id) : [...ids, h.id])} className={cn('flex items-center gap-2 rounded-lg border p-2 text-left text-sm transition', on ? 'border-primary bg-primary-soft' : 'border-border hover:bg-surface-2')}>
                    <HabitIcon emoji={h.emoji} color={h.color} size="xs" />
                    <span className="truncate font-medium">{h.name}</span>
                  </button>
                );
              })}
            </div>
            {error && ids.length < 2 && <p className="mt-1 text-xs text-danger-strong" role="alert">{error}</p>}
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{routine ? 'Save routine' : 'Create routine'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RoutinesTab() {
  const data = useData();
  const today = useToday();
  const { completeRoutine } = useHabitActions();
  const [dialog, setDialog] = useState<{ open: boolean; routine?: Routine; key: number }>({ open: false, key: 0 });
  const byId = new Map(data.habits.map((h) => [h.id, h]));
  const openNew = () => setDialog({ open: true, key: Date.now() });
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-fg-muted">Routines chain habits together so one cue triggers the next. Complete a whole routine in one tap.</p>
        <Button onClick={openNew} className="shrink-0"><Plus /> New routine</Button>
      </div>
      {data.routines.length === 0 ? (
        <Card><EmptyState illustration={<PlantIllustration />} title="No routines yet" body="Try a “Morning routine” with water, stretching and planning your day." action={<Button onClick={openNew}><Plus /> Create a routine</Button>} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.routines.map((r) => {
            const habits = r.habitIds.map((id) => byId.get(id)).filter((h): h is NonNullable<typeof h> => !!h && h.status === 'active');
            const done = habits.filter((h) => isSuccess(h, getCheckIn(data.checkIns, h.id, today))).length;
            return (
              <Card key={r.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-2xl" aria-hidden>{r.emoji}</span>
                    <div>
                      <h3 className="font-display font-semibold">{r.name}</h3>
                      <p className="text-xs text-fg-muted">{TIMES_OF_DAY[r.timeOfDay].label} · {done}/{habits.length} done today</p>
                    </div>
                  </div>
                  <div className="flex">
                    <button onClick={() => setDialog({ open: true, routine: r, key: Date.now() })} className="rounded-md p-2 text-fg-muted hover:bg-surface-2" aria-label={`Edit ${r.name}`}><Pencil className="size-4" /></button>
                    <button onClick={() => { const del = useStore.getState().deleteRoutine(r.id); if (del) undoToast(`Deleted “${r.name}”`, () => useStore.getState().restoreRoutine(del)); }} className="rounded-md p-2 text-fg-muted hover:bg-surface-2 hover:text-danger-strong" aria-label={`Delete ${r.name}`}><Trash2 className="size-4" /></button>
                  </div>
                </div>
                <ul className="mt-4 flex flex-1 flex-wrap gap-1.5">
                  {habits.map((h) => {
                    const ok = isSuccess(h, getCheckIn(data.checkIns, h.id, today));
                    return (
                      <li key={h.id} className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium', ok ? 'border-success/30 bg-success-soft text-success-strong' : 'border-border')}>
                        <span aria-hidden>{h.emoji}</span> {h.name} {ok && <span className="sr-only">(done)</span>}
                      </li>
                    );
                  })}
                </ul>
                <Button className="mt-4" variant={done === habits.length ? 'secondary' : 'primary'} disabled={done === habits.length || habits.length === 0} onClick={() => completeRoutine(r.id, today)}>
                  <Zap /> {done === habits.length ? 'Routine complete' : 'Complete routine'}
                </Button>
              </Card>
            );
          })}
        </div>
      )}
      {dialog.open && <RoutineDialog key={dialog.key} open={dialog.open} routine={dialog.routine} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} />}
    </div>
  );
}
