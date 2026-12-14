import { useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardHeader } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { ChartTooltipBox, axisProps, gridProps } from '@/components/charts/ChartTooltip';
import { addDays, endOfMonthKey, formatDate, startOfMonthKey } from '@/lib/date';
import { dailySeries } from '@/lib/habits/stats';
import type { DateKey, ProfileData } from '@/lib/types';
import { t } from '@/lib/i18n/en';

type Range = 'month' | 'last' | '90';

export function MonthlyCard({ data, today, onSelectDay }: { data: ProfileData; today: DateKey; onSelectDay: (d: DateKey) => void }) {
  const [range, setRange] = useState<Range>('month');
  const ws = data.profile.settings.weekStart;
  const animate = !useReducedMotion();
  const [from, to] = useMemo((): [DateKey, DateKey] => {
    if (range === 'month') return [startOfMonthKey(today), today];
    if (range === 'last') {
      const s = startOfMonthKey(addDays(startOfMonthKey(today), -1));
      return [s, endOfMonthKey(s)];
    }
    return [addDays(today, -89), today];
  }, [range, today]);

  const series = useMemo(() => {
    const raw = dailySeries(data.habits, data.checkIns, from, to, ws);
    if (range !== '90') return raw.map((d) => ({ ...d, label: formatDate(d.date) }));
    // 7-day rolling average keeps 90 days readable.
    return raw.map((d, i) => {
      const win = raw.slice(Math.max(0, i - 6), i + 1).filter((x) => x.due > 0);
      const rate = win.length ? Math.round(win.reduce((a, b) => a + b.rate, 0) / win.length) : 0;
      return { ...d, rate, label: formatDate(d.date) };
    });
  }, [data.habits, data.checkIns, from, to, ws, range]);

  const last = series[series.length - 1];
  const valid = series.filter((d) => d.due > 0);
  const avg = valid.length ? Math.round(valid.reduce((a, b) => a + b.rate, 0) / valid.length) : 0;
  const ticks = series.length > 1 ? [series[0].label, series[Math.floor(series.length / 3)].label, series[Math.floor((2 * series.length) / 3)].label, last.label] : undefined;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.cards.monthly}
        subtitle={t.cards.monthlySub(avg, range === '90')}
        action={
          <Select aria-label="Choose range" value={range} onChange={(e) => setRange(e.target.value as Range)} className="h-8 w-[128px] text-xs">
            <option value="month">{t.cards.thisMonth}</option>
            <option value="last">{t.cards.lastMonth}</option>
            <option value="90">{t.cards.last90}</option>
          </Select>
        }
      />
      <figure className="relative h-[240px] px-2 pb-3 pt-4 xl:h-auto xl:min-h-[240px] xl:flex-1" aria-label={`Daily completion from ${formatDate(from)} to ${formatDate(to)}, averaging ${avg}%. Latest ${last?.rate ?? 0}%.`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={series}
            margin={{ top: 26, right: 24, left: 0, bottom: 0 }}
            onClick={(e: { activePayload?: { payload?: { date?: string } }[] }) => {
              const d = e?.activePayload?.[0]?.payload?.date;
              if (d) onSelectDay(d);
            }}
          >
            <defs>
              <linearGradient id="mo-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity={0.28} />
                <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="label" ticks={ticks} {...axisProps} interval="preserveStartEnd" />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} width={40} />
            <Tooltip cursor={{ stroke: 'rgb(var(--primary))', strokeOpacity: 0.3 }} content={({ active, payload }) => {
              const p = payload?.[0]?.payload as (typeof series)[number] | undefined;
              if (!active || !p) return null;
              return <ChartTooltipBox title={formatDate(p.date, { weekday: 'short', month: 'short', day: 'numeric' })} rows={[{ label: range === '90' ? '7-day avg' : 'Completed', value: range === '90' ? `${p.rate}%` : `${p.done}/${p.due} · ${p.rate}%`, color: 'rgb(var(--primary))' }]} />;
            }} />
            <Area isAnimationActive={animate} type="monotone" dataKey="rate" stroke="rgb(var(--primary))" strokeWidth={2.5} fill="url(#mo-fill)" dot={series.length <= 31 ? { r: 2.5, fill: 'rgb(var(--surface))', stroke: 'rgb(var(--primary))', strokeWidth: 2 } : false} activeDot={{ r: 5, className: 'cursor-pointer' }} />
            {last && valid.length > 0 && (
              <ReferenceDot x={last.label} y={last.rate} r={5} fill="rgb(var(--primary))" stroke="rgb(var(--surface))" strokeWidth={2} label={<LatestBadge value={last.rate} below={series.length > 1 && series[series.length - 2].rate > last.rate && last.rate >= 20} />} />
            )}
          </AreaChart>
        </ResponsiveContainer>
        {valid.length === 0 && (
          <figcaption className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center">
            <span className="rounded-full border border-border bg-surface/90 px-4 py-2 text-sm text-fg-muted shadow-sm backdrop-blur-sm">
              {range === 'last' ? 'Nothing was tracked last month' : 'Your trend line grows with every check-in 🌱'}
            </span>
          </figcaption>
        )}
      </figure>
    </Card>
  );
}

/** A small pill by the latest point, with a surface fill so the line never runs through the number. */
function LatestBadge({ value, below, viewBox }: { value: number; below?: boolean; viewBox?: { x?: number; y?: number } }) {
  const x = viewBox?.x ?? 0;
  const y = viewBox?.y ?? 0;
  const text = `${value}%`;
  const w = text.length * 7 + 14;
  // Sit to the left of the dot so the pill never clips the plot's right edge, and on the
  // side of the dot away from the incoming line (below it after a dip, above otherwise).
  const left = x - w + 6;
  const top = below ? y + 10 : y - 30;
  return (
    <g aria-hidden>
      <rect x={left} y={top} width={w} height={20} rx={10} fill="rgb(var(--surface))" stroke="rgb(var(--primary))" strokeWidth={1.5} />
      <text x={left + w / 2} y={top + 14} textAnchor="middle" className="fill-primary text-xs font-bold">
        {text}
      </text>
    </g>
  );
}
