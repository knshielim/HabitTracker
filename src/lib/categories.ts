import type { Category, HabitColor, TimeOfDay } from './types';

export const CATEGORIES: Record<Category, { label: string; emoji: string; color: HabitColor }> = {
  health: { label: 'Health', emoji: '💧', color: 'sky' },
  fitness: { label: 'Fitness', emoji: '💪', color: 'orange' },
  learning: { label: 'Learning', emoji: '📚', color: 'violet' },
  mindfulness: { label: 'Mindfulness', emoji: '🧘', color: 'teal' },
  productivity: { label: 'Productivity', emoji: '🎯', color: 'blue' },
  social: { label: 'Social', emoji: '💬', color: 'pink' },
  finance: { label: 'Finance', emoji: '💰', color: 'green' },
  custom: { label: 'Custom', emoji: '✨', color: 'amber' },
};
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

export const TIMES_OF_DAY: Record<TimeOfDay, { label: string; emoji: string }> = {
  morning: { label: 'Morning', emoji: '🌅' },
  afternoon: { label: 'Afternoon', emoji: '☀️' },
  evening: { label: 'Evening', emoji: '🌙' },
  anytime: { label: 'Anytime', emoji: '🕐' },
};
export const TIME_KEYS = Object.keys(TIMES_OF_DAY) as TimeOfDay[];
