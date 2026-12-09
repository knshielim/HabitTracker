import { ArrowRight } from 'lucide-react';
import { useInsightAction } from '@/features/insights/useInsightAction';
import type { Insight, InsightSeverity } from '@/lib/insights/types';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

export const SEVERITY_STYLES: Record<InsightSeverity, { chip: string; label: string; accent: string }> = {
  positive: { chip: 'bg-success-soft text-success-strong', label: 'Win', accent: 'bg-success' },
  warning: { chip: 'bg-warning-soft text-warning-strong', label: 'Heads up', accent: 'bg-warning' },
  tip: { chip: 'bg-primary-soft text-primary', label: 'Tip', accent: 'bg-primary' },
  info: { chip: 'bg-info-soft text-info-strong', label: 'Note', accent: 'bg-info' },
};

/** A single engine insight: tinted emoji chip, copy, optional metric pill and action. */
export function InsightCard({ insight, compact, className }: { insight: Insight; compact?: boolean; className?: string }) {
  const run = useInsightAction();
  const s = SEVERITY_STYLES[insight.severity];
  const titleId = `insight-${insight.id}-title`;
  return (
    <article
      aria-labelledby={titleId}
      className={cn('card relative flex h-full flex-col overflow-hidden', compact ? 'gap-2 p-4' : 'gap-3 p-5', className)}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn('inline-grid shrink-0 place-items-center rounded-lg', compact ? 'size-9 text-lg' : 'size-11 text-xl', s.chip)}
          aria-hidden
        >
          {insight.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="sr-only">{s.label}:</p>
          <h3 id={titleId} className={cn('font-semibold leading-snug text-fg', compact ? 'text-sm' : 'text-[0.95rem]')}>
            {insight.title}
          </h3>
          <p className={cn('mt-1 text-fg-muted', compact ? 'line-clamp-3 text-xs' : 'text-sm')}>{insight.message}</p>
        </div>
      </div>
      {(insight.metric || insight.action) && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          {insight.metric ? (
            <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs', s.chip)}>
              <span className="font-medium">{insight.metric.label}</span>
              <span className="font-semibold tabular-nums">{insight.metric.value}</span>
            </span>
          ) : (
            <span />
          )}
          {insight.action && (
            <Button size="sm" variant="ghost" className="-mr-2 text-primary hover:text-primary" onClick={() => insight.action && run(insight.action)}>
              {insight.action.label}
              <ArrowRight aria-hidden />
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
