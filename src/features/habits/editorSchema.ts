import { z } from 'zod';
import { category, habitColor, habitType, timeOfDay } from '@/lib/schemas';
import type { Habit, Schedule } from '@/lib/types';
import type { HabitInput } from '@/store/store';

export const editorSchema = z
  .object({
    name: z.string().trim().min(1, 'Give your habit a name').max(60, 'Keep it under 60 characters'),
    emoji: z.string().min(1, 'Pick an emoji').max(16),
    color: habitColor,
    category,
    type: habitType,
    target: z.coerce.number().positive('Target must be more than 0').max(100000).optional(),
    unit: z.string().trim().max(20).optional(),
    step: z.coerce.number().positive().max(10000).optional(),
    scheduleKind: z.enum(['daily', 'weekdays', 'timesPerWeek', 'everyNDays', 'timesPerMonth']),
    days: z.array(z.number().int().min(0).max(6)),
    n: z.coerce.number().int().min(1).max(31),
    timeOfDay,
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a start date'),
    endMode: z.enum(['none', 'date', 'challenge']),
    endDate: z.string().optional(),
    challengeDays: z.coerce.number().int().min(1).max(365),
    why: z.string().trim().max(280, 'Keep it under 280 characters').optional(),
    cue: z.string().trim().max(120, 'Keep it under 120 characters').optional(),
    tinyVersion: z.string().trim().max(120, 'Keep it under 120 characters').optional(),
    reminders: z.array(z.string().regex(/^\d{2}:\d{2}$/)),
  })
  .superRefine((v, ctx) => {
    if ((v.type === 'count' || v.type === 'duration') && !v.target) ctx.addIssue({ code: 'custom', path: ['target'], message: 'Set a daily target' });
    if (v.scheduleKind === 'weekdays' && v.days.length === 0) ctx.addIssue({ code: 'custom', path: ['days'], message: 'Choose at least one day' });
    if (v.scheduleKind === 'timesPerWeek' && v.n > 7) ctx.addIssue({ code: 'custom', path: ['n'], message: 'At most 7 times a week' });
    if (v.endMode === 'date' && (!v.endDate || v.endDate < v.startDate)) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must be after the start date' });
  });

export type EditorValues = z.infer<typeof editorSchema>;

export function toSchedule(v: Pick<EditorValues, 'scheduleKind' | 'days' | 'n'>): Schedule {
  switch (v.scheduleKind) {
    case 'daily':
      return { kind: 'daily' };
    case 'weekdays':
      return { kind: 'weekdays', days: [...v.days].sort() };
    default:
      return { kind: v.scheduleKind, n: v.n };
  }
}

export function addDaysKey(key: string, n: number) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n, 12);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function toHabitInput(v: EditorValues): HabitInput {
  const measurable = v.type === 'count' || v.type === 'duration';
  const endDate = v.endMode === 'date' ? v.endDate : v.endMode === 'challenge' ? addDaysKey(v.startDate, v.challengeDays - 1) : undefined;
  return {
    name: v.name.trim(),
    emoji: v.emoji,
    color: v.color,
    category: v.category,
    type: v.type,
    target: measurable ? v.target : undefined,
    unit: v.type === 'count' ? v.unit || 'times' : v.type === 'duration' ? 'min' : undefined,
    step: measurable ? v.step || (v.type === 'duration' ? 5 : 1) : undefined,
    schedule: toSchedule(v),
    timeOfDay: v.timeOfDay,
    reminders: [...new Set(v.reminders)].sort(),
    why: v.why?.trim() || undefined,
    cue: v.cue?.trim() || undefined,
    tinyVersion: v.tinyVersion?.trim() || undefined,
    startDate: v.startDate,
    endDate,
  };
}

export function fromHabit(h: Partial<Habit>, today: string): EditorValues {
  return {
    name: h.name ?? '',
    emoji: h.emoji ?? '✨',
    color: h.color ?? 'violet',
    category: h.category ?? 'custom',
    type: h.type ?? 'boolean',
    target: h.target ?? (h.type === 'duration' ? 20 : h.type === 'count' ? 8 : undefined),
    unit: h.unit ?? '',
    step: h.step,
    scheduleKind: h.schedule?.kind ?? 'daily',
    days: h.schedule?.days ?? [1, 2, 3, 4, 5],
    n: h.schedule?.n ?? 3,
    timeOfDay: h.timeOfDay ?? 'anytime',
    startDate: h.startDate ?? today,
    endMode: h.endDate ? 'date' : 'none',
    endDate: h.endDate,
    challengeDays: 30,
    why: h.why ?? '',
    cue: h.cue ?? '',
    tinyVersion: h.tinyVersion ?? '',
    reminders: h.reminders ?? [],
  };
}
