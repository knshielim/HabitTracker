import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function EmptyState({ illustration, title, body, action, className, compact }: { illustration?: ReactNode; title: string; body?: ReactNode; action?: ReactNode; className?: string; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'gap-2 py-6' : 'gap-3 py-12', className)}>
      {illustration && <div className={cn(compact ? 'w-28' : 'w-40')}>{illustration}</div>}
      <h3 className="font-display text-base font-semibold text-fg">{title}</h3>
      {body && <p className="max-w-sm text-sm text-fg-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
