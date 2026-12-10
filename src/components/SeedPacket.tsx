import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const TONES = {
  leaf: 'bg-primary-soft',
  flame: 'bg-warning-soft',
  sun: 'bg-sun-soft',
  pond: 'bg-info-soft',
} as const;
export type PacketTone = keyof typeof TONES;

/**
 * A "seed packet": Sprig's stat tile. Tinted leaf-shaped card, big display-face number,
 * and a hand-drawn doodle peeking in from the corner. Replaces generic icon-in-a-circle tiles.
 */
export function SeedPacket({ doodle, tone, label, value, sub, subTone, tilt, className }: { doodle: ReactNode; tone: PacketTone; label: string; value: ReactNode; sub?: ReactNode; subTone?: 'success' | 'muted'; tilt?: string; className?: string }) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-leaf border border-border/70 p-4 shadow-card transition-all duration-base ease-spring hover:-translate-y-1 hover:shadow-lift sm:p-5',
        TONES[tone],
        className,
      )}
    >
      <div className={cn('absolute -right-2 -top-1 size-14 transition-transform duration-slow ease-spring group-hover:-rotate-6 group-hover:scale-110 sm:size-[72px]', tilt)}>{doodle}</div>
      <p className="relative pr-12 text-[11px] font-bold uppercase leading-tight tracking-[0.08em] text-fg-muted sm:text-xs">{label}</p>
      <div className="num relative mt-2 text-[1.75rem] font-semibold leading-none tracking-tight text-fg sm:text-[2.4rem]">{value}</div>
      {sub && <p className={cn('relative mt-2 truncate text-xs', subTone === 'success' ? 'font-semibold text-success-strong' : 'text-fg-muted')}>{sub}</p>}
    </div>
  );
}
