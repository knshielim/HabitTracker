import { useReducedMotion } from 'framer-motion';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { axisProps, ChartTooltipBox, gridProps } from '@/components/charts/ChartTooltip';
import { Card, CardHeader } from '@/components/ui/card';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useIsDark } from '@/hooks/useTheme';
import { CATEGORIES } from '@/lib/categories';
import { HABIT_COLORS } from '@/lib/colors';
import type { HabitColor } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { CategorySlice, HabitBar, SeriesPoint, SlotBar, WeekdayBar } from './compute';

const PRIMARY = 'rgb(var(--primary))';
const CURSOR = { fill: 'rgb(var(--surface-2))', opacity: 0.6 };

function useHabitHex() {
  const dark = useIsDark();
  return (c: HabitColor) => {
    const x = HABIT_COLORS[c] ?? HABIT_COLORS.violet;
    return dark ? x.darkFg : x.fg;
  };
}

/** Recharts-safe unique id (no colons). */
function useSvgId(prefix: string) {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

/** Visual-only chart body: `inert` removes it (and Recharts' focusable SVG) from the accessibility tree. */
function ChartBody({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.setAttribute('inert', '');
  }, []);
  return <div ref={ref} aria-hidden>{children}</div>;
}

/** Card + accessible figure wrapper: chart is hidden from AT, a text summary is provided instead. */
export function ChartFigure({ title, subtitle, summary, children, className, action }: { title: string; subtitle?: ReactNode; summary: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <Card className={cn('flex min-w-0 flex-col', className)}>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <figure aria-label={title} className="m-0 min-w-0 flex-1 px-3 pb-4 pt-3 sm:px-4">
        <ChartBody>{children}</ChartBody>
        <figcaption className="sr-only">{summary}</figcaption>
      </figure>
    </Card>
  );
}

function ChartFallback({ children }: { children: ReactNode }) {
  return <div className="grid h-full place-items-center px-4 text-center text-sm text-fg-muted">{children}</div>;
}

/* ---------------- Completion over time ---------------- */
export function CompletionChart({ data, bucket }: { data: SeriesPoint[]; bucket: 'day' | 'week' }) {
  const reduce = useReducedMotion();
  const mobile = useMediaQuery('(max-width: 640px)');
  const gid = useSvgId('completion');
  return (
    <div className="h-64 sm:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={PRIMARY} stopOpacity={0.35} />
              <stop offset="100%" stopColor={PRIMARY} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={mobile ? 28 : 16} tickMargin={8} />
          <YAxis {...axisProps} domain={[0, 100]} ticks={mobile ? [0, 50, 100] : [0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} width={42} />
          <Tooltip
            cursor={{ stroke: 'rgb(var(--border))', strokeWidth: 1 }}
            content={({ active, payload }) => {
              const p = active && payload?.[0] ? (payload[0].payload as SeriesPoint) : null;
              if (!p) return null;
              return <ChartTooltipBox title={p.full} rows={[{ label: 'Completion', value: `${p.rate}%`, color: PRIMARY }, { label: 'Done', value: `${p.done}/${p.due}` }]} />;
            }}
          />
          <Area
            type="monotone"
            dataKey="rate"
            stroke={PRIMARY}
            strokeWidth={2}
            fill={`url(#${gid})`}
            dot={bucket === 'week' && data.length <= 14 ? { r: 3, fill: PRIMARY, strokeWidth: 0 } : false}
            activeDot={{ r: 5, stroke: 'rgb(var(--surface))', strokeWidth: 2, fill: PRIMARY }}
            isAnimationActive={!reduce}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------- By habit (horizontal bars) ---------------- */
export function HabitBarsChart({ data }: { data: HabitBar[] }) {
  const reduce = useReducedMotion();
  const hex = useHabitHex();
  const mobile = useMediaQuery('(max-width: 640px)');
  if (!data.length) return <div className="h-40"><ChartFallback>No scheduled habits in this range yet.</ChartFallback></div>;
  const rows = data.map((r) => ({
    name: `${r.habit.emoji} ${r.habit.name.length > (mobile ? 12 : 20) ? `${r.habit.name.slice(0, mobile ? 11 : 19)}…` : r.habit.name}`,
    full: r.habit.name,
    rate: r.rate,
    done: r.done,
    due: r.due,
    color: hex(r.habit.color),
  }));
  return (
    <div style={{ height: Math.max(160, rows.length * 38 + 24) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }} barCategoryGap={8}>
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis type="category" dataKey="name" {...axisProps} width={mobile ? 110 : 160} tick={{ ...axisProps.tick, fill: 'rgb(var(--fg))' }} />
          <Tooltip
            cursor={CURSOR}
            content={({ active, payload }) => {
              const p = active && payload?.[0] ? (payload[0].payload as (typeof rows)[number]) : null;
              if (!p) return null;
              return <ChartTooltipBox title={p.full} rows={[{ label: 'Completion', value: `${p.rate}%`, color: p.color }, { label: 'Done', value: `${p.done}/${p.due}` }]} />;
            }}
          />
          <Bar dataKey="rate" radius={[4, 4, 4, 4]} maxBarSize={18} background={{ fill: 'rgb(var(--surface-2))', radius: 4 }} isAnimationActive={!reduce}>
            {rows.map((r) => <Cell key={r.full} fill={r.color} />)}
            <LabelList dataKey="rate" position="right" formatter={(v: number) => `${v}%`} style={{ fill: 'rgb(var(--fg-muted))', fontSize: 12, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------- By category (donut + legend) ---------------- */
export function CategoryDonut({ data, total }: { data: CategorySlice[]; total: number }) {
  const reduce = useReducedMotion();
  const hex = useHabitHex();
  if (!data.length) return <div className="h-56"><ChartFallback>Check in on a habit to see your category mix.</ChartFallback></div>;
  const slices = data.map((d) => ({ ...d, color: hex(CATEGORIES[d.category].color) }));
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col 2xl:flex-row">
      <div className="relative size-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              content={({ active, payload }) => {
                const p = active && payload?.[0] ? (payload[0].payload as (typeof slices)[number]) : null;
                if (!p) return null;
                return <ChartTooltipBox title={`${p.emoji} ${p.label}`} rows={[{ label: 'Check-ins', value: p.done, color: p.color }, { label: 'Share', value: `${p.share}%` }]} />;
              }}
            />
            <Pie data={slices} dataKey="done" nameKey="label" innerRadius="62%" outerRadius="92%" paddingAngle={slices.length > 1 ? 2 : 0} stroke="rgb(var(--surface))" strokeWidth={2} cornerRadius={4} isAnimationActive={!reduce}>
              {slices.map((s) => <Cell key={s.category} fill={s.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="font-display text-2xl font-bold tabular-nums text-fg">{total.toLocaleString()}</div>
            <div className="text-xs text-fg-muted">check-ins</div>
          </div>
        </div>
      </div>
      <ul className="grid w-full min-w-0 gap-1.5 text-sm">
        {slices.map((s) => (
          <li key={s.category} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="truncate text-fg">{s.emoji} {s.label}</span>
            <span className="ml-auto tabular-nums text-fg-muted">{s.share}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- By weekday ---------------- */
export function WeekdayChart({ data, bestDay }: { data: WeekdayBar[]; bestDay: number | null }) {
  const reduce = useReducedMotion();
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="short" {...axisProps} tickMargin={8} />
          <YAxis {...axisProps} domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v: number) => `${v}%`} width={42} />
          <Tooltip
            cursor={CURSOR}
            content={({ active, payload }) => {
              const p = active && payload?.[0] ? (payload[0].payload as WeekdayBar) : null;
              if (!p) return null;
              return <ChartTooltipBox title={p.long} rows={[{ label: 'Completion', value: p.due ? `${p.rate}%` : '—', color: PRIMARY }]} />;
            }}
          />
          <Bar dataKey="rate" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={!reduce}>
            {data.map((d) => <Cell key={d.day} fill={d.day === bestDay ? PRIMARY : 'rgb(var(--primary) / 0.32)'} />)}
            <LabelList dataKey="rate" position="top" formatter={(v: number) => `${v}%`} style={{ fill: 'rgb(var(--fg-muted))', fontSize: 11, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------- By time of day ---------------- */
/** Emoji above the slot name, so four slots fit side by side on narrow cards without colliding. */
function SlotTick({ x = 0, y = 0, payload, rows }: { x?: number; y?: number; payload?: { index: number }; rows: { emoji: string; label: string }[] }) {
  const r = payload ? rows[payload.index] : undefined;
  if (!r) return null;
  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="middle" dy={12} fontSize={13} aria-hidden>{r.emoji}</text>
      <text textAnchor="middle" dy={28} fontSize={11} fill="rgb(var(--fg-muted))">{r.label}</text>
    </g>
  );
}

export function TimeOfDayChart({ data }: { data: SlotBar[] }) {
  const reduce = useReducedMotion();
  const gid = useSvgId('tod');
  if (!data.length) return <div className="h-56"><ChartFallback>Add a habit to see when you shine.</ChartFallback></div>;
  const best = data.reduce((a, b) => (b.rate > a.rate ? b : a));
  const rows = data.map((d) => ({ ...d, name: `${d.emoji} ${d.label}` }));
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 20, right: 4, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--info))" stopOpacity={1} />
              <stop offset="100%" stopColor="rgb(var(--info))" stopOpacity={0.55} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="name" {...axisProps} tickMargin={4} interval={0} height={40} tick={<SlotTick rows={rows} />} />
          <YAxis {...axisProps} domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v: number) => `${v}%`} width={42} />
          <Tooltip
            cursor={CURSOR}
            content={({ active, payload }) => {
              const p = active && payload?.[0] ? (payload[0].payload as (typeof rows)[number]) : null;
              if (!p) return null;
              return <ChartTooltipBox title={p.name} rows={[{ label: 'Completion', value: `${p.rate}%`, color: 'rgb(var(--info))' }, { label: 'Habits', value: p.count }]} />;
            }}
          />
          <Bar dataKey="rate" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={!reduce}>
            {rows.map((d) => <Cell key={d.slot} fill={d.slot === best.slot ? `url(#${gid})` : 'rgb(var(--info) / 0.3)'} />)}
            <LabelList dataKey="rate" position="top" formatter={(v: number) => `${v}%`} style={{ fill: 'rgb(var(--fg-muted))', fontSize: 11, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
