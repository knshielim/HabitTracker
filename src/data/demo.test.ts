import { describe, expect, it } from 'vitest';
import { addDays } from '@/lib/date';
import { bestPartner } from '@/lib/insights/pairs';
import { RULES } from '@/lib/insights/engine';
import { buildContext } from '@/lib/gamification/context';
import { generateDemoData } from './demo';

describe('demo data', () => {
  // The demo is generated relative to today, so anything the tour relies on must hold every weekday.
  it('links Meditate with Journal whatever the date', () => {
    for (let i = 0; i < 14; i++) {
      const today = addDays('2026-12-01', i);
      const d = generateDemoData(today);
      const meditate = d.habits.find((h) => h.id === 'demo-meditate')!;
      expect(bestPartner(meditate, d.habits, d.checkIns, today)?.b.id, today).toBe('demo-journal');
    }
  });

  it('shows off the insight rules the tour relies on, whatever the date', () => {
    const tour = ['tinySaves', 'timing', 'weekdays', 'streakAtRisk', 'habitPairs', 'moodCorrelation', 'milestone', 'suggestions', 'bestHabit', 'tuning', 'freezeInfo'] as const;
    for (let i = 0; i < 14; i++) {
      const today = addDays('2026-12-01', i);
      const data = generateDemoData(today);
      const input = { data, today, ctx: buildContext(data, today), active: data.habits.filter((h) => h.status === 'active'), ws: data.profile.settings.weekStart, days: [] };
      for (const id of tour) expect(RULES[id](input).length, `${id} on ${today}`).toBeGreaterThan(0);
    }
  });
});
