import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, m as motion } from 'framer-motion';
import { Bell, Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { HabitIcon } from '@/components/HabitIcon';
import { CheckToggle } from '@/components/CheckToggle';
import { TEMPLATES } from '@/data/templates';
import { useToday } from '@/hooks/useToday';
import { CATEGORIES, CATEGORY_KEYS, TIMES_OF_DAY, TIME_KEYS } from '@/lib/categories';
import { HABIT_COLORS, HABIT_COLOR_KEYS } from '@/lib/colors';
import { weekdayNames } from '@/lib/date';
import { scheduleLabel } from '@/lib/habits/schedule';
import { cueSuggestions, formatPlan } from '@/lib/habits/cues';
import { toast } from '@/lib/toast';
import type { HabitType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { editorSchema, fromHabit, toHabitInput, toSchedule, type EditorValues } from './editorSchema';

const EMOJIS = ['✨', '💧', '🏃', '🏋️', '🧘', '📚', '📝', '🎯', '💻', '🎸', '🎨', '🌱', '🍎', '🥦', '🛌', '☀️', '🌙', '🦷', '💊', '🚶', '🚴', '🏊', '🤸', '🧠', '🗣️', '📵', '🚭', '🍬', '☕', '💰', '🐷', '📈', '🧹', '🍳', '📞', '💬', '❤️', '🙏', '🌳', '🎧', '✍️', '🧴', '🐶', '🪴', '⏰', '📖', '🎮', '🚫'];

/** How many icons a phone shows before “More icons” (three rows at 360px). */
const PHONE_ICONS = 17;

const TYPES: { value: HabitType; label: string; desc: string; emoji: string }[] = [
  { value: 'boolean', label: 'Yes / No', desc: 'Did it or didn’t', emoji: '✅' },
  { value: 'count', label: 'Count', desc: 'e.g. 8 glasses', emoji: '🔢' },
  { value: 'duration', label: 'Duration', desc: 'Minutes, with a timer', emoji: '⏱️' },
  { value: 'quit', label: 'Quit / Avoid', desc: 'e.g. no sugar', emoji: '🛡️' },
];

const STEPS: { title: string; fields: FieldPath<EditorValues>[] }[] = [
  { title: 'Basics', fields: ['name', 'emoji', 'color', 'category'] },
  { title: 'Goal', fields: ['type', 'target', 'unit', 'step'] },
  { title: 'Schedule', fields: ['scheduleKind', 'days', 'n', 'timeOfDay', 'startDate', 'endMode', 'endDate', 'challengeDays'] },
  { title: 'Motivation', fields: ['why', 'cue', 'tinyVersion', 'reminders'] },
];

export default function HabitEditor() {
  const { editor, closeEditor } = useUI();
  const data = useData();
  const today = useToday();
  const nav = useNavigate();
  const editing = editor.habitId ? data.habits.find((h) => h.id === editor.habitId) : undefined;
  const template = editor.templateId ? TEMPLATES.find((t) => t.id === editor.templateId) : undefined;
  const defaults = useMemo(() => fromHabit(editing ?? template ?? {}, today), [editing, template, today]);
  const [step, setStep] = useState(0);
  // Phones show the first rows of icons; the rest are a tap away so Colour and Next stay in reach.
  const [allIcons, setAllIcons] = useState(false);
  const [dir, setDir] = useState(1);
  const form = useForm<EditorValues>({ resolver: zodResolver(editorSchema), defaultValues: defaults, mode: 'onTouched' });
  const { register, control, handleSubmit, trigger, setValue, formState } = form;
  const v = useWatch({ control }) as EditorValues;
  const errors = formState.errors;
  const dayNames = weekdayNames(data.profile.settings.weekStart, 'short');
  const dayOrder = Array.from({ length: 7 }, (_, i) => (i + data.profile.settings.weekStart) % 7);
  const [newReminder, setNewReminder] = useState('08:00');

  const close = () => {
    closeEditor();
    setTimeout(() => useUI.getState().set({ editor: { open: false } }), 250);
  };

  const onSubmit = handleSubmit((values) => {
    const input = toHabitInput(values);
    const s = useStore.getState();
    if (editing) {
      s.updateHabit(editing.id, input);
      toast({ title: `Saved “${input.name}”`, emoji: input.emoji });
    } else {
      const id = s.addHabit(input);
      toast({ title: `“${input.name}” planted!`, description: 'Check it off whenever you’re ready.', emoji: '🌱', action: { label: 'View', onClick: () => nav(`/habits/${id}`) } });
      s.syncAchievements(today);
    }
    close();
  });

  const next = async () => {
    const ok = await trigger(STEPS[step].fields);
    if (!ok) return;
    setDir(1);
    setStep((x) => Math.min(STEPS.length - 1, x + 1));
  };
  const back = () => {
    setDir(-1);
    setStep((x) => Math.max(0, x - 1));
  };

  const measurable = v.type === 'count' || v.type === 'duration';
  const previewHabit = { schedule: toSchedule({ scheduleKind: v.scheduleKind ?? 'daily', days: v.days ?? [], n: Number(v.n) || 1 }) };
  const color = HABIT_COLORS[v.color ?? 'violet'];

  return (
    <Dialog open={editor.open} onOpenChange={(o) => !o && close()}>
      <DialogContent title={editing ? `Edit ${editing.name}` : template ? `Add “${template.name}”` : 'Create a new habit'} description={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step].title}`} size="xl">
        <div className="grid gap-6 md:grid-cols-[1fr_280px]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (step < STEPS.length - 1) void next();
              else void onSubmit();
            }}
            className="min-w-0"
            noValidate
          >
            <ol className="mb-5 flex gap-2" aria-label="Progress">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex-1">
                  <button type="button" onClick={async () => { if (i < step || (await trigger(STEPS[step].fields))) { setDir(i > step ? 1 : -1); setStep(i); } }} className="w-full text-left" aria-current={i === step ? 'step' : undefined}>
                    <span className={cn('block h-1.5 rounded-full transition-colors', i <= step ? 'bg-primary' : 'bg-surface-3')} />
                    <span className={cn('mt-1.5 block text-xs font-medium', i === step ? 'text-fg' : 'text-fg-muted')}>{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>

            <div className="relative min-h-[340px] overflow-hidden">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }} transition={{ duration: 0.2 }} className="space-y-5">
                  {step === 0 && (
                    <>
                      <Field label="Habit name" error={errors.name?.message}>
                        {(p) => <Input {...p} {...register('name')} placeholder="e.g. Read 10 pages" autoFocus autoComplete="off" />}
                      </Field>
                      <fieldset>
                        <legend className="mb-2 text-sm font-medium">Icon</legend>
                        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Emoji">
                          {EMOJIS.map((e, i) => (
                            <button key={e} type="button" role="radio" aria-checked={v.emoji === e} aria-label={e} onClick={() => setValue('emoji', e, { shouldDirty: true })} className={cn('grid size-9 place-items-center rounded-md text-lg transition hover:bg-surface-2', v.emoji === e && 'bg-primary-soft ring-2 ring-primary', i >= PHONE_ICONS && !allIcons && v.emoji !== e && 'max-sm:hidden')}>
                              {e}
                            </button>
                          ))}
                          {!allIcons && (
                            <button type="button" onClick={() => setAllIcons(true)} className="h-9 rounded-md border border-border px-2.5 text-xs font-medium text-fg-muted transition hover:bg-surface-2 hover:text-fg sm:hidden">
                              More icons…
                            </button>
                          )}
                          <label className="flex h-9 items-center gap-1 rounded-md border border-dashed border-border px-2 text-xs text-fg-muted">
                            Other
                            <input aria-label="Custom emoji" maxLength={4} className="w-10 bg-transparent text-center text-lg outline-none" onChange={(e) => e.target.value && setValue('emoji', e.target.value)} />
                          </label>
                        </div>
                      </fieldset>
                      <fieldset>
                        <legend className="mb-2 text-sm font-medium">Colour</legend>
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
                          {HABIT_COLOR_KEYS.map((c) => (
                            <button key={c} type="button" role="radio" aria-checked={v.color === c} aria-label={HABIT_COLORS[c].label} onClick={() => setValue('color', c)} className={cn('grid size-8 place-items-center rounded-full transition hover:scale-110', v.color === c && 'ring-2 ring-fg ring-offset-2 ring-offset-surface')} style={{ background: HABIT_COLORS[c].fg }}>
                              {v.color === c && <Check className="size-4 text-white" />}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                      <Field label="Category">
                        {(p) => (
                          <Select {...p} {...register('category')}>
                            {CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORIES[c].emoji} {CATEGORIES[c].label}</option>)}
                          </Select>
                        )}
                      </Field>
                    </>
                  )}

                  {step === 1 && (
                    <>
                      <fieldset>
                        <legend className="mb-2 text-sm font-medium">What kind of habit?</legend>
                        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Habit type">
                          {TYPES.map((tp) => (
                            <button key={tp.value} type="button" role="radio" aria-checked={v.type === tp.value} onClick={() => { setValue('type', tp.value); if ((tp.value === 'count' || tp.value === 'duration') && !v.target) setValue('target', tp.value === 'duration' ? 20 : 8); }} className={cn('flex items-start gap-3 rounded-lg border p-3 text-left transition hover:border-primary/50', v.type === tp.value ? 'border-primary bg-primary-soft' : 'border-border')}>
                              <span className="text-xl" aria-hidden>{tp.emoji}</span>
                              <span>
                                <span className="block text-sm font-semibold">{tp.label}</span>
                                <span className="block text-xs text-fg-muted">{tp.desc}</span>
                              </span>
                            </button>
                          ))}
                        </div>
                      </fieldset>
                      {measurable && (
                        <div className="grid gap-4 sm:grid-cols-3">
                          <Field label={v.type === 'duration' ? 'Minutes per day' : 'Daily target'} error={errors.target?.message}>
                            {(p) => <Input {...p} type="number" inputMode="decimal" min={1} {...register('target')} />}
                          </Field>
                          {v.type === 'count' && (
                            <Field label="Unit" hint="glasses, pages, steps…">
                              {(p) => <Input {...p} {...register('unit')} placeholder="times" />}
                            </Field>
                          )}
                          <Field label="Step size" hint="Per tap of +">
                            {(p) => <Input {...p} type="number" min={1} {...register('step')} placeholder={v.type === 'duration' ? '5' : '1'} />}
                          </Field>
                        </div>
                      )}
                      {v.type === 'quit' && <p className="rounded-lg bg-surface-2 p-3 text-sm text-fg-muted">Each day you stay on track, tick it off. If you slip, log it — there’s no shame here, just a fresh start tomorrow.</p>}
                      {v.type === 'duration' && <p className="rounded-lg bg-surface-2 p-3 text-sm text-fg-muted">⏱️ Duration habits come with a built-in focus timer that logs minutes automatically.</p>}
                    </>
                  )}

                  {step === 2 && (
                    <>
                      <Field label="How often?">
                        {(p) => (
                          <Select {...p} {...register('scheduleKind')}>
                            <option value="daily">Every day</option>
                            <option value="weekdays">On specific days</option>
                            <option value="timesPerWeek">A number of times per week</option>
                            <option value="everyNDays">Every few days</option>
                            <option value="timesPerMonth">A number of times per month</option>
                          </Select>
                        )}
                      </Field>
                      {v.scheduleKind === 'weekdays' && (
                        <fieldset>
                          <legend className="mb-2 text-sm font-medium">Which days?</legend>
                          <Controller
                            control={control}
                            name="days"
                            render={({ field }) => (
                              <div className="flex flex-wrap gap-1.5">
                                {dayOrder.map((d, i) => {
                                  const on = field.value.includes(d);
                                  return (
                                    <button key={d} type="button" aria-pressed={on} onClick={() => field.onChange(on ? field.value.filter((x) => x !== d) : [...field.value, d])} className={cn('h-10 min-w-12 rounded-md border px-2 text-sm font-semibold transition', on ? 'border-primary bg-primary text-primary-fg' : 'border-border hover:bg-surface-2')}>
                                      {dayNames[i]}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          />
                          {errors.days && <p className="mt-1 text-xs text-danger-strong" role="alert">{errors.days.message}</p>}
                        </fieldset>
                      )}
                      {(v.scheduleKind === 'timesPerWeek' || v.scheduleKind === 'everyNDays' || v.scheduleKind === 'timesPerMonth') && (
                        <Field label={v.scheduleKind === 'everyNDays' ? 'Every how many days?' : v.scheduleKind === 'timesPerWeek' ? 'Times per week' : 'Times per month'} error={errors.n?.message}>
                          {(p) => <Input {...p} type="number" min={1} max={v.scheduleKind === 'timesPerWeek' ? 7 : 31} {...register('n')} />}
                        </Field>
                      )}
                      <fieldset>
                        <legend className="mb-2 text-sm font-medium">Time of day</legend>
                        <Controller control={control} name="timeOfDay" render={({ field }) => <Segmented label="Time of day" value={field.value} onChange={field.onChange} options={TIME_KEYS.map((k) => ({ value: k, label: <><span aria-hidden>{TIMES_OF_DAY[k].emoji}</span><span className="hidden sm:inline">{TIMES_OF_DAY[k].label}</span></>, title: TIMES_OF_DAY[k].label }))} />} />
                        {/* Phones show emoji-only options, so name the chosen one underneath. */}
                        <p className="mt-1.5 text-xs text-fg-muted sm:hidden" aria-hidden>
                          {TIMES_OF_DAY[v.timeOfDay ?? 'anytime'].label}
                        </p>
                      </fieldset>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Start date" error={errors.startDate?.message}>
                          {(p) => <Input {...p} type="date" {...register('startDate')} />}
                        </Field>
                        <Field label="Ends">
                          {(p) => (
                            <Select {...p} {...register('endMode')}>
                              <option value="none">Never — it’s a lifestyle</option>
                              <option value="challenge">After a challenge length</option>
                              <option value="date">On a specific date</option>
                            </Select>
                          )}
                        </Field>
                      </div>
                      {v.endMode === 'date' && (
                        <Field label="End date" error={errors.endDate?.message}>
                          {(p) => <Input {...p} type="date" min={v.startDate} {...register('endDate')} />}
                        </Field>
                      )}
                      {v.endMode === 'challenge' && (
                        <Controller control={control} name="challengeDays" render={({ field }) => <Segmented label="Challenge length" value={Number(field.value)} onChange={field.onChange} options={[7, 21, 30, 66].map((d) => ({ value: d, label: `${d} days` }))} />} />
                      )}
                    </>
                  )}

                  {step === 3 && (
                    <>
                      <Field label="Why does this matter to you?" hint="We’ll show this when your streak needs a little nudge." error={errors.why?.message}>
                        {(p) => <Textarea {...p} {...register('why')} placeholder="e.g. I want to feel calmer and sleep better." maxLength={280} />}
                      </Field>
                      <Field label="When will you do it?" hint="An if-then plan (“After I…, I will…”) makes a habit far more likely to stick." error={errors.cue?.message}>
                        {(p) => <Input {...p} {...register('cue')} placeholder="e.g. After I pour my morning coffee" maxLength={120} />}
                      </Field>
                      <div className="-mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Cue suggestions">
                        {cueSuggestions(v.timeOfDay ?? 'anytime').map((s) => (
                          <button key={s} type="button" onClick={() => setValue('cue', s, { shouldDirty: true })} className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-fg-muted transition-colors hover:border-primary/40 hover:text-primary">
                            {s}
                          </button>
                        ))}
                      </div>
                      <Field label="The tiny version" hint="Your two-minute version for low-energy days. Logging it still counts toward your streak." error={errors.tinyVersion?.message}>
                        {(p) => <Input {...p} {...register('tinyVersion')} placeholder="e.g. Read one page" maxLength={120} />}
                      </Field>
                      <Controller
                        control={control}
                        name="reminders"
                        render={({ field }) => (
                          <fieldset>
                            <legend className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Bell className="size-4" aria-hidden /> Reminders</legend>
                            <div className="flex flex-wrap items-center gap-2">
                              {field.value.map((r) => (
                                <span key={r} className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
                                  {r}
                                  <button type="button" onClick={() => field.onChange(field.value.filter((x) => x !== r))} aria-label={`Remove reminder at ${r}`} className="rounded-full p-0.5 hover:bg-primary/10"><X className="size-3" /></button>
                                </span>
                              ))}
                              <label htmlFor="new-reminder" className="sr-only">Reminder time</label>
                              <input id="new-reminder" type="time" value={newReminder} onChange={(e) => setNewReminder(e.target.value)} className="h-9 rounded-md border border-border bg-surface px-2 text-sm" />
                              <Button size="sm" variant="secondary" onClick={() => newReminder && !field.value.includes(newReminder) && field.onChange([...field.value, newReminder])}><Plus /> Add</Button>
                            </div>
                            <p className="mt-2 text-xs text-fg-muted">Turn on reminders in Settings to get browser notifications while Sprig is open or installed.</p>
                          </fieldset>
                        )}
                      />
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="sticky bottom-0 z-10 -mx-6 -mb-6 mt-6 flex items-center justify-between gap-2 border-t border-border bg-surface px-6 pb-6 pt-4 md:static md:mx-0 md:mb-0 md:bg-transparent md:px-0 md:pb-0">
              <Button variant="ghost" onClick={step === 0 ? close : back}>
                {step === 0 ? 'Cancel' : <><ChevronLeft /> Back</>}
              </Button>
              {step < STEPS.length - 1 ? (
                <div className="flex gap-2">
                  {editing && <Button variant="secondary" onClick={() => void onSubmit()}>Save now</Button>}
                  <Button type="submit">Next <ChevronRight /></Button>
                </div>
              ) : (
                <Button type="submit"><Check /> {editing ? 'Save changes' : 'Create habit'}</Button>
              )}
            </div>
          </form>

          <aside aria-label="Live preview" className="hidden md:block">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Live preview</p>
            <div className="card overflow-hidden">
              <div className="h-16" style={{ background: `linear-gradient(135deg, ${color.fg}33, ${color.fg}0d)` }} />
              <div className="-mt-8 px-4 pb-4">
                <HabitIcon emoji={v.emoji || '✨'} color={v.color ?? 'violet'} size="xl" className="bg-surface shadow-card" />
                <h3 className="mt-3 truncate font-display text-lg font-bold">{v.name || 'Your new habit'}</h3>
                <p className="text-xs text-fg-muted">
                  {CATEGORIES[v.category ?? 'custom'].label} · {scheduleLabel(previewHabit)} · {TIMES_OF_DAY[v.timeOfDay ?? 'anytime'].label}
                </p>
                <div className="mt-4 flex items-center gap-3 rounded-lg bg-surface-2 p-3">
                  <CheckToggle checked={false} onToggle={() => {}} label="Preview" partial={measurable ? 0.4 : 0} color={color.fg} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{v.name || 'Your new habit'}</p>
                    <p className="text-xs text-fg-muted">{measurable ? `0/${v.target || '?'} ${v.type === 'duration' ? 'min' : v.unit || 'times'}` : v.type === 'quit' ? 'Stay on track today' : 'Not completed'}</p>
                  </div>
                </div>
                {v.cue && <p className="mt-3 text-xs text-fg-muted"><span aria-hidden>↪</span> {formatPlan(v.cue, v.name || 'do it')}</p>}
                {v.why && <p className="mt-3 border-l-2 pl-3 text-xs italic text-fg-muted" style={{ borderColor: color.fg }}>“{v.why}”</p>}
                {v.reminders?.length > 0 && <p className="mt-3 text-xs text-fg-muted">🔔 {v.reminders.join(', ')}</p>}
              </div>
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}
