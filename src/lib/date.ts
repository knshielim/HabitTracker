import type { DateKey } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Format a Date as a local YYYY-MM-DD key. */
export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse a YYYY-MM-DD key into a local Date at noon (noon avoids DST edge cases). */
export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: DateKey, b: DateKey): number {
  const ua = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
  const ub = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
  return Math.round((ub - ua) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(key: DateKey): number {
  return fromKey(key).getDay();
}

/**
 * The user's "today", honouring the day-rollover hour. With rollover 3,
 * 01:30 on Tuesday still counts as Monday.
 */
export function todayKey(rolloverHour = 0, now: Date = new Date()): DateKey {
  const d = new Date(now.getTime() - rolloverHour * 3_600_000);
  return toKey(d);
}

/** Inclusive range of keys from a to b. */
export function rangeKeys(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  const n = diffDays(from, to);
  for (let i = 0; i <= n; i++) out.push(addDays(from, i));
  return out;
}

export function startOfWeekKey(key: DateKey, weekStart: 0 | 1 = 1): DateKey {
  const dow = weekday(key);
  const back = (dow - weekStart + 7) % 7;
  return addDays(key, -back);
}

export function startOfMonthKey(key: DateKey): DateKey {
  return key.slice(0, 8) + '01';
}

export function endOfMonthKey(key: DateKey): DateKey {
  const d = fromKey(key);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12);
  return toKey(last);
}

export function daysInMonth(key: DateKey): number {
  return Number(endOfMonthKey(key).slice(8, 10));
}

export function minKey(a: DateKey, b: DateKey) {
  return a < b ? a : b;
}
export function maxKey(a: DateKey, b: DateKey) {
  return a > b ? a : b;
}

export function weekdayNames(weekStart: 0 | 1, style: 'short' | 'narrow' | 'long' = 'short', locale?: string) {
  const fmt = new Intl.DateTimeFormat(locale, { weekday: style });
  // 2023-01-01 was a Sunday
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2023, 0, 1 + ((i + weekStart) % 7), 12)));
}

export function formatDate(key: DateKey, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }, locale?: string) {
  return new Intl.DateTimeFormat(locale, opts).format(fromKey(key));
}

export function friendlyDay(key: DateKey, today: DateKey): string {
  const d = diffDays(key, today);
  if (d === 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d === -1) return 'Tomorrow';
  return formatDate(key, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 22) return 'Good evening';
  return 'Good night';
}
