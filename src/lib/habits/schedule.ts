import { addDays, diffDays, startOfMonthKey, startOfWeekKey, weekday } from '../date';
import type { CheckIn, CheckInMap, DateKey, Habit } from '../types';

export const ciKey = (habitId: string, date: DateKey) => `${habitId}|${date}`;

export function getCheckIn(map: CheckInMap, habitId: string, date: DateKey): CheckIn | undefined {
  return map[ciKey(habitId, date)];
}

/** Periodic habits have a quota per week/month rather than fixed days. */
export function isPeriodic(h: Pick<Habit, 'schedule'>): boolean {
  return h.schedule.kind === 'timesPerWeek' || h.schedule.kind === 'timesPerMonth';
}

export function inLifetime(h: Pick<Habit, 'startDate' | 'endDate'>, date: DateKey): boolean {
  if (date < h.startDate) return false;
  if (h.endDate && date > h.endDate) return false;
  return true;
}

/**
 * Is the habit scheduled on this calendar day? For periodic habits every day is
 * eligible (the user picks which days), so this returns true.
 */
export function isScheduled(h: Pick<Habit, 'schedule' | 'startDate' | 'endDate'>, date: DateKey): boolean {
  if (!inLifetime(h, date)) return false;
  const s = h.schedule;
  switch (s.kind) {
    case 'daily':
      return true;
    case 'weekdays':
      return (s.days ?? []).includes(weekday(date));
    case 'everyNDays': {
      const n = Math.max(1, s.n ?? 1);
      return diffDays(h.startDate, date) % n === 0;
    }
    case 'timesPerWeek':
    case 'timesPerMonth':
      return true;
  }
}

/** Whether a check-in counts as a success for this habit. */
export function isSuccess(_h: Pick<Habit, 'type'>, ci: CheckIn | undefined): boolean {
  if (!ci) return false;
  return ci.completed && !ci.skipped;
}

/** Bounds of the period (week / month) that contains a date, for periodic habits. */
export function periodBounds(h: Pick<Habit, 'schedule'>, date: DateKey, weekStart: 0 | 1 = 1): [DateKey, DateKey] {
  if (h.schedule.kind === 'timesPerMonth') {
    const start = startOfMonthKey(date);
    const d = new Date(+date.slice(0, 4), +date.slice(5, 7), 0, 12);
    const end = `${start.slice(0, 8)}${String(d.getDate()).padStart(2, '0')}`;
    return [start, end];
  }
  const start = startOfWeekKey(date, weekStart);
  return [start, addDays(start, 6)];
}

/** Completions within the period containing `date`, optionally only days strictly before `date`. */
export function periodCount(
  h: Habit,
  map: CheckInMap,
  date: DateKey,
  weekStart: 0 | 1 = 1,
  beforeOnly = false,
): number {
  const [start, end] = periodBounds(h, date, weekStart);
  let n = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (beforeOnly && d >= date) break;
    if (isSuccess(h, getCheckIn(map, h.id, d))) n++;
  }
  return n;
}

/**
 * Is the habit "due" on a day — i.e. does it count toward that day's completion %?
 * Fixed schedules: when scheduled. Periodic: while the quota isn't met yet (or if done that day).
 */
export function isDue(h: Habit, map: CheckInMap, date: DateKey, weekStart: 0 | 1 = 1): boolean {
  if (h.status !== 'active') return false;
  if (!isScheduled(h, date)) return false;
  if (!isPeriodic(h)) return true;
  if (isSuccess(h, getCheckIn(map, h.id, date))) return true;
  return periodCount(h, map, date, weekStart, true) < (h.schedule.n ?? 1);
}

export function scheduleLabel(h: Pick<Habit, 'schedule'>, dayNames: string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']): string {
  const s = h.schedule;
  switch (s.kind) {
    case 'daily':
      return 'Every day';
    case 'weekdays': {
      const days = [...(s.days ?? [])].sort();
      if (days.length === 7) return 'Every day';
      if (days.join() === '1,2,3,4,5') return 'Weekdays';
      if (days.join() === '0,6') return 'Weekends';
      return days.map((d) => dayNames[d]).join(', ');
    }
    case 'everyNDays':
      return s.n === 2 ? 'Every other day' : `Every ${s.n ?? 1} days`;
    case 'timesPerWeek':
      return `${s.n ?? 1}× per week`;
    case 'timesPerMonth':
      return `${s.n ?? 1}× per month`;
  }
}

/** Progress text for a check-in, e.g. "6/8 glasses" or "Completed". */
export function progressLabel(h: Habit, ci: CheckIn | undefined): string {
  if (ci?.skipped) return 'Rest day';
  if (ci?.frozen) return 'Protected by a freeze';
  if (ci?.tiny && ci.completed) return 'Tiny version done 🌱';
  if (h.type === 'count' || h.type === 'duration') {
    const unit = h.type === 'duration' ? 'min' : (h.unit ?? '');
    return `${ci?.value ?? 0}/${h.target ?? 1} ${unit}`.trim();
  }
  if (h.type === 'quit') {
    if (ci && !ci.completed && ci.value > 0) return 'Slipped — fresh start tomorrow';
    return ci?.completed ? 'Stayed on track' : 'Not logged yet';
  }
  return ci?.completed ? 'Completed' : 'Not completed';
}
