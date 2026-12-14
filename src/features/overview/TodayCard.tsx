import { Plus, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { PlantIllustration } from '@/components/Illustrations';
import { Hills } from '@/components/Doodles';
import { HabitCheckRow } from '@/features/habits/HabitCheckRow';
import { useHabitActions } from '@/hooks/useHabitActions';
import { addDays, friendlyDay } from '@/lib/date';
import { isScheduled, isSuccess, getCheckIn } from '@/lib/habits/schedule';
import { t } from '@/lib/i18n/en';
import { isTyping } from '@/lib/keyboard';
import type { Habit, ProfileData, DateKey, TimeOfDay } from '@/lib/types';
import { useUI } from '@/store/ui';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

/**
 * Number keys 1–9 toggle the matching habit in today's list, so a morning check-in can be
 * done without the mouse. Ignored while typing, with modifiers, or when a dialog is open.
 */
function useNumberKeyCheckIns(habits: Habit[], date: DateKey, readOnly: boolean) {
  const { toggle } = useHabitActions();
  useEffect(() => {
    if (readOnly) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      // With Shift held (to see the badges) the key reads "!" etc., so fall back to the physical digit.
      const digit = /^[1-9]$/.test(e.key) ? e.key : e.shiftKey && /^Digit[1-9]$/.test(e.code) ? e.code.slice(5) : null;
      if (!digit || document.querySelector('[role="dialog"]')) return;
      const h = habits[Number(digit) - 1];
      if (!h) return;
      e.preventDefault();
      toggle(h, date);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [habits, date, readOnly, toggle]);
}

/** True while Shift is held (and the window has focus), to reveal the 1–9 key badges. */
function useShiftHeld(enabled: boolean) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const down = (e: KeyboardEvent) => e.key === 'Shift' && !isTyping(e) && setHeld(true);
    const up = (e: KeyboardEvent) => e.key === 'Shift' && setHeld(false);
    const blur = () => setHeld(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [enabled]);
  return enabled && held;
}

const ORDER: Record<TimeOfDay, number> = { morning: 0, afternoon: 1, evening: 2, anytime: 3 };

export function TodayCard({ data, date, today }: { data: ProfileData; date: DateKey; today: DateKey }) {
  const openEditor = useUI((s) => s.openEditor);
  const { completeRoutine } = useHabitActions();
  const ws = data.profile.settings.weekStart;
  const readOnly = date > today || date < addDays(today, -data.profile.settings.backfillDays);
  const habits = useMemo(
    () => data.habits.filter((h) => h.status === 'active' && isScheduled(h, date)).sort((a, b) => ORDER[a.timeOfDay] - ORDER[b.timeOfDay] || a.order - b.order),
    [data.habits, date],
  );
  const routines = data.routines.filter((r) => r.habitIds.some((id) => habits.some((h) => h.id === id)));
  useNumberKeyCheckIns(habits, date, readOnly);
  const showKeys = useShiftHeld(!readOnly && habits.length > 0);
  const doneCount = habits.filter((h) => isSuccess(h, getCheckIn(data.checkIns, h.id, date))).length;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={date === today ? t.cards.today : t.cards.todayOn(friendlyDay(date, today))}
        subtitle={habits.length ? t.cards.doneOf(doneCount, habits.length) : undefined}
        action={
          habits.length > 0 && doneCount === habits.length ? <Badge tone="success">{t.cards.allDone}</Badge> : undefined
        }
      />
      {habits.length > 0 && (
        // One leaf per habit, filled as each is done: the day's progress at a glance (the subtitle says it in words).
        <div className="flex flex-wrap items-center gap-1 px-5 pt-3" aria-hidden>
          {habits.map((h, i) => {
            const done = i < doneCount;
            return (
              <svg key={h.id} viewBox="0 0 20 14" className={cn('h-3.5 w-5 transition-transform duration-base ease-spring', done && 'scale-110', i % 2 && '-scale-x-100')}>
                <path d="M1 13C2 5 8 1 19 1c-1 9-7 13-18 12Z" fill={done ? 'rgb(var(--leaf))' : 'none'} stroke={done ? 'rgb(var(--primary))' : 'rgb(var(--fg-subtle) / .55)'} strokeWidth="1.4" strokeDasharray={done ? undefined : '2.5 2'} />
                <path d="M2 12C7 8 11 5 16 3" fill="none" stroke={done ? 'rgb(var(--primary) / .6)' : 'rgb(var(--fg-subtle) / .35)'} strokeWidth="1" strokeLinecap="round" />
              </svg>
            );
          })}
        </div>
      )}
      {routines.length > 0 && !readOnly && (
        <div className="flex flex-wrap gap-2 px-5 pt-3">
          {routines.map((r) => {
            const left = r.habitIds.filter((id) => {
              const h = habits.find((x) => x.id === id);
              return h && !isSuccess(h, getCheckIn(data.checkIns, id, date));
            }).length;
            return (
              <button key={r.id} onClick={() => completeRoutine(r.id, date)} disabled={left === 0} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-semibold text-fg transition hover:border-primary hover:text-primary disabled:opacity-50" title={left ? t.routines.completeTitle(left, r.name) : t.routines.doneTitle(r.name)}>
                <span aria-hidden>{r.emoji}</span> {left ? t.routines.complete(r.name) : t.routines.done(r.name)}
              </button>
            );
          })}
        </div>
      )}
      <div className="flex flex-1 flex-col px-3 pb-2 pt-2">
        {habits.length === 0 ? (
          <EmptyState compact illustration={<PlantIllustration />} title={data.habits.length ? t.empty.todayTitle : t.empty.habitsTitle} body={data.habits.length ? t.empty.todayBody : t.empty.habitsBody} action={<Button size="sm" onClick={() => openEditor()}><Plus /> {t.actions.addHabit}</Button>} />
        ) : (
          <ul aria-label={t.cards.todayList}>
            {habits.map((h, i) => (
              <li key={h.id} className="relative">
                {showKeys && i < 9 && (
                  <kbd aria-hidden className="pointer-events-none absolute -left-0.5 top-1 z-10 grid size-[18px] place-items-center rounded-md border border-primary/40 bg-surface font-mono text-[10px] font-bold leading-none text-primary shadow-sm motion-safe:animate-in motion-safe:fade-in">
                    {i + 1}
                  </kbd>
                )}
                <HabitCheckRow habit={h} date={date} today={today} checkIns={data.checkIns} weekStart={ws} readOnly={readOnly} />
              </li>
            ))}
          </ul>
        )}
        {/* When the card stretches beside Weekly + Streaks (xl), a strip of garden grounds the spare space. */}
        {habits.length > 0 && <Hills fade className="-mx-3 -mb-2 mt-auto hidden h-14 w-[calc(100%+1.5rem)] xl:block 2xl:hidden" />}
      </div>
      {readOnly && <p className="px-5 pb-2 text-xs text-fg-muted">{t.cards.outsideBackfill}</p>}
      {habits.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
          <button onClick={() => openEditor()} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-primary hover:underline">
            <Plus className="size-4" /> {t.actions.addHabit}
          </button>
          {!readOnly && (
            // Keyboard users only need to discover this once; hidden where there's usually no keyboard.
            <span className="hidden min-w-0 text-center text-[11px] text-fg-subtle [@media(hover:hover)_and_(pointer:fine)]:lg:inline">
              {t.cards.numberKeys(Math.min(habits.length, 9))}
            </span>
          )}
          <button onClick={() => useUI.getState().set({ coach: true })} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium text-fg-muted hover:text-primary">
            <Sparkles className="size-3.5" /> {t.cards.askCoach}
          </button>
        </div>
      )}
    </Card>
  );
}
