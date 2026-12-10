import { z } from 'zod';

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');
const mood = z.number().int().min(1).max(5);
export const habitColor = z.enum(['violet', 'green', 'orange', 'blue', 'pink', 'teal', 'amber', 'red', 'sky', 'lime']);
export const category = z.enum(['health', 'fitness', 'learning', 'mindfulness', 'productivity', 'social', 'finance', 'custom']);
export const timeOfDay = z.enum(['morning', 'afternoon', 'evening', 'anytime']);
export const habitType = z.enum(['boolean', 'count', 'duration', 'quit']);

export const scheduleSchema = z.object({
  kind: z.enum(['daily', 'weekdays', 'timesPerWeek', 'everyNDays', 'timesPerMonth']),
  days: z.array(z.number().int().min(0).max(6)).optional(),
  n: z.number().int().min(1).max(31).optional(),
});

export const habitSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  emoji: z.string().max(16),
  color: habitColor,
  category,
  type: habitType,
  target: z.number().positive().optional(),
  unit: z.string().max(20).optional(),
  step: z.number().positive().optional(),
  schedule: scheduleSchema,
  timeOfDay,
  reminders: z.array(z.string().regex(/^\d{2}:\d{2}$/)),
  why: z.string().max(280).optional(),
  cue: z.string().max(120).optional(),
  tinyVersion: z.string().max(120).optional(),
  startDate: dateKey,
  endDate: dateKey.optional(),
  order: z.number(),
  status: z.enum(['active', 'paused', 'archived']),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export const checkInSchema = z.object({
  id: z.string(),
  habitId: z.string(),
  date: dateKey,
  value: z.number().min(0),
  completed: z.boolean(),
  skipped: z.boolean().optional(),
  frozen: z.boolean().optional(),
  tiny: z.boolean().optional(),
  note: z.string().max(2000).optional(),
  mood: mood.optional(),
  createdAt: z.number(),
  updatedAt: z.number().optional(),
});

export const settingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']),
  accent: z.enum(['fern', 'iris', 'leaf', 'ocean', 'sunset', 'rose', 'teal']),
  weekStart: z.union([z.literal(0), z.literal(1)]),
  dayRolloverHour: z.number().int().min(0).max(6),
  backfillDays: z.number().int().min(0).max(365),
  sounds: z.boolean(),
  reminders: z.boolean(),
  reviewDay: z.number().int().min(0).max(6),
  soundscape: z.enum(['off', 'brown', 'pink', 'white']),
  appBadge: z.boolean().optional(),
  ai: z.object({ enabled: z.boolean(), provider: z.literal('gemini'), apiKey: z.string(), model: z.string(), shareNotes: z.boolean() }),
});

export const profileSchema = z.object({
  id: z.string(),
  name: z.string().max(60),
  email: z.string().optional(),
  avatar: z.string(),
  createdAt: z.number(),
  freezeTokens: z.number().int().min(0).max(3),
  freezeAwards: z.array(z.string()),
  lastFreezeCheck: dateKey.optional(),
  companionName: z.string().max(30),
  onboarded: z.boolean(),
  settings: settingsSchema,
});

export const profileDataSchema = z.object({
  profile: profileSchema,
  habits: z.array(habitSchema),
  checkIns: z.record(checkInSchema),
  dayLogs: z.record(z.object({ date: dateKey, mood: mood.optional(), note: z.string().optional() })),
  journal: z.array(
    z.object({
      id: z.string(),
      date: dateKey,
      type: z.enum(['daily', 'weekly-review']),
      content: z.string(),
      wins: z.string().optional(),
      obstacles: z.string().optional(),
      plan: z.string().optional(),
      mood: mood.optional(),
      createdAt: z.number(),
    }),
  ),
  routines: z.array(z.object({ id: z.string(), name: z.string(), emoji: z.string(), habitIds: z.array(z.string()), timeOfDay })),
  challenges: z.array(
    z.object({
      id: z.string(),
      habitId: z.string(),
      length: z.union([z.literal(7), z.literal(21), z.literal(30), z.literal(66)]),
      startDate: dateKey,
      status: z.enum(['active', 'completed', 'abandoned']),
      completedAt: z.number().optional(),
    }),
  ),
  achievements: z.record(z.object({ id: z.string(), unlockedAt: z.number() })),
  focusSessions: z.array(z.object({ id: z.string(), habitId: z.string(), date: dateKey, minutes: z.number().min(0), endedAt: z.number() })),
});

export const rootStateSchema = z.object({
  activeProfileId: z.string(),
  profiles: z.record(profileDataSchema),
});

export const exportFileSchema = z.object({
  app: z.literal('sprig'),
  schemaVersion: z.number().int(),
  exportedAt: z.string(),
  state: z.unknown(),
});
