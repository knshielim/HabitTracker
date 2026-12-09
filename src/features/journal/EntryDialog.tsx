import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/input';
import { MoodPicker } from '@/features/habits/MoodPicker';
import { toast } from '@/lib/toast';
import type { DateKey, JournalEntry, Mood } from '@/lib/types';
import { useStore } from '@/store/store';

interface Draft {
  date: DateKey;
  mood?: Mood;
  content: string;
  wins: string;
  obstacles: string;
  plan: string;
}

const fromEntry = (e: JournalEntry | null, today: DateKey): Draft => ({
  date: e?.date ?? today,
  mood: e?.mood,
  content: e?.content ?? '',
  wins: e?.wins ?? '',
  obstacles: e?.obstacles ?? '',
  plan: e?.plan ?? '',
});

/** Create a daily journal entry, or edit any journal entry (daily or weekly review). */
export function EntryDialog({
  open,
  onOpenChange,
  entry,
  today,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  entry: JournalEntry | null;
  today: DateKey;
}) {
  const [draft, setDraft] = useState<Draft>(() => fromEntry(entry, today));
  const [error, setError] = useState<string>();
  const isReview = entry?.type === 'weekly-review';

  useEffect(() => {
    if (open) {
      setDraft(fromEntry(entry, today));
      setError(undefined);
    }
  }, [open, entry, today]);

  const patch = (p: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...p }));
    setError(undefined);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const content = draft.content.trim();
    const wins = draft.wins.trim();
    const obstacles = draft.obstacles.trim();
    const plan = draft.plan.trim();
    if (isReview ? !(content || wins || obstacles || plan) : !content) {
      setError('Write a few words first. Even one line is a great start.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
      setError('Pick a valid date.');
      return;
    }
    const s = useStore.getState();
    if (entry) {
      s.updateJournal(
        entry.id,
        isReview
          ? { date: draft.date, mood: draft.mood, content, wins, obstacles, plan }
          : { date: draft.date, mood: draft.mood, content },
      );
      toast({ title: 'Entry updated', emoji: '📝', tone: 'success' });
    } else {
      s.addJournal({ date: draft.date, type: 'daily', content, mood: draft.mood });
      s.syncAchievements(today);
      toast({
        title: 'Saved to your journal',
        description: 'Thanks for checking in with yourself.',
        emoji: '📓',
        tone: 'success',
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={entry ? 'Edit entry' : 'New journal entry'}
        description={entry ? undefined : 'A quiet moment to notice how things are going.'}
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Date">
            {(p) => (
              <Input
                {...p}
                type="date"
                max={today}
                value={draft.date}
                onChange={(e) => patch({ date: e.target.value })}
              />
            )}
          </Field>
          <div className="space-y-1.5">
            <span className="text-sm font-medium" id="entry-mood-label">
              Mood <span className="font-normal text-fg-muted">(optional)</span>
            </span>
            <MoodPicker value={draft.mood} onChange={(m) => patch({ mood: m })} />
          </div>
          {isReview ? (
            <>
              <Field label="Wins">
                {(p) => (
                  <Textarea
                    {...p}
                    value={draft.wins}
                    onChange={(e) => patch({ wins: e.target.value })}
                  />
                )}
              </Field>
              <Field label="What got in the way">
                {(p) => (
                  <Textarea
                    {...p}
                    value={draft.obstacles}
                    onChange={(e) => patch({ obstacles: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Plan for next week" error={error}>
                {(p) => (
                  <Textarea
                    {...p}
                    value={draft.plan}
                    onChange={(e) => patch({ plan: e.target.value })}
                  />
                )}
              </Field>
            </>
          ) : (
            <Field label="What's on your mind?" error={error}>
              {(p) => (
                <Textarea
                  {...p}
                  rows={6}
                  autoFocus
                  placeholder="Today I noticed…"
                  value={draft.content}
                  onChange={(e) => patch({ content: e.target.value })}
                />
              )}
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{entry ? 'Save changes' : 'Save entry'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
