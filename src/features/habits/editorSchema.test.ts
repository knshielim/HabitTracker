import { editorSchema, fromHabit, toHabitInput, toSchedule } from './editorSchema';

const base = fromHabit({}, '2024-06-10');

describe('habit editor schema', () => {
  it('requires a name and a target for measurable habits', () => {
    expect(editorSchema.safeParse(base).success).toBe(false);
    expect(editorSchema.safeParse({ ...base, name: 'Read' }).success).toBe(true);
    const r = editorSchema.safeParse({ ...base, name: 'Water', type: 'count', target: undefined });
    expect(r.success).toBe(false);
  });
  it('validates weekday schedules and end dates', () => {
    expect(editorSchema.safeParse({ ...base, name: 'Gym', scheduleKind: 'weekdays', days: [] }).success).toBe(false);
    expect(editorSchema.safeParse({ ...base, name: 'Gym', endMode: 'date', endDate: '2024-06-01' }).success).toBe(false);
    expect(editorSchema.safeParse({ ...base, name: 'Gym', scheduleKind: 'timesPerWeek', n: 9 }).success).toBe(false);
  });
  it('builds schedules', () => {
    expect(toSchedule({ scheduleKind: 'daily', days: [], n: 1 })).toEqual({ kind: 'daily' });
    expect(toSchedule({ scheduleKind: 'weekdays', days: [5, 1], n: 1 })).toEqual({ kind: 'weekdays', days: [1, 5] });
    expect(toSchedule({ scheduleKind: 'timesPerWeek', days: [], n: 3 })).toEqual({ kind: 'timesPerWeek', n: 3 });
  });
  it('converts to a habit input with challenge end date', () => {
    const v = editorSchema.parse({ ...base, name: ' Run ', type: 'duration', target: 20, endMode: 'challenge', challengeDays: 30, reminders: ['08:00', '08:00'] });
    const h = toHabitInput(v);
    expect(h).toMatchObject({ name: 'Run', unit: 'min', step: 5, endDate: '2024-07-09', reminders: ['08:00'] });
    const b = toHabitInput(editorSchema.parse({ ...base, name: 'Floss' }));
    expect(b.target).toBeUndefined();
    expect(b.endDate).toBeUndefined();
  });
});
