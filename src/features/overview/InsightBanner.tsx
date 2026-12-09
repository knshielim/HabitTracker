import { Lightbulb } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { Insight } from '@/lib/insights/types';

export function InsightBanner({ insight }: { insight?: Insight }) {
  const nav = useNavigate();
  if (!insight) return null;
  return (
    <section aria-label="Top insight" className="relative overflow-hidden rounded-lg border border-primary/20 bg-gradient-to-r from-primary-soft via-surface to-surface p-5 shadow-card">
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-fg shadow-lift">
          <Lightbulb className="size-6" aria-hidden />
        </span>
        <p className="flex-1 text-sm leading-relaxed text-fg">
          <span className="font-semibold">Insight: {insight.title}</span> <span className="text-fg-muted">{insight.message}</span>
        </p>
        <Button variant="primary" onClick={() => nav('/insights')} className="shrink-0">
          View Insights
        </Button>
      </div>
      <svg viewBox="0 0 200 200" className="pointer-events-none absolute -right-10 -top-16 size-48 text-primary opacity-[0.07]" aria-hidden>
        <circle cx="100" cy="100" r="100" fill="currentColor" />
      </svg>
    </section>
  );
}
