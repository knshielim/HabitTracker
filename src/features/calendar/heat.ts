import { fromKey } from '@/lib/date';
import type { DateKey } from '@/lib/types';

/** Intensity level 0–5 for a completion rate. 0 = nothing done (or nothing due). */
export function heatLevel(rate: number, due: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (due <= 0 || rate <= 0) return 0;
  if (rate >= 100) return 5;
  if (rate >= 75) return 4;
  if (rate >= 50) return 3;
  if (rate >= 25) return 2;
  return 1;
}

/** Background colours for each level, built from theme tokens so they follow accent + dark mode. */
export const HEAT_COLORS: readonly string[] = [
  'rgb(var(--surface-3))',
  'color-mix(in srgb, rgb(var(--primary)) 22%, rgb(var(--surface-3)))',
  'color-mix(in srgb, rgb(var(--primary)) 42%, rgb(var(--surface-3)))',
  'color-mix(in srgb, rgb(var(--primary)) 62%, rgb(var(--surface-3)))',
  'color-mix(in srgb, rgb(var(--primary)) 82%, rgb(var(--surface-3)))',
  'rgb(var(--primary))',
];

export const heatColor = (rate: number, due: number) => HEAT_COLORS[heatLevel(rate, due)];

const wdFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const monFmt = new Intl.DateTimeFormat('en-GB', { month: 'short' });
const longFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** "Mon 3 Jun" */
export function shortDayLabel(key: DateKey): string {
  const d = fromKey(key);
  return `${wdFmt.format(d)} ${d.getDate()} ${monFmt.format(d)}`;
}

/** "Monday 3 June 2024" */
export function longDayLabel(key: DateKey): string {
  return longFmt.format(fromKey(key));
}

export function monthShort(key: DateKey): string {
  return monFmt.format(fromKey(key));
}

/** Human summary for a day ratio, e.g. "4 of 6 habits (67%)". */
export function ratioText(done: number, due: number, rate: number): string {
  if (due <= 0) return done > 0 ? `${done} habit${done === 1 ? '' : 's'} done` : 'nothing scheduled';
  return `${done} of ${due} habit${due === 1 ? '' : 's'} (${rate}%)`;
}

/** 'YYYY-MM' for a key. */
export const monthOf = (key: DateKey) => key.slice(0, 7);

/** Shift a 'YYYY-MM-01' month key by n months. */
export function shiftMonth(monthKey: DateKey, n: number): DateKey {
  const y = +monthKey.slice(0, 4);
  const m = +monthKey.slice(5, 7) - 1 + n;
  const d = new Date(y, m, 1, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}
