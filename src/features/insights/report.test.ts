import { act } from '@testing-library/react';
import { addDays } from '@/lib/date';
import { ciKey } from '@/lib/habits/schedule';
import { selectActive, useStore } from '@/store/store';
import { buildWeeklyReport, escapeHtml, averageMood } from './report';
import { makeHabit, ci } from '@/test/factories';
import type { ProfileData } from '@/lib/types';

const TODAY = '2024-06-10';

function baseData(): ProfileData {
  act(() => useStore.getState().resetEverything());
  const d = structuredClone(selectActive(useStore.getState()));
  d.profile.name = 'Sam <script>';
  return d;
}

describe('buildWeeklyReport', () => {
  it('summarises the last 7 days with per-habit rows, mood and escaped content', () => {
    const data = baseData();
    data.habits = [makeHabit({ id: 'a', name: 'Read & <write>', startDate: '2024-05-01' }), makeHabit({ id: 'b', name: 'Run', emoji: '🏃', color: 'orange', startDate: '2024-05-01' })];
    for (let i = 0; i < 7; i++) {
      const d = addDays(TODAY, -i);
      data.checkIns[ciKey('a', d)] = ci('a', d);
      if (i < 3) data.checkIns[ciKey('b', d)] = ci('b', d);
    }
    data.dayLogs[TODAY] = { date: TODAY, mood: 4 };
    data.dayLogs[addDays(TODAY, -1)] = { date: addDays(TODAY, -1), mood: 5 };

    const r = buildWeeklyReport(data, TODAY, { insights: [], generatedAt: new Date(2024, 5, 10, 9) });
    expect(r.from).toBe('2024-06-04');
    expect(r.to).toBe(TODAY);
    expect(r.done).toBe(10);
    expect(r.due).toBe(14);
    expect(r.rate).toBe(71);
    expect(r.moodAverage).toBe(4.5);
    expect(r.rows.map((x) => [x.name, x.done, x.due, x.streak])).toEqual([
      ['Read & <write>', 7, 7, 7],
      ['Run', 3, 7, 3],
    ]);
    expect(r.filename).toBe('sprig-weekly-report-2024-06-10.html');
    expect(r.html).toMatch(/^<!doctype html>/);
    expect(r.html).toContain('<style>');
    expect(r.html).toContain('Read &amp; &lt;write&gt;');
    expect(r.html).toContain('Sam &lt;script&gt;');
    expect(r.html).not.toContain('<script');
    expect(r.html).toContain('71%');
    expect(r.html).toContain('4.5 / 5');
    expect(r.html).not.toMatch(/<link|src="http/);
  });

  it('includes at most three insights and handles an empty profile', () => {
    const data = baseData();
    const insights = [1, 2, 3, 4].map((n) => ({ id: `i${n}`, rule: 'x', severity: 'tip' as const, title: `Insight ${n}`, message: 'm', emoji: '💡', score: 10 - n }));
    const r = buildWeeklyReport(data, TODAY, { insights });
    expect(r.insights).toHaveLength(3);
    expect(r.html).toContain('Insight 3');
    expect(r.html).not.toContain('Insight 4');
    expect(r.rate).toBe(0);
    expect(r.moodAverage).toBeNull();
    expect(r.html).toContain('No habits yet');
  });
});

describe('helpers', () => {
  it('escapes HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  });
  it('falls back to check-in moods when no day log exists', () => {
    const data = baseData();
    data.habits = [makeHabit({ id: 'a' })];
    data.checkIns[ciKey('a', TODAY)] = ci('a', TODAY, { mood: 2 });
    expect(averageMood(data, TODAY, TODAY)).toBe(2);
  });
});
