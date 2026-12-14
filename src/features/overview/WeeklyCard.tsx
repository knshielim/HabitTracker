import { Sprout, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Card, CardHeader } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { ChartTooltipBox, axisProps, gridProps } from '@/components/charts/ChartTooltip';
import { addDays, formatDate, startOfWeekKey } from '@/lib/date';
import { dailySeries } from '@/lib/habits/stats';
import type { DateKey, ProfileData } from '@/lib/types';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n/en';

export function WeeklyCard({ data, today, date, onSelectDay }: { data: ProfileData; today: DateKey; date: DateKey; onSelectDay: (d: DateKey) => void }) {
  const [which, setWhich] = useState<'this' | 'last'>('this');
  const ws = data.profile.settings.weekStart;
  const animate = !useReducedMotion();
  const start = addDays(startOfWeekKey(today, ws), which === 'this' ? 0 : -7);
  const series = useMemo(() => {
    const s = dailySeries(data.habits, data.checkIns, start, addDays(start, 6), ws);
    return s.map((d) => ({ ...d, label: formatDate(d.date, { weekday: 'short' }), future: d.date > today, rateLabel: d.date > today || d.due === 0 ? '' : `${d.rate}%` }));
  }, [data.habits, data.checkIns, start, ws, today]);
  const prev = useMemo(() => dailySeries(data.habits, data.checkIns, addDays(start, -7), addDays(start, -1), ws), [data.habits, data.checkIns, start, ws]);
  const avgOf = (xs: { rate: number; due: number }[]) => {
    const v = xs.filter((x) => x.due > 0);
    return v.length ? Math.round(v.reduce((a, b) => a + b.rate, 0) / v.length) : 0;
  };
  const avg = avgOf(series.filter((d) => !d.future));
  const prevAvg = avgOf(prev);
  const hasData = series.some((d) => !d.future && d.due > 0);
  const hadPrev = prev.some((d) => d.due > 0);
  // The icon follows the note: positive notes get the up-arrow, everything else a sprout (no down-arrows: a dip is a fresh start).
  const up = hasData && (avg >= 80 || (hadPrev && avg > prevAvg));
  const note = weeklyNote({ hasData, hadPrev, avg, prevAvg });
  const summary = series.map((d) => `${d.label} ${d.future ? 'upcoming' : `${d.rate}%`}`).join(', ');

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.cards.weekly}
        action={
          <Select aria-label="Choose week" value={which} onChange={(e) => setWhich(e.target.value as 'this' | 'last')} className="h-8 w-[118px] text-xs">
            <option value="this">{t.cards.thisWeek}</option>
            <option value="last">{t.cards.lastWeek}</option>
          </Select>
        }
      />
      <figure className="h-[220px] px-2 pt-4 2xl:h-auto 2xl:min-h-[220px] 2xl:flex-1" aria-label={`Weekly completion: ${summary}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} margin={{ top: 30, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="wk-bar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity={1} />
                <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity={0.55} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} width={40} />
            <Tooltip cursor={{ fill: 'rgb(var(--surface-2))', radius: 8 }} content={({ active, payload }) => {
              const p = payload?.[0]?.payload as (typeof series)[number] | undefined;
              if (!active || !p) return null;
              return <ChartTooltipBox title={formatDate(p.date, { weekday: 'long', month: 'short', day: 'numeric' })} rows={p.future ? [{ label: 'Upcoming', value: '—' }] : p.due === 0 ? [{ label: 'Nothing due', value: '—' }] : [{ label: 'Completed', value: `${p.done}/${p.due}`, color: 'rgb(var(--primary))' }, { label: 'Rate', value: `${p.rate}%` }]} />;
            }} />
            <Bar dataKey="rate" shape={(p: unknown) => <StemBar {...(p as StemProps)} />} maxBarSize={34} onClick={(d) => {
              const p = (d as unknown as { payload?: { date?: string; future?: boolean } }).payload;
              if (p?.date && !p.future) onSelectDay(p.date);
            }} className="cursor-pointer" isAnimationActive={animate}>
              {series.map((d) => (
                <Cell key={d.date} fill={d.future ? 'rgb(var(--surface-3))' : 'url(#wk-bar)'} stroke={d.date === date ? 'rgb(var(--primary-strong))' : undefined} strokeWidth={d.date === date ? 2 : 0} />
              ))}
              <LabelList dataKey="rateLabel" position="top" offset={14} stroke="none" className="fill-fg-muted text-[11px] font-semibold" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </figure>
      <div className="m-5 mt-3 flex items-center justify-between rounded-2xl border border-dashed border-border bg-surface-2/70 px-4 py-3">
        <div>
          <p className="text-xs text-fg-muted">{t.cards.weeklyAverage}</p>
          <p className="num text-2xl font-semibold">{avg}%</p>
        </div>
        <p className={cn('inline-flex items-center gap-1 text-xs font-semibold', up ? 'text-success-strong' : 'text-fg-muted')}>
          {up ? <TrendingUp className="size-4" aria-hidden /> : <Sprout className="size-4" aria-hidden />} {note}
        </p>
      </div>
    </Card>
  );
}

type StemProps = { x?: number; y?: number; width?: number; height?: number; fill?: string; stroke?: string; payload?: { future?: boolean; due?: number; rate?: number } };

/** A bar drawn as a plant stem: rounded column with a leaf pair sprouting from the top on good days. */
function StemBar({ x = 0, y = 0, width = 0, height = 0, fill, stroke, payload }: StemProps) {
  if (height <= 0) return null;
  const w = Math.min(width, 26);
  const cx = x + width / 2;
  const left = cx - w / 2;
  const leaf = !payload?.future && (payload?.rate ?? 0) >= 50;
  return (
    <g>
      <rect x={left} y={y} width={w} height={height} rx={w / 2} fill={fill} stroke={stroke} strokeWidth={stroke ? 2 : 0} />
      {leaf && (
        <g transform={`translate(${cx} ${y + 2})`} aria-hidden>
          <path d="M0 0c-3-8-11-11-17-9 2 7 9 11 17 9Z" fill="rgb(var(--leaf))" />
          <path d="M0 0c3-8 11-11 17-9-2 7-9 11-17 9Z" fill="rgb(var(--leaf))" opacity=".8" />
        </g>
      )}
    </g>
  );
}

/** Friendly, honest one-liner under the weekly average — never "Up 0 pts". */
export function weeklyNote({ hasData, hadPrev, avg, prevAvg }: { hasData: boolean; hadPrev: boolean; avg: number; prevAvg: number }): string {
  if (!hasData) return 'Your week starts with one check-in';
  if (avg >= 80) return 'Great consistency!';
  if (!hadPrev) return 'First week on the board';
  const diff = avg - prevAvg;
  if (diff > 0) return `Up ${diff} pts on last week`;
  if (diff === 0) return 'Steady with last week';
  return 'Every day is a fresh start';
}
