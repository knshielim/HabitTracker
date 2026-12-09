/**
 * Export habit reminders as an iCalendar (RFC 5545) file so they show up in any
 * calendar app. Events use *floating* local times (no TZID) — 07:30 means 07:30
 * wherever the user happens to be, which is what a habit reminder should do.
 */
import type { Habit, TimeOfDay } from './types';

const CRLF = '\r\n';
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

const DEFAULT_TIME: Record<TimeOfDay, string> = {
  morning: '07:30',
  afternoon: '13:00',
  evening: '19:00',
  anytime: '09:00',
};

const pad = (n: number) => String(n).padStart(2, '0');

/** Escape a TEXT value (RFC 5545 §3.3.11). */
export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Fold a content line so no physical line exceeds 75 octets (RFC 5545 §3.1). */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    // Continuation lines start with a space, which counts toward the 75.
    const limit = out.length ? 74 : 75;
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join(CRLF + ' ');
}

function utcStamp(d: Date): string {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

const dateOnly = (key: string) => key.replace(/-/g, '');

/** Normalise "7:5", "07:30", "19:00:00" → "HHMM00"; invalid input → null. */
function timeValue(t: string): string | null {
  const m = /^(\d{1,2}):(\d{1,2})/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${pad(h)}${pad(min)}00`;
}

/** RRULE for a habit's schedule (without the "RRULE:" prefix). */
export function rruleFor(h: Pick<Habit, 'schedule' | 'endDate'>): string {
  const s = h.schedule;
  const n = Math.max(1, Math.round(s.n ?? 1));
  let rule: string;
  switch (s.kind) {
    case 'daily':
      rule = 'FREQ=DAILY';
      break;
    case 'weekdays': {
      const days = [...new Set(s.days ?? [])].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b);
      rule = days.length && days.length < 7 ? `FREQ=WEEKLY;BYDAY=${days.map((d) => BYDAY[d]).join(',')}` : 'FREQ=DAILY';
      break;
    }
    case 'everyNDays':
      rule = n > 1 ? `FREQ=DAILY;INTERVAL=${n}` : 'FREQ=DAILY';
      break;
    case 'timesPerWeek':
      rule = 'FREQ=WEEKLY';
      break;
    case 'timesPerMonth':
      rule = 'FREQ=MONTHLY';
      break;
    default:
      rule = 'FREQ=DAILY';
  }
  // Floating DTSTART → UNTIL is floating too; end of the habit's last day.
  if (h.endDate) rule += `;UNTIL=${dateOnly(h.endDate)}T235959`;
  return rule;
}

/** Reminder times for a habit: its own reminders, or a sensible default by time of day. */
export function reminderTimes(h: Pick<Habit, 'reminders' | 'timeOfDay'>): string[] {
  const own = [...new Set((h.reminders ?? []).map(timeValue).filter((x): x is string => !!x))].sort();
  return own.length ? own : [timeValue(DEFAULT_TIME[h.timeOfDay] ?? '09:00')!];
}

export function habitsToICS(habits: Habit[], opts: { now?: Date } = {}): string {
  const stamp = utcStamp(opts.now ?? new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sprig//Habits//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Sprig habits',
  ];
  for (const h of habits) {
    if (h.status !== 'active') continue;
    const summary = escapeText(`${h.emoji ? `${h.emoji} ` : ''}${h.name}`.trim());
    for (const t of reminderTimes(h)) {
      lines.push(
        'BEGIN:VEVENT',
        `UID:${h.id}-${t}@sprig.habits`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${dateOnly(h.startDate)}T${t}`,
        'DURATION:PT15M',
        `RRULE:${rruleFor(h)}`,
        `SUMMARY:${summary}`,
      );
      if (h.why?.trim()) lines.push(`DESCRIPTION:${escapeText(h.why.trim())}`);
      lines.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${summary}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    }
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join(CRLF) + CRLF;
}
