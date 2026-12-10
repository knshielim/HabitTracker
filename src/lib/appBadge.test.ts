import { addDays, todayKey } from '@/lib/date';
import type { CheckInMap, Habit } from '@/lib/types';
import { badgeSupported, habitsLeft, syncAppBadge } from './appBadge';

const today = todayKey();
const habit = (id: string, extra: Partial<Habit> = {}): Habit =>
  ({
    id,
    name: id,
    emoji: '✨',
    color: 'violet',
    category: 'custom',
    type: 'boolean',
    schedule: { kind: 'daily' },
    timeOfDay: 'anytime',
    reminders: [],
    startDate: addDays(today, -10),
    order: 0,
    status: 'active',
    createdAt: 0,
    updatedAt: 0,
    ...extra,
  }) as Habit;

const done = (habitId: string, extra = {}) => ({
  id: `c_${habitId}`,
  habitId,
  date: today,
  value: 1,
  completed: true,
  createdAt: 1,
  ...extra,
});

describe('habitsLeft', () => {
  it('counts active habits due today that are not done yet', () => {
    const habits = [habit('a'), habit('b'), habit('c'), habit('paused', { status: 'paused' })];
    const map: CheckInMap = { [`a|${today}`]: done('a') } as unknown as CheckInMap;
    expect(habitsLeft(habits, map, today, 1)).toBe(2);
  });

  it('does not count rest days', () => {
    const map = {
      [`a|${today}`]: done('a', { completed: false, skipped: true }),
    } as unknown as CheckInMap;
    expect(habitsLeft([habit('a')], map, today, 1)).toBe(0);
  });

  it('is zero with no habits', () => {
    expect(habitsLeft([], {}, today, 1)).toBe(0);
  });
});

describe('syncAppBadge', () => {
  const fakeNav = () =>
    ({
      setAppBadge: vi.fn(async () => {}),
      clearAppBadge: vi.fn(async () => {}),
    }) as unknown as Navigator & {
      setAppBadge: ReturnType<typeof vi.fn>;
      clearAppBadge: ReturnType<typeof vi.fn>;
    };

  it('sets the count when enabled and something is left', async () => {
    const nav = fakeNav();
    expect(await syncAppBadge(3, true, nav)).toBe('set');
    expect(nav.setAppBadge).toHaveBeenCalledWith(3);
  });

  it('clears when the day is done or the setting is off', async () => {
    const nav = fakeNav();
    expect(await syncAppBadge(0, true, nav)).toBe('cleared');
    expect(await syncAppBadge(4, false, nav)).toBe('cleared');
    expect(nav.clearAppBadge).toHaveBeenCalledTimes(2);
    expect(nav.setAppBadge).not.toHaveBeenCalled();
  });

  it('is a no-op where the API is missing or refuses', async () => {
    expect(await syncAppBadge(2, true, {} as Navigator)).toBe('unsupported');
    expect(badgeSupported({} as Navigator)).toBe(false);
    const nav = {
      setAppBadge: vi.fn(async () => Promise.reject(new Error('nope'))),
    } as unknown as Navigator;
    expect(badgeSupported(nav)).toBe(true);
    expect(await syncAppBadge(2, true, nav)).toBe('unsupported');
  });
});
