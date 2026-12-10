import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Hills, SunDoodle } from '@/components/Doodles';
import type { Insight } from '@/lib/insights/types';

/** The day's top insight, written on a sunny note pinned above a strip of hills. */
export function InsightBanner({ insight }: { insight?: Insight }) {
  const nav = useNavigate();
  if (!insight) return null;
  return (
    <section aria-label="Top insight" className="relative overflow-hidden rounded-leaf border border-sun/50 bg-sun-soft p-5 pb-8 shadow-card sm:pb-5">
      <Hills className="absolute inset-x-0 bottom-0 h-8 w-full opacity-70" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
        <SunDoodle className="size-14 shrink-0 animate-sway" />
        <p className="flex-1 text-sm leading-relaxed text-fg">
          <span className="font-display text-base font-semibold">{insight.title}{/[.!?]$/.test(insight.title) ? "" : "."}</span> <span className="text-fg-muted">{insight.message}</span>
        </p>
        <Button variant="primary" onClick={() => nav('/insights')} className="shrink-0 self-start sm:self-auto">
          View Insights
        </Button>
      </div>
    </section>
  );
}
