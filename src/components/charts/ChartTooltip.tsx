import type { ReactNode } from 'react';

/**
 * Consistent custom tooltip for Recharts, styled as a garden "seed note": a sun-dashed
 * card with one squared-off corner (like a label tied to a stem) and a sprout by the title.
 */
export function ChartTooltipBox({ title, rows }: { title: ReactNode; rows: { label: ReactNode; value: ReactNode; color?: string }[] }) {
  return (
    <div className="min-w-[150px] rounded-2xl rounded-bl-sm border border-dashed border-sun-strong/60 bg-surface px-3 py-2 text-xs shadow-pop">
      <div className="mb-1 flex items-center gap-1.5 font-display font-semibold text-fg">
        <svg aria-hidden viewBox="0 0 12 12" className="size-3 shrink-0 text-primary">
          <path d="M6 11V6M6 6C6 3.5 4 2 1.5 2 1.5 4.5 3.5 6 6 6Zm0 0c0-2.5 2-4 4.5-4C10.5 4.5 8.5 6 6 6Z" fill="currentColor" fillOpacity=".35" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {title}
      </div>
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
