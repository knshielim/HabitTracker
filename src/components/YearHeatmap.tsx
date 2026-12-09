import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { HEAT_COLORS, heatLevel, monthShort, ratioText, shortDayLabel } from '@/features/calendar/heat';
import { HABIT_COLORS } from '@/lib/colors';
import { addDays, startOfWeekKey } from '@/lib/date';
import { getCheckIn, inLifetime, isPeriodic, isScheduled, isSuccess } from '@/lib/habits/schedule';
import { dayRatio } from '@/lib/habits/stats';
import type { CheckInMap, DateKey, Habit } from '@/lib/types';
import { cn } from '@/lib/utils';

type HabitCellState = 'done' | 'partial' | 'skipped' | 'frozen' | 'missed' | 'open' | 'unscheduled';

interface Cell {
  date: DateKey;
  future: boolean;
  bg: string;
  label: string;
  /** Overall mode: did anything happen? Used for the summary. */
  active: boolean;
  rate: number;
}

const HABIT_STATE_TEXT: Record<HabitCellState, string> = {
  done: 'done',
  partial: 'partly done',
  skipped: 'rest day',
  frozen: 'protected by a freeze',
  missed: 'not done',
  open: 'no check-in',
  unscheduled: 'not scheduled',
};

function habitCellStyle(state: HabitCellState, color: string): string {
  switch (state) {
    case 'done':
      return color;
    case 'partial':
      return `color-mix(in srgb, ${color} 45%, rgb(var(--surface-3)))`;
    case 'skipped':
      return `repeating-linear-gradient(135deg, color-mix(in srgb, ${color} 40%, rgb(var(--surface-3))) 0 2px, rgb(var(--surface-3)) 2px 4px)`;
    case 'frozen':
      return 'rgb(var(--info) / 0.55)';
    case 'missed':
    case 'open':
      return 'rgb(var(--surface-3))';
    case 'unscheduled':
      return 'transparent';
  }
}

function habitState(h: Habit, map: CheckInMap, date: DateKey): HabitCellState {
  const ci = getCheckIn(map, h.id, date);
  if (ci?.skipped) return 'skipped';
  if (ci?.frozen) return 'frozen';
  if (isSuccess(h, ci)) return 'done';
  if (!inLifetime(h, date) || !isScheduled(h, date)) return 'unscheduled';
  if (ci && ci.value > 0 && (h.type === 'count' || h.type === 'duration')) return 'partial';
  return isPeriodic(h) ? 'open' : 'missed';
}

export interface YearHeatmapProps {
  habits: Habit[];
  checkIns: CheckInMap;
  today: DateKey;
  weekStart: 0 | 1;
  /** Number of week columns (default 53). */
  weeks?: number;
  /** Per-habit mode: cells show done / rest / frozen / missed / not scheduled in the habit colour. */
  habit?: Habit;
  onSelectDay?: (date: DateKey) => void;
  /** Smaller cells, no labels or legend. */
  compact?: boolean;
  className?: string;
}

/** GitHub-style contribution grid: columns are weeks, rows are weekdays. */
export const YearHeatmap = memo(function YearHeatmap({
  habits,
  checkIns,
  today,
  weekStart,
  weeks = 53,
  habit,
  onSelectDay,
  compact = false,
  className,
}: YearHeatmapProps): JSX.Element {
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const gap = compact ? 2 : 3;
  const nWeeks = Math.max(1, Math.floor(weeks));
  // Cells grow to fill the available width (so a full year fits on desktop) but never shrink below a tappable minimum.
  const [fit, setFit] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const labelW = compact ? 0 : 32;
      const size = Math.floor((el.clientWidth - labelW) / nWeeks) - gap;
      setFit(Math.max(compact ? 8 : 11, Math.min(compact ? 14 : 18, size)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [compact, nWeeks, gap]);
  const cellSize = fit ?? (compact ? 10 : 13);

  const start = useMemo(() => startOfWeekKey(addDays(today, -(nWeeks - 1) * 7), weekStart), [today, nWeeks, weekStart]);

  const cells = useMemo<Cell[]>(() => {
    const out: Cell[] = [];
    const color = habit ? (HABIT_COLORS[habit.color] ?? HABIT_COLORS.violet).fg : '';
    for (let i = 0; i < nWeeks * 7; i++) {
      const date = addDays(start, i);
      const future = date > today;
      const day = shortDayLabel(date);
      if (future) {
        out.push({ date, future, bg: 'transparent', label: day, active: false, rate: 0 });
        continue;
      }
      if (habit) {
        const st = habitState(habit, checkIns, date);
        out.push({ date, future, bg: habitCellStyle(st, color), label: `${day}: ${habit.name} ${HABIT_STATE_TEXT[st]}`, active: st === 'done', rate: st === 'done' ? 100 : 0 });
      } else {
        const r = dayRatio(habits, checkIns, date, weekStart);
        out.push({ date, future, bg: HEAT_COLORS[heatLevel(r.rate, r.due)], label: `${day}: ${ratioText(r.done, r.due, r.rate)}`, active: r.done > 0, rate: r.rate });
      }
    }
    return out;
  }, [habits, checkIns, today, weekStart, habit, nWeeks, start]);

  const monthLabels = useMemo(() => {
    const labels: { col: number; text: string }[] = [];
    let lastCol = -3;
    for (let c = 0; c < nWeeks; c++) {
      const first = addDays(start, c * 7);
      // A column starts a month label if any of its days is the 1st (or it's the first column mid-month).
      let monthStart: DateKey | null = null;
      for (let r = 0; r < 7; r++) {
        const d = addDays(first, r);
        if (d.endsWith('-01')) monthStart = d;
      }
      if (c === 0 && !monthStart && first.slice(8) <= '24') monthStart = first;
      if (monthStart && c - lastCol >= 3) {
        labels.push({ col: c, text: monthShort(monthStart) });
        lastCol = c;
      }
    }
    return labels;
  }, [start, nWeeks]);

  const summary = useMemo(() => {
    const past = cells.filter((c) => !c.future);
    const activeDays = past.filter((c) => c.active).length;
    if (habit) return `${habit.name}: completed on ${activeDays} of the last ${past.length} days`;
    return `Completion heatmap for the last ${nWeeks} weeks: something done on ${activeDays} of ${past.length} days`;
  }, [cells, habit, nWeeks]);

  const todayIndex = useMemo(() => cells.findIndex((c) => c.date === today), [cells, today]);
  const [focusIdx, setFocusIdx] = useState<number | null>(null);
  const activeIdx = focusIdx ?? (todayIndex >= 0 ? todayIndex : cells.length - 1);

  // Scroll to the most recent week on mount / when the range changes.
  // Keep it pinned to the end while the layout settles (fonts, animations, resizes) until the user scrolls.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let userScrolled = false;
    const pin = () => {
      if (!userScrolled) el.scrollLeft = el.scrollWidth;
    };
    pin();
    const onUser = () => (userScrolled = true);
    el.addEventListener('pointerdown', onUser);
    el.addEventListener('wheel', onUser, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(pin) : null;
    ro?.observe(el);
    const raf = requestAnimationFrame(pin);
    const t = window.setTimeout(pin, 600);
    return () => {
      ro?.disconnect();
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
      el.removeEventListener('pointerdown', onUser);
      el.removeEventListener('wheel', onUser);
    };
  }, [start]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const delta = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key];
      let next: number | undefined;
      if (delta !== undefined) next = activeIdx + delta;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = todayIndex >= 0 ? todayIndex : cells.length - 1;
      if (next === undefined) return;
      e.preventDefault();
      if (next < 0 || next >= cells.length || cells[next].future) return;
      setFocusIdx(next);
      const btn = gridRef.current?.querySelector<HTMLButtonElement>(`[data-idx="${next}"]`);
      btn?.focus();
      btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    },
    [activeIdx, cells, todayIndex],
  );

  const interactive = !!onSelectDay;
  const gridStyle: CSSProperties = {
    gridTemplateRows: `repeat(7, ${cellSize}px)`,
    gridAutoColumns: `${cellSize}px`,
    gap,
  };
  const weekdayLabels = useMemo(
    () => Array.from({ length: 7 }, (_, r) => {
      const wd = (r + weekStart) % 7;
      return wd === 1 ? 'Mon' : wd === 3 ? 'Wed' : wd === 5 ? 'Fri' : '';
    }),
    [weekStart],
  );

  return (
    <div className={cn('min-w-0', className)}>
      <div ref={scrollRef} className="scrollbar-thin overflow-x-auto pb-1" tabIndex={interactive ? undefined : 0} aria-label={interactive ? undefined : 'Scrollable year heatmap'} role={interactive ? undefined : 'region'}>
        <div className="inline-flex gap-2">
          {!compact && (
            <div className="grid shrink-0 text-2xs text-fg-subtle" style={{ gridTemplateRows: `14px repeat(7, ${cellSize}px)`, rowGap: gap }} aria-hidden>
              <span />
              {weekdayLabels.map((l, i) => (
                <span key={i} className="leading-none" style={{ lineHeight: `${cellSize}px` }}>{l}</span>
              ))}
            </div>
          )}
          <div>
            {!compact && (
              <div className="relative h-[14px] text-2xs text-fg-muted" aria-hidden style={{ marginBottom: gap }}>
                {monthLabels.map((m) => (
                  <span key={m.col} className="absolute top-0 leading-none" style={{ left: m.col * (cellSize + gap) }}>
                    {m.text}
                  </span>
                ))}
              </div>
            )}
            <div
              ref={gridRef}
              className="grid grid-flow-col"
              style={gridStyle}
              role={interactive ? 'group' : 'img'}
              aria-label={summary}
              onKeyDown={interactive ? onKeyDown : undefined}
            >
              {cells.map((c, i) => {
                const style: CSSProperties = {
                  background: c.bg,
                  visibility: c.future ? 'hidden' : undefined,
                  boxShadow: c.bg === 'transparent' && !c.future ? 'inset 0 0 0 1px rgb(var(--surface-3))' : undefined,
                };
                const cls = cn(
                  'block rounded-[3px]',
                  c.date === today && 'ring-1 ring-fg/40 ring-offset-1 ring-offset-surface',
                );
                if (!interactive || c.future)
                  return <span key={c.date} className={cls} style={style} title={c.future ? undefined : c.label} aria-hidden={interactive || undefined} />;
                return (
                  <button
                    key={c.date}
                    type="button"
                    data-idx={i}
                    tabIndex={i === activeIdx ? 0 : -1}
                    aria-label={c.label}
                    title={c.label}
                    onClick={() => {
                      setFocusIdx(i);
                      onSelectDay?.(c.date);
                    }}
                    onFocus={() => setFocusIdx(i)}
                    className={cn(cls, 'transition-transform duration-fast hover:scale-125 focus-visible:scale-125 focus-visible:outline-offset-1')}
                    style={style}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {!compact && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-2xs text-fg-subtle">
          {habit ? (
            <HabitLegend color={(HABIT_COLORS[habit.color] ?? HABIT_COLORS.violet).fg} />
          ) : (
            <div className="flex items-center gap-1" role="img" aria-label="Legend: lighter squares mean fewer habits completed, darker squares mean more">
              <span aria-hidden>Less</span>
              {HEAT_COLORS.map((bg, i) => (
                <span key={i} className="size-[11px] rounded-[3px]" style={{ background: bg }} aria-hidden />
              ))}
              <span aria-hidden>More</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

function HabitLegend({ color }: { color: string }) {
  const items: HabitCellState[] = ['done', 'partial', 'skipped', 'frozen', 'missed', 'unscheduled'];
  return (
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-label="Legend">
      {items.map((s) => (
        <li key={s} className="flex items-center gap-1">
          <span
            className="size-[11px] rounded-[3px]"
            style={{ background: habitCellStyle(s, color), boxShadow: s === 'unscheduled' ? 'inset 0 0 0 1px rgb(var(--surface-3))' : undefined }}
            aria-hidden
          />
          {HABIT_STATE_TEXT[s][0].toUpperCase() + HABIT_STATE_TEXT[s].slice(1)}
        </li>
      ))}
    </ul>
  );
}
