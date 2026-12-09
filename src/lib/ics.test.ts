import { makeHabit } from '@/test/factories';
import { escapeText, foldLine, habitsToICS, rruleFor } from './ics';

const NOW = new Date(Date.UTC(2025, 0, 2, 3, 4, 5));

const events = (ics: string) => ics.split('BEGIN:VEVENT').slice(1);

describe('habitsToICS', () => {
  it('produces a valid calendar envelope with CRLF line endings', () => {
    const ics = habitsToICS([], { now: NOW });
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Sprig//Habits//EN\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/\n|\r/);
  });

  it('creates one event per reminder time with summary, description, duration and alarm', () => {
    const h = makeHabit({ id: 'h1', name: 'Read', emoji: '📚', why: 'Books, tea; calm', reminders: ['21:00', '07:05'], startDate: '2025-01-01' });
    const ics = habitsToICS([h], { now: NOW });
    const evs = events(ics);
    expect(evs).toHaveLength(2);
    expect(evs[0]).toContain('DTSTART:20250101T070500\r\n');
    expect(evs[1]).toContain('DTSTART:20250101T210000\r\n');
    expect(evs[0]).toContain('SUMMARY:📚 Read\r\n');
    expect(evs[0]).toContain('DESCRIPTION:Books\\, tea\\; calm\r\n');
    expect(evs[0]).toContain('DURATION:PT15M');
    expect(evs[0]).toContain('DTSTAMP:20250102T030405Z');
    expect(evs[0]).toContain('BEGIN:VALARM\r\nACTION:DISPLAY');
    expect(evs[0]).toContain('TRIGGER:PT0M');
    expect(evs[0]).toContain('UID:h1-070500@sprig.habits');
  });

  it('falls back to a default time by time of day', () => {
    const times = (timeOfDay: 'morning' | 'afternoon' | 'evening' | 'anytime') =>
      events(habitsToICS([makeHabit({ timeOfDay, startDate: '2025-03-04' })], { now: NOW }))[0].match(/DTSTART:(\S+)/)?.[1];
    expect(times('morning')).toBe('20250304T073000');
    expect(times('afternoon')).toBe('20250304T130000');
    expect(times('evening')).toBe('20250304T190000');
    expect(times('anytime')).toBe('20250304T090000');
  });

  it('skips paused and archived habits', () => {
    const ics = habitsToICS([makeHabit({ id: 'a', status: 'paused' }), makeHabit({ id: 'b', status: 'archived' }), makeHabit({ id: 'c' })], { now: NOW });
    expect(events(ics)).toHaveLength(1);
    expect(ics).toContain('UID:c-');
  });

  it('omits DESCRIPTION when there is no why', () => {
    const ev = events(habitsToICS([makeHabit({ why: undefined })], { now: NOW }))[0];
    expect(ev.split('END:VALARM')[1]).not.toContain('DESCRIPTION');
    expect(ev.split('BEGIN:VALARM')[0]).not.toContain('DESCRIPTION');
  });
});

describe('rruleFor', () => {
  it('maps each schedule kind', () => {
    expect(rruleFor({ schedule: { kind: 'daily' } })).toBe('FREQ=DAILY');
    expect(rruleFor({ schedule: { kind: 'weekdays', days: [5, 1, 3] } })).toBe('FREQ=WEEKLY;BYDAY=MO,WE,FR');
    expect(rruleFor({ schedule: { kind: 'weekdays', days: [0, 1, 2, 3, 4, 5, 6] } })).toBe('FREQ=DAILY');
    expect(rruleFor({ schedule: { kind: 'everyNDays', n: 3 } })).toBe('FREQ=DAILY;INTERVAL=3');
    expect(rruleFor({ schedule: { kind: 'timesPerWeek', n: 3 } })).toBe('FREQ=WEEKLY');
    expect(rruleFor({ schedule: { kind: 'timesPerMonth', n: 2 } })).toBe('FREQ=MONTHLY');
  });

  it('adds a floating UNTIL when the habit has an end date', () => {
    expect(rruleFor({ schedule: { kind: 'daily' }, endDate: '2025-02-28' })).toBe('FREQ=DAILY;UNTIL=20250228T235959');
  });
});

describe('text helpers', () => {
  it('escapes backslashes, separators and newlines', () => {
    expect(escapeText('a\\b,c;d\ne')).toBe('a\\\\b\\,c\\;d\\ne');
  });

  it('folds long lines at 75 octets without splitting characters', () => {
    const long = `SUMMARY:${'🌱'.repeat(40)}`;
    const folded = foldLine(long);
    const parts = folded.split('\r\n');
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join('')).toBe(long);
  });
});
