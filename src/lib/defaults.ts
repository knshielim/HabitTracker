import type { Habit, Profile, ProfileData, Settings } from './types';
import { uid } from './utils';
import { todayKey } from './date';
import type { HabitTemplate } from '@/data/templates';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  accent: 'fern',
  weekStart: 1,
  dayRolloverHour: 0,
  backfillDays: 7,
  sounds: true,
  reminders: false,
  reviewDay: 0,
  soundscape: 'off',
  ai: { enabled: false, provider: 'gemini', apiKey: '', model: 'gemini-2.5-flash', shareNotes: false },
};

export const AVATARS = ['🦊', '🐼', '🦉', '🐨', '🐯', '🐸', '🐙', '🦄', '🐝', '🐢', '🦋', '🌻'];

export function createProfile(name = '', over: Partial<Profile> = {}): Profile {
  return {
    id: uid('p_'),
    name,
    avatar: 'initials',
    createdAt: Date.now(),
    freezeTokens: 0,
    freezeAwards: [],
    companionName: 'Pip',
    onboarded: false,
    settings: { ...DEFAULT_SETTINGS, ai: { ...DEFAULT_SETTINGS.ai } },
    ...over,
  };
}

export function emptyProfileData(profile: Profile = createProfile()): ProfileData {
  return { profile, habits: [], checkIns: {}, dayLogs: {}, journal: [], routines: [], challenges: [], achievements: {}, focusSessions: [] };
}

export function habitFromTemplate(t: HabitTemplate, order: number, startDate = todayKey()): Habit {
  const now = Date.now();
  return {
    id: uid('h_'),
    name: t.name,
    emoji: t.emoji,
    color: t.color,
    category: t.category,
    type: t.type,
    target: t.target,
    unit: t.unit,
    step: t.step,
    schedule: { ...t.schedule, days: t.schedule.days ? [...t.schedule.days] : undefined },
    timeOfDay: t.timeOfDay,
    reminders: [],
    why: t.why,
    tinyVersion: t.tinyVersion,
    startDate,
    order,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '🙂';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
