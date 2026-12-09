import { CheckCircle2, Flame, Star, Target } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { CountUp, IconChip } from '@/components/ui/misc';
import { t } from '@/lib/i18n/en';
import { cn } from '@/lib/utils';

function Stat({ icon, color, label, value, suffix, sub, subTone, children }: { icon: ReactNode; color: string; label: string; value: number; suffix?: string; sub: ReactNode; subTone?: 'success' | 'muted'; children?: ReactNode }) {
  return (
    <Card interactive className="flex items-start gap-3 p-4 sm:gap-4 sm:p-5">
      <IconChip color={color} size="lg" className="hidden sm:inline-grid">{icon}</IconChip>
      <IconChip color={color} size="sm" className="sm:hidden">{icon}</IconChip>
      <div className="min-w-0">
        <p className="text-xs font-medium leading-tight text-fg-muted sm:truncate sm:text-sm">{label}</p>
        <p className="mt-0.5 font-display text-2xl font-bold tracking-tight sm:text-[1.75rem]">
          <CountUp value={value} />
          {children}
          {suffix && <span className="ml-1 text-sm font-semibold text-fg-muted">{suffix}</span>}
        </p>
        <p className={cn('mt-0.5 truncate text-xs', subTone === 'success' ? 'font-medium text-success-strong' : 'text-fg-muted')}>{sub}</p>
      </div>
    </Card>
  );
}

export function StatCards({ done, due, streak, best, rate, total, active }: { done: number; due: number; streak: number; best: number; rate: number; total: number; active: number }) {
  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Stat icon={<CheckCircle2 />} color="#16a34a" label={t.stats.completed} value={done} sub={due === 0 ? t.stats.nothingDue : done === due ? t.stats.allDone : t.stats.keepItUp} subTone="success">
        <span className="text-lg font-semibold text-fg-muted">/{due}</span>
      </Stat>
      <Stat icon={<Flame />} color="#ea580c" label={t.stats.streak} value={streak} suffix={streak === 1 ? 'day' : 'days'} sub={t.stats.best(best)} />
      <Stat icon={<Target />} color="#7c3aed" label={t.stats.successRate} value={rate} suffix="%" sub={t.stats.thisMonth} />
      <Stat icon={<Star />} color="#2563eb" label={t.stats.total} value={total} sub={t.stats.active(active)} />
    </section>
  );
}
