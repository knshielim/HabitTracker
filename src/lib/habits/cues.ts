import type { TimeOfDay } from '@/lib/types';

/**
 * Implementation-intention starters ("After I…, I will…"), tuned to when the
 * habit happens. Anchoring a new habit to an existing routine is one of the most
 * reliable ways to make it stick.
 */
const CUES: Record<TimeOfDay, string[]> = {
  morning: ['After I wake up', 'After I pour my morning coffee', 'After I brush my teeth'],
  afternoon: ['After lunch', 'When I get back from class', 'Before my afternoon break'],
  evening: ['After dinner', 'Before I open my laptop tonight', 'When I get into bed'],
  anytime: [
    'After I sit down at my desk',
    'Whenever I fill my water bottle',
    'Before I check my phone',
  ],
};

export function cueSuggestions(time: TimeOfDay): string[] {
  return CUES[time] ?? CUES.anytime;
}

/** Turns a cue + habit name into a readable plan: "After lunch, I'll read." */
export function formatPlan(cue: string, habitName: string): string {
  const c = cue.trim().replace(/[.,;:!]+$/, '');
  const name = habitName.trim();
  const action = name.charAt(0).toLowerCase() + name.slice(1);
  return `${c.charAt(0).toUpperCase()}${c.slice(1)}, I’ll ${action}.`;
}
