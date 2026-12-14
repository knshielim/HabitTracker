import { describe, expect, it } from 'vitest';
import { addDays } from '@/lib/date';
import { bestPartner } from '@/lib/insights/pairs';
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
});
