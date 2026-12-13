import { Minus, MoreHorizontal, NotebookPen, Plus, Moon, Timer, ExternalLink, CloudRain, Flame, Sprout } from 'lucide-react';
import { memo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckToggle } from '@/components/CheckToggle';
import { HabitIcon } from '@/components/HabitIcon';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { useHabitActions } from '@/hooks/useHabitActions';
import { habitColorVars } from '@/lib/colors';
import { getCheckIn, isSuccess, periodCount, progressLabel, isPeriodic } from '@/lib/habits/schedule';
import { computeStreak, missedYesterday } from '@/lib/habits/streaks';
import { habitRestRun } from '@/lib/habits/breaks';
import { formatDate } from '@/lib/date';
import { t } from '@/lib/i18n/en';
import type { CheckInMap, DateKey, Habit } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useFocus } from '@/features/focus/focusStore';
import { NoteDialog } from './NoteDialog';

interface Props {
  habit: Habit;
  date: DateKey;
  today: DateKey;
  checkIns: CheckInMap;
  weekStart: 0 | 1;
  showIcon?: boolean;
  readOnly?: boolean;
}

/** A single habit check-in row: toggle, progress, steppers, streak and a context menu. */
export const HabitCheckRow = memo(function HabitCheckRow({ habit, date, today, checkIns, weekStart, showIcon = true, readOnly }: Props) {
  const { toggle, add, skip, tiny, slip } = useHabitActions();
  const nav = useNavigate();
  const [noteOpen, setNoteOpen] = useState(false);
  const startFocus = useFocus((s) => s.start);
  const ci = getCheckIn(checkIns, habit.id, date);
  const done = isSuccess(habit, ci);
  const streak = computeStreak(habit, checkIns, today, weekStart);
  const measurable = habit.type === 'count' || habit.type === 'duration';
  const partial = measurable && ci && !done ? ci.value / (habit.target ?? 1) : 0;
  let sub = progressLabel(habit, ci);
  if (isPeriodic(habit) && !ci?.skipped) sub = `${sub} · ${periodCount(habit, checkIns, date, weekStart)}/${habit.schedule.n} this ${habit.schedule.kind === 'timesPerMonth' ? 'month' : 'week'}`;
  // A multi-day rest for just this habit reads better as "Resting until Dec 20" than a bare "Rest day".
  const rest = ci?.skipped ? habitRestRun(habit, checkIns, date) : null;
  if (rest && rest.days > 1) sub = `🌴 ${t.habitsPage.restingUntil(formatDate(rest.to, { month: 'short', day: 'numeric' }))}`;
  const step = habit.step ?? (habit.type === 'duration' ? 5 : 1);

  return (
    <div className={cn('group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface-2/60', ci?.skipped && 'opacity-70')}>
      <CheckToggle
        checked={done}
        onToggle={() => toggle(habit, date)}
        label={done ? t.checkRow.uncheck(habit.name) : t.checkRow.check(habit.name)}
        partial={partial}
        disabled={readOnly}
        variant={ci?.skipped ? 'skip' : ci?.frozen ? 'frozen' : 'check'}
      />
      {showIcon && <HabitIcon emoji={habit.emoji} color={habit.color} size="sm" className="hidden sm:inline-grid" />}
      <div className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <Link to={`/habits/${habit.id}`} className={cn('truncate text-sm font-semibold text-fg hover:text-primary', done && 'text-fg-muted line-through decoration-fg-subtle/60')}>
            {habit.name}
          </Link>
          {date === today && !readOnly && missedYesterday(habit, checkIns, today) && (
            <span className="shrink-0 rounded-full bg-warning-soft px-1.5 py-px text-[10px] font-semibold text-warning-strong" title={t.checkRow.neverMissTwiceTip(habit.tinyVersion)}>
              {t.checkRow.neverMissTwice}
            </span>
          )}
        </span>
        <div className="flex min-w-0 items-center gap-1.5">
          <p className={cn('truncate text-xs', done ? 'text-success-strong' : 'text-fg-muted')}>
            {sub}
            {!done && habit.cue && <span className="hidden md:inline" title={t.checkRow.plan(habit.cue)}> · ↪ {habit.cue}</span>}
          </p>
          {measurable && !readOnly && (
            <span className="flex shrink-0 items-center gap-0.5">
              <button type="button" onClick={() => add(habit, date, -step)} disabled={!ci || ci.value <= 0} className="grid size-6 place-items-center rounded-md border border-border text-fg-muted hover:bg-surface-3 hover:text-fg disabled:opacity-30" aria-label={t.checkRow.decrease(habit.name, step)}>
                <Minus className="size-3" />
              </button>
              <button type="button" onClick={() => add(habit, date, step)} className="grid size-6 place-items-center rounded-md border border-border text-fg-muted hover:bg-surface-3 hover:text-fg" aria-label={t.checkRow.increase(habit.name, step)}>
                <Plus className="size-3" />
              </button>
            </span>
          )}
        </div>
      </div>
      <div className="hidden w-[68px] shrink-0 text-right sm:block" title={t.checkRow.best(streak.best, streak.unit)}>
        <span className={cn('inline-flex items-center gap-1 text-sm font-bold tabular-nums', streak.current > 0 && 'habit-text')} style={habitColorVars(habit.color)}>
          {streak.current > 0 && <Flame className="size-3.5" aria-hidden />}
          {streak.current}
        </span>
        <span className="block text-[11px] text-fg-muted">{t.checkRow.streak(streak.unit)}</span>
      </div>
      <span className="text-xs font-bold tabular-nums text-fg-muted sm:hidden" aria-label={t.checkRow.streakLabel(streak.current, streak.unit)}>🔥{streak.current}</span>
      {!readOnly && (
        <Menu>
          <MenuTrigger className="grid size-8 place-items-center rounded-md text-fg-subtle opacity-70 transition hover:bg-surface-3 hover:text-fg group-hover:opacity-100" aria-label={t.checkRow.more(habit.name)}>
            <MoreHorizontal className="size-4" />
          </MenuTrigger>
          <MenuContent>
            <MenuItem icon={<NotebookPen />} onSelect={() => setNoteOpen(true)}>{ci?.note || ci?.mood ? t.checkRow.editNote : t.checkRow.addNote}</MenuItem>
            {habit.type === 'duration' && (
              <MenuItem icon={<Timer />} onSelect={() => startFocus(habit.id, habit.target ?? 25, date)}>{t.checkRow.focus}</MenuItem>
            )}
            {!done && habit.type !== 'quit' && !ci?.skipped && (
              <MenuItem icon={<Sprout />} onSelect={() => tiny(habit, date)}>
                {t.checkRow.tiny(habit.tinyVersion)}
              </MenuItem>
            )}
            <MenuItem icon={<Moon />} onSelect={() => skip(habit, date)}>{ci?.skipped ? t.checkRow.undoRest : t.checkRow.rest}</MenuItem>
            {habit.type === 'quit' && <MenuItem icon={<CloudRain />} onSelect={() => slip(habit, date)}>{t.checkRow.slipped}</MenuItem>}
            <MenuSeparator />
            <MenuItem icon={<ExternalLink />} onSelect={() => nav(`/habits/${habit.id}`)}>{t.checkRow.open}</MenuItem>
          </MenuContent>
        </Menu>
      )}
      <NoteDialog habit={habit} date={date} open={noteOpen} onOpenChange={setNoteOpen} />
    </div>
  );
});
