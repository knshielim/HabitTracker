import { CalendarCheck, ChevronLeft, ChevronRight, Flame, Sparkles, Target } from 'lucide-react';
import { memo, useCallback, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ProgressRing } from '@/components/ui/progress';
import { MOODS } from '@/features/habits/MoodPicker';
import { addDays, endOfMonthKey, formatDate, startOfWeekKey, weekdayNames } from '@/lib/date';
import { dayResting } from '@/lib/habits/breaks';
import { getCheckIn } from '@/lib/habits/schedule';
import { dayRatio, type Ratio } from '@/lib/habits/stats';
import type { CheckInMap, DateKey, DayLog, Habit } from '@/lib/types';
import { cn, pct } from '@/lib/utils';
import { ratioText, shiftMonth, shortDayLabel } from './heat';

interface Props {
  month: DateKey; // YYYY-MM-01
  onMonthChange: (m: DateKey) => void;
  habits: Habit[];
  checkIns: CheckInMap;
  dayLogs: Record<DateKey, DayLog>;
  today: DateKey;
  weekStart: 0 | 1;
  onSelectDay: (d: DateKey) => void;
}

interface DayInfo extends Ratio {
  date: DateKey;
  inMonth: boolean;
  future: boolean;
  /** Every scheduled habit is a rest day (e.g. part of a planned break). */
  resting: boolean;
  /** Habits done as their tiny version that day. */
  tiny: number;
}

export function MonthView({
  month,
  onMonthChange,
  habits,
  checkIns,
  dayLogs,
  today,
  weekStart,
  onSelectDay,
}: Props) {
  const monthEnd = endOfMonthKey(month);
  const days = useMemo<DayInfo[]>(() => {
    const start = startOfWeekKey(month, weekStart);
    const end = addDays(startOfWeekKey(monthEnd, weekStart), 6);
    const out: DayInfo[] = [];
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const future = d > today;
      const r = future ? { done: 0, due: 0, rate: 0 } : dayRatio(habits, checkIns, d, weekStart);
      const tiny = future
        ? 0
        : habits.reduce((n, h) => {
            const ci = getCheckIn(checkIns, h.id, d);
            return ci?.tiny && ci.completed ? n + 1 : n;
          }, 0);
      out.push({
        date: d,
        inMonth: d >= month && d <= monthEnd,
        future,
        resting: dayResting(habits, checkIns, d) === true,
        tiny,
        ...r,
      });
    }
    return out;
  }, [month, monthEnd, habits, checkIns, today, weekStart]);

  const summary = useMemo(() => {
    let done = 0;
    let due = 0;
    let perfect = 0;
    let run = 0;
    let best = 0;
    let moods = 0;
    for (const d of days) {
      if (!d.inMonth || d.future) continue;
      done += d.done;
      due += d.due;
      if (d.due > 0 && d.done === d.due) perfect++;
      if (d.done > 0) run++;
      else if (d.due > 0 && d.date !== today) run = 0;
      best = Math.max(best, run);
      if (dayLogs[d.date]?.mood) moods++;
    }
    return { rate: pct(done, due), perfect, best, moods, started: month <= today };
  }, [days, dayLogs, month, today]);

  const isCurrent = month.slice(0, 7) === today.slice(0, 7);
  const label = formatDate(month, { month: 'long', year: 'numeric' });

  // Roving focus between day buttons.
  const [focusDate, setFocusDate] = useState<DateKey | null>(null);
  const tabbable =
    focusDate && days.some((d) => d.date === focusDate) ? focusDate : isCurrent ? today : month;
  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (delta === undefined) return;
      e.preventDefault();
      const next = addDays(tabbable, delta);
      if (next < days[0].date || next > days[days.length - 1].date) {
        onMonthChange(shiftMonth(month, delta > 0 ? 1 : -1));
        setFocusDate(next);
        requestAnimationFrame(() =>
          document.querySelector<HTMLButtonElement>(`[data-cal-day="${next}"]`)?.focus(),
        );
        return;
      }
      setFocusDate(next);
      e.currentTarget.querySelector<HTMLButtonElement>(`[data-cal-day="${next}"]`)?.focus();
    },
    [tabbable, days, month, onMonthChange],
  );

  const shortNames = weekdayNames(weekStart, 'short');
  const narrowNames = weekdayNames(weekStart, 'narrow');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            aria-label="Previous month"
          >
            <ChevronLeft aria-hidden />
          </Button>
          <h2
            className="min-w-[9.5rem] text-center font-display text-lg font-semibold text-fg"
            aria-live="polite"
          >
            {label}
          </h2>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            aria-label="Next month"
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onMonthChange(`${today.slice(0, 7)}-01`)}
          disabled={isCurrent}
        >
          <CalendarCheck aria-hidden /> Today
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="list" aria-label="Month summary">
        <Stat
          icon={<Target aria-hidden />}
          label="Completion"
          value={summary.started ? `${summary.rate}%` : '–'}
        />
        <Stat icon={<Sparkles aria-hidden />} label="Perfect days" value={summary.perfect} />
        <Stat
          icon={<Flame aria-hidden />}
          label="Best streak"
          value={`${summary.best} day${summary.best === 1 ? '' : 's'}`}
        />
        <Stat icon={<span aria-hidden>🙂</span>} label="Moods logged" value={summary.moods} />
      </div>

      <div className="card p-2 sm:p-3">
        <div className="mb-1 grid grid-cols-7 gap-1 sm:gap-2" aria-hidden>
          {shortNames.map((n, i) => (
            <div
              key={n}
              className="py-1 text-center text-2xs font-semibold uppercase tracking-wide text-fg-subtle"
            >
              <span className="sm:hidden">{narrowNames[i]}</span>
              <span className="hidden sm:inline">{n}</span>
            </div>
          ))}
        </div>
        <div
          className="grid grid-cols-7 gap-1 sm:gap-2"
          role="group"
          aria-label={`Days of ${label}`}
          onKeyDown={onKeyDown}
        >
          {days.map((d) => (
            <DayCell
              key={d.date}
              info={d}
              today={today}
              mood={dayLogs[d.date]?.mood}
              tabbable={d.date === tabbable}
              onSelect={onSelectDay}
              onFocusDay={setFocusDate}
            />
          ))}
        </div>
      </div>
      <p className="text-xs text-fg-subtle">
        Tip: pick any day to check in, add a mood or jot a note. Arrow keys move between days.
      </p>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div
      role="listitem"
      className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 shadow-xs"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary-soft text-primary [&_svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-2xs font-medium uppercase tracking-wide text-fg-subtle">
          {label}
        </p>
        <p className="font-display text-lg font-semibold tabular-nums text-fg">{value}</p>
      </div>
    </div>
  );
}

const DayCell = memo(function DayCell({
  info,
  today,
  mood,
  tabbable,
  onSelect,
  onFocusDay,
}: {
  info: DayInfo;
  today: DateKey;
  mood?: number;
  tabbable: boolean;
  onSelect: (d: DateKey) => void;
  onFocusDay: (d: DateKey) => void;
}) {
  const { date, inMonth, future, done, due, rate, resting, tiny } = info;
  const isToday = date === today;
  const perfect = !future && due > 0 && done === due;
  const m = mood ? MOODS.find((x) => x.value === mood) : undefined;
  const ringColor = perfect ? 'rgb(var(--success))' : undefined;
  const parts = [
    shortDayLabel(date) + (isToday ? ' (today)' : ''),
    resting ? 'rest day' : future ? 'upcoming' : ratioText(done, due, rate),
  ];
  if (perfect) parts.push('perfect day');
  if (tiny > 0) parts.push(`${tiny} tiny version${tiny === 1 ? '' : 's'}`);
  if (m) parts.push(`mood ${m.label}`);
  const showRing = !future && due > 0;

  return (
    <button
      type="button"
      data-cal-day={date}
      tabIndex={tabbable ? 0 : -1}
      aria-label={parts.join(', ')}
      aria-current={isToday ? 'date' : undefined}
      title={parts.join(' · ')}
      onClick={() => {
        onFocusDay(date);
        onSelect(date);
      }}
      onFocus={() => onFocusDay(date)}
      className={cn(
        'group relative flex min-h-[54px] flex-col items-stretch rounded-md border border-transparent p-1 text-left transition-colors duration-fast sm:min-h-[92px] sm:p-2',
        'hover:border-border hover:bg-surface-2',
        inMonth && !future && 'bg-surface-2/50',
        future && inMonth && 'border-dashed border-border/70',
        isToday && 'border-primary bg-primary-soft/60 ring-2 ring-primary/40',
      )}
    >
      <span className="flex items-start justify-between gap-0.5 leading-none">
        <span
          className={cn(
            'text-2xs font-semibold tabular-nums sm:text-sm',
            isToday
              ? 'text-primary'
              : inMonth && !future
                ? 'text-fg'
                : 'font-medium text-fg-subtle',
          )}
        >
          {Number(date.slice(8))}
        </span>
        <span className="flex items-center gap-0.5 leading-none" aria-hidden>
          {tiny > 0 && <span className="hidden text-[10px] sm:inline sm:text-xs">🌱</span>}
          {m && <span className="text-[10px] sm:text-sm">{m.emoji}</span>}
        </span>
      </span>
      <span className="mt-auto flex justify-center pt-1" aria-hidden>
        {resting && !showRing ? (
          <span className="grid h-[22px] place-items-center text-sm sm:h-[46px] sm:text-xl">
            🌴
          </span>
        ) : showRing ? (
          <>
            <ProgressRing
              value={rate}
              size={22}
              stroke={3}
              color={ringColor}
              className="sm:hidden"
            />
            <ProgressRing
              value={rate}
              size={46}
              stroke={5}
              color={ringColor}
              className="hidden sm:inline-grid"
            >
              <span
                className={cn(
                  'text-2xs font-bold tabular-nums',
                  perfect ? 'text-success-strong' : 'text-fg-muted',
                )}
              >
                {rate}%
              </span>
            </ProgressRing>
          </>
        ) : (
          <span className="grid h-[22px] place-items-center text-2xs text-fg-subtle sm:h-[46px]">
            {future ? '' : '·'}
          </span>
        )}
      </span>
    </button>
  );
});
