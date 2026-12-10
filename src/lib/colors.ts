import type { HabitColor } from './types';

/** Habit colour palette. `fg` is the saturated tone (icons, bars); `text` passes AA on white. */
export const HABIT_COLORS: Record<HabitColor, { label: string; fg: string; text: string; darkFg: string }> = {
  // Ids stay the same (they're stored in user data); hues and labels follow the garden palette.
  // `fg` keeps >= 3:1 against the cream card for bars and icons; `text`/`darkFg` pass AA.
  violet: { label: 'Lavender', fg: '#8571d4', text: '#5f4bb0', darkFg: '#b4a6f0' },
  green: { label: 'Fern', fg: '#3a9558', text: '#2a6e40', darkFg: '#7fcf95' },
  orange: { label: 'Terracotta', fg: '#d26a3a', text: '#a3471c', darkFg: '#f0a079' },
  blue: { label: 'Pond', fg: '#4a86b8', text: '#2d5f8a', darkFg: '#8dbde3' },
  pink: { label: 'Petal', fg: '#cc6489', text: '#a63d63', darkFg: '#f0a3bf' },
  teal: { label: 'Eucalyptus', fg: '#3a9488', text: '#246e66', darkFg: '#7fd0c4' },
  amber: { label: 'Marigold', fg: '#c08515', text: '#8a5a0c', darkFg: '#f2c46b' },
  red: { label: 'Poppy', fg: '#c9524a', text: '#9e2f28', darkFg: '#f29a92' },
  sky: { label: 'Forget-me-not', fg: '#3f93bd', text: '#1f6a8f', darkFg: '#93d0ec' },
  lime: { label: 'Moss', fg: '#6f8f25', text: '#55691c', darkFg: '#bcd977' },
};

export const HABIT_COLOR_KEYS = Object.keys(HABIT_COLORS) as HabitColor[];

/** CSS custom properties for a habit colour; consumed via `var(--hc)` etc. */
export function habitColorVars(color: HabitColor): React.CSSProperties {
  const c = HABIT_COLORS[color] ?? HABIT_COLORS.violet;
  return { ['--hc' as string]: c.fg, ['--hc-text' as string]: c.text, ['--hc-dark' as string]: c.darkFg };
}
