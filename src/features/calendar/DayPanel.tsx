import { Info, Save } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { ProgressRing } from '@/components/ui/progress';
import { HabitCheckRow } from '@/features/habits/HabitCheckRow';
import { MoodPicker } from '@/features/habits/MoodPicker';
import { diffDays, friendlyDay } from '@/lib/date';
import { t } from '@/lib/i18n/en';
import { isScheduled } from '@/lib/habits/schedule';
import { dayRatio } from '@/lib/habits/stats';
import { toast } from '@/lib/toast';
import type { DateKey, Mood } from '@/lib/types';
import { selectActive, useData, useStore } from '@/store/store';
import { longDayLabel, ratioText } from './heat';

interface Props {
  date: DateKey | null;
  today: DateKey;
  onOpenChange: (open: boolean) => void;
}

/** Slide-over with everything about one day: habits, mood and a note. */
export function DayPanel({ date, today, onOpenChange }: Props) {
  return (
    <Dialog open={!!date} onOpenChange={onOpenChange}>
      {date && (
        <SheetContent
          side="right"
          title={friendlyDay(date, today)}
          description={longDayLabel(date)}
        >
          <DayPanelBody key={date} date={date} today={today} />
        </SheetContent>
      )}
    </Dialog>
  );
}

function DayPanelBody({ date, today }: { date: DateKey; today: DateKey }) {
  const c = t.dayPanel;
  const { habits, checkIns, dayLogs, profile } = useData();
  const { weekStart, backfillDays } = profile.settings;
  const log = dayLogs[date];
  const noteId = useId();
  const [note, setNote] = useState(log?.note ?? '');
  const savedNote = log?.note ?? '';

  const saveBtn = useRef<HTMLButtonElement>(null);
  const latest = useRef(note);
  latest.current = note;

  // Pick up external changes (e.g. import) to the stored note.
  useEffect(() => setNote(savedNote), [savedNote]);

  // Don't lose a draft if the panel closes while typing.
  useEffect(
    () => () => {
      const stored = selectNote(date);
      const draft = latest.current.trim();
      if (draft !== stored.trim())
        useStore.getState().setDayLog(date, { note: draft || undefined });
    },
    [date],
  );

  const future = date > today;
  const age = diffDays(date, today);
  const tooOld = age > backfillDays;
  const readOnly = future || tooOld;

  const dayHabits = useMemo(
    () =>
      habits
        .filter((h) => h.status === 'active' && isScheduled(h, date))
        .sort((a, b) => a.order - b.order),
    [habits, date],
  );
  const r = dayRatio(habits, checkIns, date, weekStart);

  const saveNote = (announce: boolean) => {
    const trimmed = note.trim();
    if (trimmed === savedNote.trim()) return;
    useStore.getState().setDayLog(date, { note: trimmed || undefined });
    if (announce) toast({ title: trimmed ? c.saved : c.cleared, emoji: '📝', tone: 'success' });
  };

  const setMood = (mood: Mood | undefined) => useStore.getState().setDayLog(date, { mood });

  return (
    <div className="space-y-6 px-5 py-5">
      <section
        aria-label={c.summary}
        className="flex items-center gap-4 rounded-lg bg-surface-2 p-4"
      >
        <ProgressRing value={future ? 0 : r.rate} size={56} stroke={6} label={c.complete(r.rate)}>
          <span className="text-xs font-bold tabular-nums text-fg">
            {future ? '–' : `${r.rate}%`}
          </span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="font-semibold text-fg">
            {future
              ? c.headline.future
              : r.due === 0
                ? c.headline.free
                : r.done === r.due
                  ? c.headline.perfect
                  : c.headline.partial(r.done, r.due)}
          </p>
          <p className="text-sm text-fg-muted">
            {future
              ? c.planned(dayHabits.length)
              : r.due === 0
                ? ratioText(r.done, r.due, r.rate)
                : r.done === r.due
                  ? c.perfectNote
                  : date === today
                    ? c.toGo(r.due - r.done)
                    : c.pastNote(r.rate)}
          </p>
        </div>
      </section>

      {readOnly && (
        <p
          className="flex gap-2 rounded-md bg-info-soft px-3 py-2.5 text-xs text-info-strong"
          role="note"
        >
          <Info className="mt-px size-4 shrink-0" aria-hidden />
          <span>
            {future ? (
              c.futureNote
            ) : (
              <>
                {c.tooOld(backfillDays)}
                <Link to="/settings" className="font-semibold underline underline-offset-2">
                  {c.settingsLink}
                </Link>
                .
              </>
            )}
          </span>
        </p>
      )}

      <section aria-labelledby={`${noteId}-habits`}>
        <h3 id={`${noteId}-habits`} className="mb-2 text-sm font-semibold text-fg">
          {c.habits}
        </h3>
        {dayHabits.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-sm text-fg-muted">
            {c.nothing}
          </p>
        ) : (
          <div className="-mx-2">
            {dayHabits.map((h) => (
              <HabitCheckRow
                key={h.id}
                habit={h}
                date={date}
                today={today}
                checkIns={checkIns}
                weekStart={weekStart}
                readOnly={readOnly}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby={`${noteId}-mood`}>
        <h3 id={`${noteId}-mood`} className="mb-2 text-sm font-semibold text-fg">
          {c.moodTitle}
        </h3>
        {future ? (
          <p className="text-sm text-fg-muted">{c.moodFuture}</p>
        ) : (
          <MoodPicker value={log?.mood} onChange={setMood} />
        )}
      </section>

      <section>
        <label htmlFor={noteId} className="mb-2 block text-sm font-semibold text-fg">
          {c.noteLabel}
        </label>
        <Textarea
          id={noteId}
          value={note}
          disabled={future}
          placeholder={future ? c.noteFuture : c.notePlaceholder}
          onChange={(e) => setNote(e.target.value)}
          onBlur={(e) => {
            if (e.relatedTarget !== saveBtn.current) saveNote(false);
          }}
          maxLength={2000}
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-xs text-fg-subtle">{c.autosave}</p>
          <Button
            ref={saveBtn}
            size="sm"
            variant="soft"
            onClick={() => saveNote(true)}
            disabled={future || note.trim() === savedNote.trim()}
          >
            <Save aria-hidden /> {c.save}
          </Button>
        </div>
      </section>
    </div>
  );
}

function selectNote(date: DateKey): string {
  return selectActive(useStore.getState()).dayLogs[date]?.note ?? '';
}
