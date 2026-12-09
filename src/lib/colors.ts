import type { HabitColor } from './types';

/** Habit colour palette. `fg` is the saturated tone (icons, bars); `text` passes AA on white. */
export const HABIT_COLORS: Record<HabitColor, { label: string; fg: string; text: string; darkFg: string }> = {
  violet: { label: 'Violet', fg: '#7c6cf2', text: '#5b4bea', darkFg: '#a59bff' },
  green: { label: 'Green', fg: '#22c55e', text: '#15803d', darkFg: '#4ade80' },
  orange: { label: 'Orange', fg: '#f97316', text: '#c2410c', darkFg: '#fb923c' },
  blue: { label: 'Blue', fg: '#3b82f6', text: '#1d4ed8', darkFg: '#60a5fa' },
  pink: { label: 'Pink', fg: '#ec4899', text: '#be185d', darkFg: '#f472b6' },
  teal: { label: 'Teal', fg: '#14b8a6', text: '#0f766e', darkFg: '#2dd4bf' },
  amber: { label: 'Amber', fg: '#f59e0b', text: '#b45309', darkFg: '#fbbf24' },
  red: { label: 'Red', fg: '#ef4444', text: '#b91c1c', darkFg: '#f87171' },
  sky: { label: 'Sky', fg: '#0ea5e9', text: '#0369a1', darkFg: '#38bdf8' },
  lime: { label: 'Lime', fg: '#84cc16', text: '#4d7c0f', darkFg: '#a3e635' },
};

export const HABIT_COLOR_KEYS = Object.keys(HABIT_COLORS) as HabitColor[];

/** CSS custom properties for a habit colour; consumed via `var(--hc)` etc. */
export function habitColorVars(color: HabitColor): React.CSSProperties {
  const c = HABIT_COLORS[color] ?? HABIT_COLORS.violet;
  return { ['--hc' as string]: c.fg, ['--hc-text' as string]: c.text, ['--hc-dark' as string]: c.darkFg };
}
