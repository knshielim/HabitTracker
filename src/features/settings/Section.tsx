import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** A settings section card. `id` is the deep-link anchor (e.g. `#/settings#ai`). */
export function Section({ id, title, subtitle, icon: Icon, children, className }: { id: string; title: string; subtitle?: ReactNode; icon: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24 lg:scroll-mt-8">
      <Card className={cn('overflow-hidden', className)}>
        <header className="flex items-start gap-3 border-b border-border px-5 py-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary" aria-hidden>
            <Icon className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <h2 id={`${id}-heading`} tabIndex={-1} className="font-display text-base font-semibold text-fg">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-fg-muted">{subtitle}</p>}
          </div>
        </header>
        <div className="space-y-5 p-5">{children}</div>
      </Card>
    </section>
  );
}

export function Divider() {
  return <hr className="border-border" />;
}
