import { useWindowVirtualizer, defaultRangeExtractor, type Range } from '@tanstack/react-virtual';
import { BookOpenCheck, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { HabitIcon } from '@/components/HabitIcon';
import { JournalIllustration, SearchIllustration } from '@/components/Illustrations';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { Segmented } from '@/components/ui/segmented';
import { MOODS } from '@/features/habits/MoodPicker';
import { useToday } from '@/hooks/useToday';
import { friendlyDay } from '@/lib/date';
import { undoToast } from '@/lib/toast';
import type { JournalEntry } from '@/lib/types';
import { cn, plural } from '@/lib/utils';
import { useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { EntryDialog } from './EntryDialog';
import {
  buildTimeline,
  filterTimeline,
  groupByMonth,
  KIND_LABEL,
  type TimelineFilter,
  type TimelineItem,
  type TimelineKind,
  type TimelineRow,
} from './timeline';
import { t } from '@/lib/i18n/en';

export const VIRTUALIZE_AFTER = 200;

const KIND_STYLE: Record<TimelineKind, string> = {
  daily: 'bg-primary-soft text-primary',
  'weekly-review': 'bg-info-soft text-info-strong',
  checkin: 'bg-success-soft text-success-strong',
  day: 'bg-warning-soft text-warning-strong',
};

export default function JournalPage() {
  const data = useData();
  const today = useToday();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const all = useMemo(() => buildTimeline(data), [data]);
  const items = useMemo(() => filterTimeline(all, filter, query), [all, filter, query]);
  const rows = useMemo(() => groupByMonth(items), [items]);

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const onEdit = useCallback((e: JournalEntry) => {
    setEditing(e);
    setDialogOpen(true);
  }, []);
  const onDelete = useCallback((e: JournalEntry) => {
    const removed = useStore.getState().deleteJournal(e.id);
    if (removed)
      undoToast('Entry deleted', () => useStore.getState().restoreJournal(removed), '🗑️');
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow={t.pages.journal.eyebrow}
        title={t.pages.journal.title}
        subtitle={t.pages.journal.subtitle}
        actions={
          <>
            <Button variant="secondary" onClick={() => useUI.getState().set({ review: true })}>
              <BookOpenCheck aria-hidden /> Start weekly review
            </Button>
            <Button onClick={openNew}>
              <Plus aria-hidden /> New entry
            </Button>
          </>
        }
      />

      {all.length === 0 ? (
        <Card>
          <EmptyState
            illustration={<JournalIllustration />}
            title="Your journal is a blank page"
            body="Jot down a thought, add notes to check-ins, or try a weekly review. Future you will love reading this."
            action={
              <Button onClick={openNew}>
                <Plus aria-hidden /> Write your first entry
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative md:w-80">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
                aria-hidden
              />
              <Input
                type="search"
                aria-label="Search journal"
                placeholder="Search notes and habits…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0 md:pb-0">
              <Segmented<TimelineFilter>
                label="Filter entries by type"
                size="sm"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'daily', label: 'Daily' },
                  { value: 'weekly-review', label: 'Weekly reviews' },
                  { value: 'checkin', label: 'Check-in notes' },
                ]}
              />
            </div>
          </div>
          <p className="sr-only" aria-live="polite">
            {plural(items.length, 'entry', 'entries')} shown
          </p>
          {items.length === 0 ? (
            <Card>
              <EmptyState
                compact
                illustration={<SearchIllustration />}
                title="No matching entries"
                body="Try another word or switch the filter back to All."
              />
            </Card>
          ) : items.length > VIRTUALIZE_AFTER ? (
            <VirtualTimeline rows={rows} today={today} onEdit={onEdit} onDelete={onDelete} />
          ) : (
            <PlainTimeline rows={rows} today={today} onEdit={onEdit} onDelete={onDelete} />
          )}
        </>
      )}

      <EntryDialog open={dialogOpen} onOpenChange={setDialogOpen} entry={editing} today={today} />
    </div>
  );
}

interface ListProps {
  rows: TimelineRow[];
  today: string;
  onEdit: (e: JournalEntry) => void;
  onDelete: (e: JournalEntry) => void;
}

const stickyHeader = 'sticky top-14 z-10 -mx-1 bg-bg/90 px-1 py-2 backdrop-blur lg:top-0';

function MonthHeader({ label, count }: { label: string; count: number }) {
  return (
    <h2 className="flex items-baseline gap-2 font-display text-base font-semibold text-fg">
      {label}{' '}
      <span className="text-xs font-normal text-fg-muted">{plural(count, 'entry', 'entries')}</span>
    </h2>
  );
}

function PlainTimeline({ rows, today, onEdit, onDelete }: ListProps) {
  const sections: { header: Extract<TimelineRow, { type: 'month' }>; items: TimelineItem[] }[] = [];
  for (const r of rows) {
    if (r.type === 'month') sections.push({ header: r, items: [] });
    else sections[sections.length - 1]?.items.push(r.item);
  }
  return (
    <div className="space-y-6">
      {sections.map((s) => (
        <section key={s.header.key} aria-label={s.header.label}>
          <div className={stickyHeader}>
            <MonthHeader label={s.header.label} count={s.header.count} />
          </div>
          <ul className="mt-2 space-y-3">
            {s.items.map((it) => (
              <li key={it.key}>
                <TimelineCard item={it} today={today} onEdit={onEdit} onDelete={onDelete} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function VirtualTimeline({ rows, today, onEdit, onDelete }: ListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [margin, setMargin] = useState(0);
  useLayoutEffect(() => {
    const el = listRef.current;
    if (el) setMargin(el.getBoundingClientRect().top + window.scrollY);
  }, []);

  const headerIdx = useMemo(() => rows.flatMap((r, i) => (r.type === 'month' ? [i] : [])), [rows]);
  const activeSticky = useRef(0);
  const rangeExtractor = useCallback(
    (range: Range) => {
      activeSticky.current = [...headerIdx].reverse().find((i) => range.startIndex >= i) ?? 0;
      const next = new Set([activeSticky.current, ...defaultRangeExtractor(range)]);
      return [...next].sort((a, b) => a - b);
    },
    [headerIdx],
  );

  const v = useWindowVirtualizer({
    count: rows.length,
    estimateSize: (i) => (rows[i].type === 'month' ? 44 : 132),
    overscan: 8,
    scrollMargin: margin,
    rangeExtractor,
    getItemKey: (i) => rows[i].key,
  });

  return (
    <div
      ref={listRef}
      role="list"
      aria-label="Journal timeline"
      style={{ height: v.getTotalSize(), position: 'relative' }}
    >
      {v.getVirtualItems().map((vi) => {
        const row = rows[vi.index];
        const sticky = row.type === 'month' && vi.index === activeSticky.current;
        return (
          <div
            key={vi.key}
            data-index={vi.index}
            ref={v.measureElement}
            role={row.type === 'item' ? 'listitem' : undefined}
            className={cn(
              row.type === 'month' ? stickyHeader : 'pb-3',
              sticky ? '' : 'absolute left-0 top-0 w-full',
            )}
            style={
              sticky
                ? { zIndex: 11 }
                : { transform: `translateY(${vi.start - v.options.scrollMargin}px)` }
            }
          >
            {row.type === 'month' ? (
              <MonthHeader label={row.label} count={row.count} />
            ) : (
              <TimelineCard item={row.item} today={today} onEdit={onEdit} onDelete={onDelete} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function TimelineCard({
  item,
  today,
  onEdit,
  onDelete,
}: {
  item: TimelineItem;
  today: string;
  onEdit: (e: JournalEntry) => void;
  onDelete: (e: JournalEntry) => void;
}) {
  const mood = item.mood ? MOODS.find((m) => m.value === item.mood) : undefined;
  const e = item.entry;
  return (
    <article className="card p-4 sm:p-5">
      <header className="flex items-start gap-3">
        {item.habit ? (
          <HabitIcon emoji={item.habit.emoji} color={item.habit.color} size="sm" />
        ) : (
          <span
            className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-2 text-base"
            aria-hidden
          >
            {item.kind === 'weekly-review' ? '🪞' : item.kind === 'day' ? '🗒️' : '📓'}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <time dateTime={item.date} className="text-sm font-semibold text-fg">
              {friendlyDay(item.date, today)}
            </time>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-2xs font-semibold',
                KIND_STYLE[item.kind],
              )}
            >
              {KIND_LABEL[item.kind]}
            </span>
            {mood && (
              <span
                className="inline-flex items-center gap-1 text-xs text-fg-muted"
                title={`Mood: ${mood.label}`}
              >
                <span aria-hidden>{mood.emoji}</span>
                <span className="sr-only">Mood: </span>
                {mood.label}
              </span>
            )}
          </div>
          {item.habit && <p className="truncate text-xs text-fg-muted">{item.habit.name}</p>}
        </div>
        {e && (
          <Menu>
            <MenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${KIND_LABEL[item.kind].toLowerCase()} on ${item.date}`}
              >
                <MoreHorizontal aria-hidden />
              </Button>
            </MenuTrigger>
            <MenuContent>
              <MenuItem icon={<Pencil />} onSelect={() => onEdit(e)}>
                Edit
              </MenuItem>
              <MenuItem icon={<Trash2 />} danger onSelect={() => onDelete(e)}>
                Delete
              </MenuItem>
            </MenuContent>
          </Menu>
        )}
      </header>
      {e?.type === 'weekly-review' ? (
        <>
          {e.content && <p className="mt-3 whitespace-pre-line text-sm text-fg">{e.content}</p>}
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            {(
              [
                ['🏆 Wins', e.wins],
                ['🧱 What got in the way', e.obstacles],
                ['🧭 Plan', e.plan],
              ] as const
            ).map(([label, text]) =>
              text ? (
                <div key={label} className="rounded-md bg-surface-2 p-3">
                  <dt className="text-xs font-semibold text-fg-muted">{label}</dt>
                  <dd className="mt-1 whitespace-pre-line text-fg">{text}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </>
      ) : (
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-fg">{item.text}</p>
      )}
    </article>
  );
}
