import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/**
 * The vine: Sprig's signature element. A hand-drawn wavy stem that underlines page titles
 * and divides sections. With `progress` (0–1) it sprouts leaves left to right, so on the
 * dashboard it literally grows as the day's habits get done.
 */
const LEAVES = [
  { x: 22, y: 9, r: -35, up: true },
  { x: 48, y: 13, r: 30, up: false },
  { x: 76, y: 8, r: -30, up: true },
  { x: 104, y: 13, r: 35, up: false },
  { x: 132, y: 8, r: -32, up: true },
  { x: 160, y: 12, r: 28, up: false },
];

export function Vine({ progress = 1, className, animate = true }: { progress?: number; className?: string; animate?: boolean }) {
  const shown = Math.round(Math.max(0, Math.min(1, progress)) * LEAVES.length);
  return (
    <svg viewBox="0 0 190 22" className={cn('block h-[14px] w-[150px] text-leaf', className)} aria-hidden focusable="false">
      <path
        d="M2 13c10-6 18 3 28-1s16-7 26-3 18 6 28 1 18-6 28-2 18 6 28 1 18-5 28-2 12 3 18 1"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        pathLength={400}
        style={animate ? ({ strokeDasharray: 400, '--len': 400 } as CSSProperties) : undefined}
        className={animate ? 'animate-draw-in' : undefined}
      />
      {LEAVES.map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.r})`} className={cn('transition-opacity duration-slow', i < shown ? 'opacity-100' : 'opacity-0')}>
          <path d={l.up ? 'M0 0c2-5 7-7 12-6-1 5-6 8-12 6Z' : 'M0 0c2 5 7 7 12 6-1-5-6-8-12-6Z'} fill="currentColor" opacity={i % 2 ? 0.75 : 1} />
        </g>
      ))}
      {shown === LEAVES.length && <circle cx="184" cy="12" r="3.2" className="fill-sun" />}
    </svg>
  );
}
