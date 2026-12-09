import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Hexagonal achievement badge. Locked badges render greyscale with a lock. */
export function HexBadge({ emoji, color, locked, size = 64, className, progress }: { emoji: string; color: string; locked?: boolean; size?: number; className?: string; progress?: number }) {
  const id = `hx-${color.replace('#', '')}-${size}`;
  return (
    <span className={cn('relative inline-grid shrink-0 place-items-center', className)} style={{ width: size, height: size * 1.1 }} aria-hidden>
      <svg viewBox="0 0 100 110" width={size} height={size * 1.1} className="absolute inset-0">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={locked ? 'rgb(var(--surface-3))' : `color-mix(in srgb, ${color} 75%, white)`} />
            <stop offset="1" stopColor={locked ? 'rgb(var(--surface-3))' : color} />
          </linearGradient>
        </defs>
        <path d="M50 3 93 28v54L50 107 7 82V28Z" fill={`url(#${id})`} stroke={locked ? 'rgb(var(--border))' : `color-mix(in srgb, ${color} 80%, black)`} strokeOpacity={locked ? 1 : 0.25} strokeWidth="3" strokeLinejoin="round" />
        {!locked && <path d="M50 12 85 32v8L50 20 15 40v-8Z" fill="white" opacity=".22" />}
        {locked && progress !== undefined && progress > 0 && (
          <path d="M50 3 93 28v54L50 107 7 82V28Z" fill="none" stroke="rgb(var(--primary))" strokeWidth="4" strokeLinejoin="round" pathLength={100} strokeDasharray={`${progress * 100} 100`} />
        )}
      </svg>
      <span className={cn('relative', locked && 'opacity-40 grayscale')} style={{ fontSize: size * 0.4 }}>{emoji}</span>
      {locked && (
        <span className="absolute bottom-0 right-0 grid size-5 place-items-center rounded-full border border-border bg-surface text-fg-muted">
          <Lock className="size-3" />
        </span>
      )}
    </span>
  );
}
