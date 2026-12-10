import { ChevronDown, Flag, Plus, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { HabitIcon } from '@/components/HabitIcon';
import { HexBadge } from '@/components/HexBadge';
import { PlantIllustration } from '@/components/Illustrations';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Select } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress';
import { useToday } from '@/hooks/useToday';
import { HABIT_COLORS } from '@/lib/colors';
import { formatDate, toKey } from '@/lib/date';
import { confetti } from '@/lib/feedback';
import { toast } from '@/lib/toast';
import type { Challenge, Habit } from '@/lib/types';
import { cn } from '@/lib/utils';
import { selectActive, useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { CHALLENGE_LENGTHS, challengeName, challengeProgress } from './challengeProgress';
import { PathLegend, ProgressPath } from './ProgressPath';
import { t } from '@/lib/i18n/en';

export default function ChallengesPage() {
  const data = useData();
  const today = useToday();
  const [startOpen, setStartOpen] = useState(false);
  const [abandoning, setAbandoning] = useState<Challenge | null>(null);

  useEffect(() => {
    useStore.getState().syncChallenges(today);
  }, [today]);

  const byId = useMemo(() => new Map(data.habits.map((h) => [h.id, h])), [data.habits]);
  const active = data.challenges.filter((c) => c.status === 'active' && byId.has(c.habitId));
  const completed = data.challenges
    .filter((c) => c.status === 'completed')
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const abandoned = data.challenges.filter((c) => c.status === 'abandoned').reverse();
  const available = data.habits.filter(
    (h) => h.status === 'active' && !active.some((c) => c.habitId === h.id),
  );

  return (
    <div>
      <PageHeader
        eyebrow={t.pages.challenges.eyebrow}
        title={t.pages.challenges.title}
        subtitle={t.pages.challenges.subtitle}
        actions={
          <Button onClick={() => setStartOpen(true)} disabled={!available.length}>
            <Plus aria-hidden /> Start a challenge
          </Button>
        }
      />

      <Card className="mb-6 p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3 md:max-w-sm">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <p className="text-sm text-fg-muted">
              A challenge is a promise to yourself for a set number of days. Rest days and streak
              freezes still count, so life can happen. <strong className="text-fg">66 days</strong>{' '}
              is the average time it takes for a habit to feel automatic.
            </p>
          </div>
          <ul className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
            {CHALLENGE_LENGTHS.map((l) => (
              <li key={l.length} className="rounded-md bg-surface-2 p-3 text-center">
                <div className="text-xl" aria-hidden>
                  {l.emoji}
                </div>
                <div className="text-sm font-semibold">{l.name}</div>
                <div className="text-xs text-fg-muted">{l.length} days</div>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <section aria-labelledby="active-h">
        <h2 id="active-h" className="mb-3 font-display text-lg font-semibold">
          Active challenges
        </h2>
        {active.length === 0 ? (
          <Card>
            <EmptyState
              illustration={<PlantIllustration />}
              title="No challenge underway"
              body={
                data.habits.some((h) => h.status === 'active')
                  ? 'Pick one habit you care about and give it a focused stretch. Start small with Spark 7!'
                  : 'Create a habit first, then come back to turn it into a challenge.'
              }
              action={
                available.length > 0 ? (
                  <Button onClick={() => setStartOpen(true)}>
                    <Flag aria-hidden /> Start your first challenge
                  </Button>
                ) : (
                  <Button onClick={() => useUI.getState().openEditor()}>
                    <Plus aria-hidden /> Create a habit
                  </Button>
                )
              }
            />
          </Card>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {active.map((c) => (
              <ActiveChallengeCard
                key={c.id}
                c={c}
                habit={byId.get(c.habitId)!}
                onAbandon={() => setAbandoning(c)}
              />
            ))}
          </div>
        )}
        {active.length > 0 && (
          <div className="mt-3">
            <PathLegend />
          </div>
        )}
      </section>

      {completed.length > 0 && (
        <section aria-labelledby="done-h" className="mt-8">
          <h2 id="done-h" className="mb-3 font-display text-lg font-semibold">
            Finished challenges
          </h2>
          <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {completed.map((c) => {
              const h = byId.get(c.habitId);
              return (
                <li
                  key={c.id}
                  className="card flex items-center gap-3 p-4 transition-all duration-base hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <HexBadge
                    emoji={h?.emoji ?? '🏆'}
                    color={HABIT_COLORS[h?.color ?? 'amber'].fg}
                    size={48}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{h?.name ?? 'A past habit'}</p>
                    <p className="text-xs text-fg-muted">
                      {challengeName(c.length)} · {c.length} days
                    </p>
                    {c.completedAt && (
                      <p className="text-xs font-medium text-success-strong">
                        Finished{' '}
                        {formatDate(toKey(new Date(c.completedAt)), {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {abandoned.length > 0 && (
        <section className="mt-8">
          <details className="card group p-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg p-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <span>
                Past attempts{' '}
                <span className="font-normal text-fg-muted">({abandoned.length})</span>
              </span>
              <ChevronDown
                className="size-4 text-fg-muted transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="border-t border-border p-4">
              <p className="mb-3 text-sm text-fg-muted">
                Every attempt counts. Each one taught you something about what works for you.
              </p>
              <ul className="space-y-2">
                {abandoned.map((c) => {
                  const h = byId.get(c.habitId);
                  return (
                    <li key={c.id} className="flex items-center gap-3 text-sm">
                      {h ? (
                        <HabitIcon emoji={h.emoji} color={h.color} size="xs" />
                      ) : (
                        <span aria-hidden>🌱</span>
                      )}
                      <span className="min-w-0 flex-1 truncate">{h?.name ?? 'A past habit'}</span>
                      <span className="text-xs text-fg-muted">
                        {challengeName(c.length)} · started {formatDate(c.startDate)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </details>
        </section>
      )}

      <StartChallengeDialog
        open={startOpen}
        onOpenChange={setStartOpen}
        habits={available}
        today={today}
      />
      <ConfirmDialog
        open={!!abandoning}
        onOpenChange={(o) => !o && setAbandoning(null)}
        title="Step away from this challenge?"
        description="That's okay, plans change. Your check-ins and streaks stay exactly as they are, and you can start a fresh challenge whenever you're ready."
        confirmLabel="Abandon challenge"
        onConfirm={() => {
          if (!abandoning) return;
          useStore.getState().abandonChallenge(abandoning.id);
          toast({
            title: 'Challenge closed',
            description: 'Every attempt counts. Come back anytime.',
            emoji: '🌱',
          });
          setAbandoning(null);
        }}
      />
    </div>
  );
}

function ActiveChallengeCard({
  c,
  habit,
  onAbandon,
}: {
  c: Challenge;
  habit: Habit;
  onAbandon: () => void;
}) {
  const checkIns = useData().checkIns;
  const today = useToday();
  const p = useMemo(
    () => challengeProgress(c, habit, checkIns, today),
    [c, habit, checkIns, today],
  );
  const col = HABIT_COLORS[habit.color] ?? HABIT_COLORS.violet;
  return (
    <Card className="flex flex-col gap-4 p-5" aria-label={`${habit.name} challenge`}>
      <div className="flex items-start gap-3">
        <HabitIcon emoji={habit.emoji} color={habit.color} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold">{habit.name}</h3>
          <p className="text-sm text-fg-muted">
            {challengeName(c.length)} · Day {p.day} of {c.length}
          </p>
        </div>
        <Badge tone={p.percent >= 100 ? 'success' : 'primary'} className="tabular">
          {p.percent}%
        </Badge>
      </div>
      <ProgressBar value={p.percent} color={col.fg} label={`${habit.name} challenge progress`} />
      <ProgressPath progress={p} color={habit.color} habitName={habit.name} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
        <span>
          {p.counted} of {p.total} days counted · ends{' '}
          {formatDate(p.endDate, { weekday: 'short', month: 'short', day: 'numeric' })}
        </span>
        <Button variant="ghost" size="sm" onClick={onAbandon}>
          Abandon
        </Button>
      </div>
    </Card>
  );
}

function StartChallengeDialog({
  open,
  onOpenChange,
  habits,
  today,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  habits: Habit[];
  today: string;
}) {
  const [habitId, setHabitId] = useState('');
  const [length, setLength] = useState<Challenge['length']>(21);
  const [error, setError] = useState<string>();
  const selected = habits.some((h) => h.id === habitId) ? habitId : (habits[0]?.id ?? '');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const h = habits.find((x) => x.id === selected);
    if (!h) {
      setError('Pick a habit to challenge yourself with.');
      return;
    }
    const activeNow = selectActive(useStore.getState()).challenges.some(
      (c) => c.habitId === h.id && c.status === 'active',
    );
    if (activeNow) {
      setError('This habit already has a challenge in progress.');
      return;
    }
    useStore.getState().startChallenge(h.id, length, today);
    void confetti('small');
    toast({
      title: `${challengeName(length)} started!`,
      description: `Day 1 of ${length} for ${h.name}. You've got this.`,
      emoji: '🚩',
      tone: 'success',
    });
    setError(undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Start a challenge"
        description="Choose a habit and how long you'd like to commit. It starts today."
        size="lg"
      >
        <form onSubmit={submit} className="space-y-5" noValidate>
          {habits.length === 0 ? (
            <p className="text-sm text-fg-muted">
              All of your active habits already have a challenge underway. Nice ambition!
            </p>
          ) : (
            <Field label="Habit" error={error}>
              {(p) => (
                <Select
                  {...p}
                  value={selected}
                  onChange={(e) => {
                    setHabitId(e.target.value);
                    setError(undefined);
                  }}
                >
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.emoji} {h.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Length</legend>
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
              {CHALLENGE_LENGTHS.map((l) => (
                <label
                  key={l.length}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-lg border-2 p-3 transition-colors focus-within:ring-4 focus-within:ring-primary/15 hover:bg-surface-2',
                    length === l.length ? 'border-primary bg-primary-soft/50' : 'border-border',
                  )}
                >
                  <input
                    type="radio"
                    name="challenge-length"
                    value={l.length}
                    checked={length === l.length}
                    onChange={() => setLength(l.length)}
                    className="sr-only"
                  />
                  <span className="text-2xl" aria-hidden>
                    {l.emoji}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">
                      {l.name} <span className="font-normal text-fg-muted">· {l.length} days</span>
                    </span>
                    <span className="block text-xs text-fg-muted">{l.blurb}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!habits.length}>
              <Flag aria-hidden /> Start challenge
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
