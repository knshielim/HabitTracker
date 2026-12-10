import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { initials } from '@/lib/defaults';
import { cn } from '@/lib/utils';

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div className={cn('skeleton', className)} style={style} aria-hidden />;
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-surface-2 px-1 font-sans text-[11px] font-semibold text-fg-muted', className)}>{children}</kbd>;
}

/** Pastel icon chip used across stat cards and habit rows. */
export function IconChip({ children, color, className, size = 'md' }: { children: ReactNode; color: string; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const s = { sm: 'size-8 text-base rounded-md', md: 'size-10 text-lg rounded-lg', lg: 'size-12 text-2xl rounded-xl' }[size];
  return (
    <span className={cn('inline-grid shrink-0 place-items-center [&_svg]:size-5', s, className)} style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }} aria-hidden>
      {children}
    </span>
  );
}

/** Animated number count-up; respects reduced motion. */
export function CountUp({ value, suffix = '', className, duration = 0.8 }: { value: number; suffix?: string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = `${Math.round(value).toLocaleString()}${suffix}`;
      prev.current = value;
      return;
    }
    // A tiny rAF tween (ease-out quint) instead of framer's animate(), so the
    // animation engine can stay lazily loaded.
    const from = prev.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (duration * 1000));
      const v = from + (value - from) * (1 - Math.pow(1 - t, 5));
      el.textContent = `${Math.round(v).toLocaleString()}${suffix}`;
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    prev.current = value;
    return () => cancelAnimationFrame(raf);
  }, [value, suffix, reduce, duration]);
  return (
    <span ref={ref} className={cn('tabular', className)}>
      {Math.round(value).toLocaleString()}
      {suffix}
    </span>
  );
}

const AVATAR_BG = ['#2d7547', '#b4532a', '#1f5f80', '#a3365f', '#5b4fa8', '#0f6e66'];
export function Avatar({ name, avatar, size = 36, className }: { name: string; avatar: string; size?: number; className?: string }) {
  const isEmoji = avatar && avatar !== 'initials';
  const bg = AVATAR_BG[(name.charCodeAt(0) || 0) % AVATAR_BG.length];
  return (
    <span
      className={cn('inline-grid shrink-0 select-none place-items-center rounded-full font-semibold text-white', className)}
      style={{ width: size, height: size, fontSize: size * (isEmoji ? 0.55 : 0.38), background: isEmoji ? 'rgb(var(--surface-3))' : `linear-gradient(135deg, ${bg}, color-mix(in srgb, ${bg} 70%, #000))` }}
      aria-hidden
    >
      {isEmoji ? avatar : initials(name)}
    </span>
  );
}

export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}
