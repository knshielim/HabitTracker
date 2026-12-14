import { describe, expect, it } from 'vitest';
import { addDays } from '@/lib/date';
import { bestPartner } from '@/lib/insights/pairs';
import { RULES } from '@/lib/insights/engine';
import { askCoach } from '@/lib/insights/coach';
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

  it('gives the coach something real to say about the demo, whatever the date', () => {
    const questions = ['how am I doing?', "what's my best habit?", 'how did I do last week?', 'when do I usually skip exercise?', 'what time of day do I usually read?', 'any suggestions?', 'how is my mood?', "what's left today?", 'what did I do yesterday?', 'which day am I most productive?'];
    for (let i = 0; i < 14; i++) {
      const today = addDays('2026-12-01', i);
      const data = generateDemoData(today);
      for (const q of questions) {
        const r = askCoach(q, data, today, { lastBackup: null, now: 0 });
        expect(r.intent, `${q} on ${today}`).not.toBe('unknown');
        expect(r.text.length, `${q} on ${today}`).toBeGreaterThan(40);
        expect(r.text, `${q} on ${today}`).not.toMatch(/undefined|NaN|Infinity/);
      }
    }
  });
});
