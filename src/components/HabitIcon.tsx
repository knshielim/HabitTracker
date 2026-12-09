import { HABIT_COLORS } from '@/lib/colors';
import type { HabitColor } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Emoji in a pastel chip tinted by the habit colour. */
export function HabitIcon({ emoji, color, size = 'md', className }: { emoji: string; color: HabitColor; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const c = HABIT_COLORS[color] ?? HABIT_COLORS.violet;
  const s = { xs: 'size-6 text-xs rounded-md', sm: 'size-8 text-base rounded-md', md: 'size-10 text-lg rounded-lg', lg: 'size-12 text-2xl rounded-xl', xl: 'size-16 text-3xl rounded-2xl' }[size];
  return (
    <span className={cn('inline-grid shrink-0 select-none place-items-center', s, className)} style={{ background: `color-mix(in srgb, ${c.fg} 16%, transparent)` }} aria-hidden>
      {emoji}
    </span>
  );
}

export function habitFg(color: HabitColor) {
  return (HABIT_COLORS[color] ?? HABIT_COLORS.violet).fg;
}
