import { describe, expect, it } from 'vitest';
import { addDays, rangeKeys } from '@/lib/date';
import { doneOn, makeHabit, mapOf } from '@/test/factories';
import { bestPartner, pairRoutineDraft, pairStrength, sharedRoutine } from './pairs';

const TODAY = '2024-06-30';
const days = rangeKeys(addDays(TODAY, -60), addDays(TODAY, -1));
const read = makeHabit({ id: 'read', name: 'Read' });
const journal = makeHabit({ id: 'journal', name: 'Journal' });
const run = makeHabit({ id: 'run', name: 'Run' });
// Read and Journal happen on the same (even) days; Run on a different rhythm.
const even = days.filter((_, i) => i % 2 === 0);
const thirds = days.filter((_, i) => i % 3 === 0);
const m = mapOf(...doneOn('read', even), ...doneOn('journal', even), ...doneOn('run', thirds));

describe('pairStrength', () => {
  it('finds habits done on the same days', () => {
    const p = pairStrength(read, journal, m, TODAY)!;
    expect(p.r).toBeCloseTo(1);
    expect(p.together).toBe(100);
    expect(p.days).toBe(60);
  });

  it('needs enough shared days', () => {
    expect(pairStrength(read, makeHabit({ id: 'x', startDate: addDays(TODAY, -10) }), m, TODAY)).toBeNull();
  });

  it('skips periodic schedules', () => {
    expect(pairStrength(read, makeHabit({ id: 'x', schedule: { kind: 'timesPerWeek', n: 3 } }), m, TODAY)).toBeNull();
  });
});

describe('bestPartner', () => {
  it('picks the most linked active habit', () => {
    expect(bestPartner(read, [read, run, journal], m, TODAY)?.b.id).toBe('journal');
  });

  it('ignores paused habits and weak links', () => {
    expect(bestPartner(read, [read, run, { ...journal, status: 'paused' }], m, TODAY)).toBeNull();
  });
});

describe('pair routines', () => {
  it('finds a routine that already holds both habits', () => {
    const r = { id: 'r1', name: 'Evening', emoji: '🌙', habitIds: ['run', 'read', 'journal'], timeOfDay: 'evening' as const };
    expect(sharedRoutine(read, journal, [r])?.id).toBe('r1');
    expect(sharedRoutine(read, journal, [{ ...r, habitIds: ['read'] }])).toBeNull();
  });

  it('drafts a routine named after both habits', () => {
    const d = pairRoutineDraft({ ...read, timeOfDay: 'morning' }, { ...journal, name: 'Write three pages longhand' });
    expect(d.habitIds).toEqual(['read', 'journal']);
    expect(d.timeOfDay).toBe('morning');
    expect(d.name).toBe('Read + Write three pages…');
  });
});
