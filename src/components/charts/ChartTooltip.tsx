import type { ReactNode } from 'react';

/** Consistent custom tooltip for Recharts. */
export function ChartTooltipBox({ title, rows }: { title: ReactNode; rows: { label: ReactNode; value: ReactNode; color?: string }[] }) {
  return (
    <div className="min-w-[140px] rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-pop">
      <div className="mb-1 font-semibold text-fg">{title}</div>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center justify-between gap-4 text-fg-muted">
          <span className="flex items-center gap-1.5">
            {r.color && <span className="size-2 rounded-full" style={{ background: r.color }} />}
            {r.label}
          </span>
          <span className="font-semibold tabular-nums text-fg">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export const axisProps = {
  tick: { fill: 'rgb(var(--fg-muted))', fontSize: 12 },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = { stroke: 'rgb(var(--border))', strokeDasharray: '4 4', vertical: false } as const;
