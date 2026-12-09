import type { DateKey, Habit, JournalEntry, Mood, ProfileData } from '@/lib/types';

export type TimelineKind = 'daily' | 'weekly-review' | 'checkin' | 'day';
export type TimelineFilter = 'all' | 'daily' | 'weekly-review' | 'checkin';

export interface TimelineItem {
  key: string;
  date: DateKey;
  kind: TimelineKind;
  mood?: Mood;
  /** Main body text (for weekly reviews, a combined summary used for search). */
  text: string;
  habit?: Pick<Habit, 'id' | 'name' | 'emoji' | 'color'>;
  entry?: JournalEntry;
  sort: number;
}

export const KIND_LABEL: Record<TimelineKind, string> = {
  daily: 'Journal',
  'weekly-review': 'Weekly review',
  checkin: 'Check-in note',
  day: 'Day note',
};

export function buildTimeline(
  data: Pick<ProfileData, 'journal' | 'checkIns' | 'dayLogs' | 'habits'>,
): TimelineItem[] {
  const habits = new Map(data.habits.map((h) => [h.id, h]));
  const items: TimelineItem[] = [];
  for (const e of data.journal) {
    const text =
      e.type === 'weekly-review'
        ? [e.content, e.wins, e.obstacles, e.plan].filter(Boolean).join('\n')
        : e.content;
    items.push({
      key: e.id,
      date: e.date,
      kind: e.type,
      mood: e.mood,
      text,
      entry: e,
      sort: e.createdAt,
    });
  }
  for (const ci of Object.values(data.checkIns)) {
    if (!ci.note?.trim()) continue;
    const h = habits.get(ci.habitId);
    items.push({
      key: `ci-${ci.id || `${ci.habitId}|${ci.date}`}`,
      date: ci.date,
      kind: 'checkin',
      mood: ci.mood,
      text: ci.note,
      habit: h ? { id: h.id, name: h.name, emoji: h.emoji, color: h.color } : undefined,
      sort: ci.updatedAt ?? ci.createdAt,
    });
  }
  for (const log of Object.values(data.dayLogs)) {
    if (!log.note?.trim()) continue;
    items.push({
      key: `day-${log.date}`,
      date: log.date,
      kind: 'day',
      mood: log.mood,
      text: log.note,
      sort: 0,
    });
  }
  return items.sort((a, b) => (a.date === b.date ? b.sort - a.sort : a.date < b.date ? 1 : -1));
}

export function filterTimeline(
  items: TimelineItem[],
  filter: TimelineFilter,
  query: string,
): TimelineItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((it) => {
    if (filter === 'daily' && it.kind !== 'daily' && it.kind !== 'day') return false;
    if (filter === 'weekly-review' && it.kind !== 'weekly-review') return false;
    if (filter === 'checkin' && it.kind !== 'checkin') return false;
    if (!q) return true;
    return it.text.toLowerCase().includes(q) || (it.habit?.name.toLowerCase().includes(q) ?? false);
  });
}

export type TimelineRow =
  | { type: 'month'; key: string; label: string; count: number }
  | { type: 'item'; key: string; item: TimelineItem };

/** Flatten into month header + item rows (items must be sorted newest first). */
export function groupByMonth(items: TimelineItem[], locale?: string): TimelineRow[] {
  const rows: TimelineRow[] = [];
  const fmt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  let current = '';
  let header: Extract<TimelineRow, { type: 'month' }> | null = null;
  for (const it of items) {
    const m = it.date.slice(0, 7);
    if (m !== current) {
      current = m;
      const [y, mo] = m.split('-').map(Number);
      header = {
        type: 'month',
        key: `m-${m}`,
        label: fmt.format(new Date(y, mo - 1, 1, 12)),
        count: 0,
      };
      rows.push(header);
    }
    if (header) header.count++;
    rows.push({ type: 'item', key: it.key, item: it });
  }
  return rows;
}
