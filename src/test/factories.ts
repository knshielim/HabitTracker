import { ciKey } from '@/lib/habits/schedule';
import type { CheckIn, CheckInMap, DateKey, Habit } from '@/lib/types';

export function makeHabit(over: Partial<Habit> = {}): Habit {
  return {
    id: over.id ?? 'h1',
    name: 'Read',
    emoji: '📚',
    color: 'violet',
    category: 'learning',
    type: 'boolean',
    schedule: { kind: 'daily' },
    timeOfDay: 'anytime',
    reminders: [],
    startDate: '2024-01-01',
    order: 0,
    status: 'active',
    createdAt: 0,
    updatedAt: 0,
    ...over,
  };
}

export function ci(habitId: string, date: DateKey, over: Partial<CheckIn> = {}): CheckIn {
  return { id: `${habitId}-${date}`, habitId, date, value: 1, completed: true, createdAt: 0, ...over };
}

export function mapOf(...cis: CheckIn[]): CheckInMap {
  const m: CheckInMap = {};
  for (const c of cis) m[ciKey(c.habitId, c.date)] = c;
  return m;
}

/** Build check-ins for a list of dates. */
export function doneOn(habitId: string, dates: DateKey[], over: Partial<CheckIn> = {}) {
  return dates.map((d) => ci(habitId, d, over));
}
