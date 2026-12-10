import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Vine } from './Vine';

export function PageHeader({ title, subtitle, actions, className, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; className?: string; eyebrow?: ReactNode }) {
  return (
    <div className={cn('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-fg-muted">{eyebrow}</div>}
        <h1 className="font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-fg sm:text-[2.25rem]">{title}</h1>
        <Vine className="mt-1.5" />
        {subtitle && <p className="mt-2 text-sm text-fg-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
