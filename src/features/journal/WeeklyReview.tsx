import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Flame, Star, TrendingUp } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { MoodPicker } from '@/features/habits/MoodPicker';
import { useToday } from '@/hooks/useToday';
import { addDays, formatDate } from '@/lib/date';
import { confetti } from '@/lib/feedback';
import { dailySeries, globalStreak, habitRatio, rangeRatio } from '@/lib/habits/stats';
import { t } from '@/lib/i18n/en';
import { toast } from '@/lib/toast';
import type { Mood } from '@/lib/types';
import { cn, plural } from '@/lib/utils';
import { useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';

type StepKey = 'wins' | 'obstacles' | 'plan';

const STEPS: {
  key: StepKey;
  title: string;
  question: string;
  placeholder: string;
  prompts: readonly string[];
}[] = [...t.review.steps];
const c = t.review;

export default function WeeklyReview() {
  const open = useUI((s) => s.review);
  const close = () => useUI.getState().set({ review: false });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      {open && (
        <DialogContent size="lg" title={c.title} description={c.description}>
          <ReviewBody onDone={close} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function ReviewBody({ onDone }: { onDone: () => void }) {
  const data = useData();
  const today = useToday();
  const reduce = useReducedMotion();
  const fieldId = useId();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<Record<StepKey, string>>({
    wins: '',
    obstacles: '',
    plan: '',
  });
  const [mood, setMood] = useState<Mood | undefined>();
  const [error, setError] = useState<string>();

  const ws = data.profile.settings.weekStart;
  const from = addDays(today, -6);
  const summary = useMemo(() => {
    const active = data.habits.filter((h) => h.status === 'active');
    const overall = rangeRatio(active, data.checkIns, from, today, ws);
    let best: { name: string; emoji: string; rate: number } | null = null;
    for (const h of active) {
      const r = habitRatio(h, data.checkIns, from, today, ws);
      if (r.due > 0 && (!best || r.rate > best.rate))
        best = { name: h.name, emoji: h.emoji, rate: r.rate };
    }
    const streak = globalStreak(data.checkIns, today).current;
    const series = dailySeries(active, data.checkIns, from, today, ws);
    return { overall, best, streak, series };
  }, [data.habits, data.checkIns, from, today, ws]);

  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
    setError(undefined);
  };
  const insert = (text: string) => {
    setAnswers((a) => ({
      ...a,
      [s.key]: a[s.key].trim() ? `${a[s.key].replace(/\s+$/, '')}\n${text}` : text,
    }));
    setError(undefined);
  };

  const finish = () => {
    const wins = answers.wins.trim();
    const obstacles = answers.obstacles.trim();
    const plan = answers.plan.trim();
    if (!wins && !obstacles && !plan) {
      setError(c.empty);
      return;
    }
    const st = useStore.getState();
    st.addJournal({ date: today, type: 'weekly-review', content: '', wins, obstacles, plan, mood });
    st.syncAchievements(today);
    void confetti('small');
    toast({
      title: c.saved,
      description: c.savedHint,
      emoji: '🪞',
      tone: 'celebrate',
    });
    onDone();
  };

  const maxBar = 100;
  return (
    <div className="space-y-6">
      {/* Summary */}
      <section aria-label={c.last7} className="rounded-lg border border-border bg-surface-2/60 p-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <dl className="grid grid-cols-3 gap-3">
            <Stat
              icon={<TrendingUp aria-hidden />}
              label={c.completion}
              value={`${summary.overall.rate}%`}
            />
            <Stat
              icon={<Star aria-hidden />}
              label={c.bestHabit}
              value={summary.best ? `${summary.best.emoji} ${summary.best.name}` : '—'}
              sub={summary.best ? `${summary.best.rate}%` : undefined}
            />
            <Stat
              icon={<Flame aria-hidden />}
              label={c.streak}
              value={plural(summary.streak, 'day')}
            />
          </dl>
          <div
            role="img"
            aria-label={`${c.dailyCompletion}: ${summary.series.map((d) => `${formatDate(d.date, { weekday: 'short' })} ${d.rate}%`).join(', ')}`}
            className="flex h-16 items-end gap-1.5"
          >
            {summary.series.map((d) => (
              <div key={d.date} className="flex w-6 flex-col items-center gap-1" aria-hidden>
                <div className="flex h-11 w-full items-end overflow-hidden rounded-sm bg-surface-3">
                  <div
                    className={cn('w-full rounded-sm', d.rate >= 100 ? 'bg-success' : 'bg-primary')}
                    style={{ height: `${Math.max(d.due ? 6 : 0, (d.rate / maxBar) * 100)}%` }}
                  />
                </div>
                <span className="text-2xs text-fg-subtle">
                  {formatDate(d.date, { weekday: 'narrow' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Step indicator */}
      <ol className="flex items-center gap-2" aria-label={c.stepsLabel}>
        {STEPS.map((x, i) => (
          <li
            key={x.key}
            className="flex flex-1 items-center gap-2"
            aria-current={i === step ? 'step' : undefined}
          >
            <span
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors',
                i < step
                  ? 'bg-success text-white dark:text-[rgb(0_20_10)]'
                  : i === step
                    ? 'bg-primary text-primary-fg'
                    : 'bg-surface-3 text-fg-muted',
              )}
            >
              {i < step ? <Check className="size-3.5" aria-label={c.done} /> : i + 1}
            </span>
            <span
              className={cn(
                'hidden text-sm font-medium sm:inline',
                i === step ? 'text-fg' : 'text-fg-muted',
              )}
            >
              {x.title}
            </span>
            {i < STEPS.length - 1 && (
              <span className="h-0.5 flex-1 rounded-full bg-surface-3" aria-hidden />
            )}
          </li>
        ))}
      </ol>

      <div className="relative min-h-[260px] overflow-hidden">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={s.key}
            custom={dir}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -32 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3"
          >
            <label
              htmlFor={`${fieldId}-${s.key}`}
              className="block font-display text-lg font-semibold"
            >
              {s.question}
            </label>
            <Textarea
              id={`${fieldId}-${s.key}`}
              rows={4}
              placeholder={s.placeholder}
              value={answers[s.key]}
              aria-describedby={`${fieldId}-prompts`}
              onChange={(e) => {
                const v = e.target.value;
                setAnswers((a) => ({ ...a, [s.key]: v }));
                setError(undefined);
              }}
            />
            <div>
              <p id={`${fieldId}-prompts`} className="mb-1.5 text-xs text-fg-muted">
                {c.nudge}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {s.prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => insert(p)}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-fg-muted transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            {last && (
              <div className="space-y-1.5 pt-2">
                <p className="text-sm font-medium">{c.moodQuestion}</p>
                <MoodPicker value={mood} onChange={setMood} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger-strong">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0}>
          <ArrowLeft aria-hidden /> {c.back}
        </Button>
        <span className="tabular text-xs text-fg-muted">{c.stepOf(step + 1, STEPS.length)}</span>
        {last ? (
          <Button onClick={finish}>
            <Check aria-hidden /> {c.finish}
          </Button>
        ) : (
          <Button onClick={() => go(step + 1)}>
            {c.next} <ArrowRight aria-hidden />
          </Button>
        )}
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-xs text-fg-muted [&_svg]:size-3.5">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-sm font-semibold text-fg" title={value}>
        {value}
        {sub && <span className="ml-1 text-xs font-normal text-fg-muted">{sub}</span>}
      </dd>
    </div>
  );
}
