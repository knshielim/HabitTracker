import { cn } from '@/lib/utils';

/**
 * Hand-drawn garden doodles used on stat "seed packets" and banners. Original artwork,
 * drawn with theme tokens so they shift naturally between the sunrise and night palettes.
 */
type P = { className?: string };
const base = 'pointer-events-none select-none';

export function SproutDoodle({ className }: P) {
  return (
    <svg viewBox="0 0 64 64" className={cn(base, className)} aria-hidden focusable="false">
      <path d="M32 58V30" stroke="rgb(var(--primary))" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d="M32 38c-12 1-19-6-20-17 12-1 19 6 20 17Z" fill="rgb(var(--leaf))" />
      <path d="M32 32c1-11 9-17 20-17 0 11-8 17-20 17Z" fill="rgb(var(--primary))" opacity=".85" />
      <path d="M14 58c6-4 30-4 36 0" stroke="rgb(var(--fg) / .25)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function SunDoodle({ className }: P) {
  return (
    <svg viewBox="0 0 64 64" className={cn(base, className)} aria-hidden focusable="false">
      <g stroke="rgb(var(--sun))" strokeWidth="3" strokeLinecap="round">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M32 6v7" transform={`rotate(${a} 32 32)`} />
        ))}
      </g>
      <circle cx="32" cy="32" r="13" fill="rgb(var(--sun))" />
      <path d="M26 33c2 3 10 3 12 0" stroke="rgb(var(--fg) / .55)" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="27" cy="29" r="1.4" fill="rgb(var(--fg) / .55)" />
      <circle cx="37" cy="29" r="1.4" fill="rgb(var(--fg) / .55)" />
    </svg>
  );
}

/** A flame that is also a flower bud — streaks as something you grow. */
export function FlameBloomDoodle({ className }: P) {
  return (
    <svg viewBox="0 0 64 64" className={cn(base, className)} aria-hidden focusable="false">
      <path d="M32 58V40" stroke="rgb(var(--primary))" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M32 50c-6-1-10-5-10-10 6 0 10 4 10 10Z" fill="rgb(var(--leaf))" />
      <path d="M32 42c-9 0-14-7-12-15 2-6 6-8 7-14 4 4 4 8 3 11 3-2 5-5 5-9 6 5 9 12 8 18-1 6-5 9-11 9Z" fill="rgb(var(--warning))" />
      <path d="M32 40c-4 0-6-3-5-7 1-3 3-4 3-7 3 3 6 6 6 9 0 3-2 5-4 5Z" fill="rgb(var(--sun))" />
    </svg>
  );
}

export function WateringCanDoodle({ className }: P) {
  return (
    <svg viewBox="0 0 64 64" className={cn(base, className)} aria-hidden focusable="false">
      <path d="M14 26h26v22a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4Z" fill="rgb(var(--info))" opacity=".9" />
      <path d="M40 32l14-10" stroke="rgb(var(--info))" strokeWidth="4" strokeLinecap="round" />
      <path d="M52 18l6 6" stroke="rgb(var(--info))" strokeWidth="4" strokeLinecap="round" />
      <path d="M18 26c0-8 18-8 18 0" stroke="rgb(var(--info))" strokeWidth="3" fill="none" />
      <g fill="rgb(var(--info))" opacity=".7">
        <circle cx="58" cy="32" r="1.8" />
        <circle cx="55" cy="38" r="1.8" />
        <circle cx="60" cy="42" r="1.8" />
      </g>
      <path d="M18 34h18" stroke="rgb(255 255 255 / .35)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SeedlingsDoodle({ className }: P) {
  return (
    <svg viewBox="0 0 64 64" className={cn(base, className)} aria-hidden focusable="false">
      {[14, 32, 50].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 56V${40 - i * 4}`} stroke="rgb(var(--primary))" strokeWidth="2.6" strokeLinecap="round" />
          <path d={`M${x} ${44 - i * 4}c-7 0-10-4-10-9 6 0 10 4 10 9Z`} fill="rgb(var(--leaf))" />
          <path d={`M${x} ${42 - i * 4}c0-6 4-10 10-10 0 6-4 10-10 10Z`} fill="rgb(var(--primary))" opacity=".8" />
        </g>
      ))}
      <path d="M4 57c16-3 40-3 56 0" stroke="rgb(var(--fg) / .25)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Rolling hills used along the bottom of banners and the sidebar. `fade` softens the lower edge. */
export function Hills({ className, fade }: P & { fade?: boolean }) {
  return (
    <svg
      viewBox="0 0 300 60"
      preserveAspectRatio="none"
      className={cn(base, className)}
      style={fade ? { maskImage: 'linear-gradient(to bottom, #000 55%, transparent)', WebkitMaskImage: 'linear-gradient(to bottom, #000 55%, transparent)' } : undefined}
      aria-hidden
      focusable="false"
    >
      <path d="M0 34C50 14 100 22 150 30s100 4 150-12V60H0Z" fill="rgb(var(--leaf) / .28)" />
      <path d="M0 46c60-16 120-10 170-4s90 2 130-6V60H0Z" fill="rgb(var(--primary) / .28)" />
    </svg>
  );
}
