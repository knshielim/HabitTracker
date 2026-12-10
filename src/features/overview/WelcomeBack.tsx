import { Sprout, X } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useHabitActions } from '@/hooks/useHabitActions';
import { awayStretch, restartHabit } from '@/lib/habits/comeback';
import { t } from '@/lib/i18n/en';
import { undoToast } from '@/lib/toast';
import { ciKey } from '@/lib/habits/schedule';
import type { DateKey, Habit, ProfileData } from '@/lib/types';
import { useStore } from '@/store/store';

const KEY = 'sprig:welcome-back-dismissed';

function readDismissed(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/**
 * Greets someone coming back after a few quiet days: offers to turn those days into rest
 * days (so streaks survive) and suggests one easy habit to restart with. Hidden once
 * anything is logged today, during a planned break, or after "Not now" for this stretch.
 */
export function WelcomeBack({ data, today }: { data: ProfileData; today: DateKey }) {
  const { tiny } = useHabitActions();
  const backfill = data.profile.settings.backfillDays;
  const away = useMemo(
    () => awayStretch(data.habits, data.checkIns, today, backfill),
    [data.habits, data.checkIns, today, backfill],
  );
  const habit = useMemo(
    () =>
      away
        ? restartHabit(
            data.habits,
            data.checkIns,
            today,
            away.from,
            data.profile.settings.weekStart,
          )
        : null,
    [away, data.habits, data.checkIns, today, data.profile.settings.weekStart],
  );
  // One "Not now" covers this whole stretch; a later absence asks again.
  const stretchId = away ? `${data.profile.id}:${away.from}` : '';
  const [dismissed, setDismissed] = useState(readDismissed);
  // After resting the quiet days the stretch is gone; keep a short "saved" note with the restart tip.
  const [rested, setRested] = useState<{ habit: Habit | null; days: number } | null>(null);
  if (!away) {
    const h = rested?.habit;
    if (!rested || dismissed === 'rested' || (h && data.checkIns[ciKey(h.id, today)]?.completed))
      return null;
    return (
      <Shell title={t.welcomeBack.savedTitle} onClose={() => setDismissed('rested')}>
        <p className="text-sm text-fg">{t.welcomeBack.saved(rested.days)}</p>
        {h && <StartSmall habit={h} />}
        {h && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" onClick={() => tiny(h, today)}>
              <Sprout aria-hidden /> {t.welcomeBack.doTiny}
            </Button>
          </div>
        )}
      </Shell>
    );
  }
  if (dismissed === stretchId) return null;

  const restDays = new Set(away.slots.map((s) => s.date)).size;
  const dismiss = () => {
    setDismissed(stretchId);
    try {
      localStorage.setItem(KEY, stretchId);
    } catch {
      /* private mode: the card just comes back next visit */
    }
  };
  const rest = () => {
    const undo = useStore.getState().setRestDays(away.slots, true);
    setRested({ habit, days: restDays });
    undoToast(
      t.welcomeBack.restedToast(restDays),
      () => useStore.getState().restoreCheckIns(undo),
      '🌴',
    );
  };
  const name = data.profile.name || 'friend';

  return (
    <Shell title={t.welcomeBack.title(name)} onClose={dismiss}>
      <p className="text-sm text-fg">
        {t.welcomeBack.away(away.days)}{' '}
        <span className="text-fg-muted">
          {restDays > 0 ? t.welcomeBack.offer : t.welcomeBack.outsideWindow}
        </span>
      </p>
      {habit && <StartSmall habit={habit} />}
      <div className="flex flex-wrap gap-2 pt-1">
        {restDays > 0 && (
          <Button size="sm" onClick={rest}>
            {t.welcomeBack.rest(restDays)}
          </Button>
        )}
        {habit && (
          <Button
            size="sm"
            variant={restDays > 0 ? 'secondary' : 'primary'}
            onClick={() => tiny(habit, today)}
          >
            <Sprout aria-hidden /> {t.welcomeBack.doTiny}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={dismiss}>
          {t.welcomeBack.dismiss}
        </Button>
      </div>
    </Shell>
  );
}

function Shell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby="welcome-back-title"
      className="relative overflow-hidden rounded-lg border border-border bg-gradient-to-br from-warning-soft via-surface to-primary-soft px-5 py-5 shadow-xs sm:px-6"
    >
      <Sunrise />
      <button
        type="button"
        onClick={onClose}
        aria-label={t.welcomeBack.close}
        className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
      >
        <X className="size-4" aria-hidden />
      </button>
      <div className="relative max-w-2xl space-y-3 pr-8">
        <h2
          id="welcome-back-title"
          className="font-display text-xl font-semibold text-fg sm:text-2xl"
        >
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}

function StartSmall({ habit }: { habit: Habit }) {
  return (
    <p className="text-sm text-fg-muted">
      <Sprout className="mr-1.5 inline size-4 -translate-y-px text-primary" aria-hidden />
      {t.welcomeBack.startSmall}{' '}
      <strong className="font-semibold text-fg">
        <span aria-hidden>{habit.emoji}</span> {habit.name}
      </strong>{' '}
      {t.welcomeBack.evenJust(habit.tinyVersion)}
    </p>
  );
}

/** A low sun over two hills, tucked into the corner. Decorative. */
function Sunrise() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 100"
      className="pointer-events-none absolute -bottom-2 right-0 hidden h-28 w-56 opacity-80 sm:block"
    >
      <circle cx="130" cy="78" r="30" fill="rgb(var(--warning) / 0.35)" />
      <path
        d="M0 100 C40 70 80 70 120 88 S180 80 200 74 V100 Z"
        fill="rgb(var(--primary) / 0.22)"
      />
      <path d="M60 100 C100 80 150 82 200 92 V100 Z" fill="rgb(var(--primary) / 0.35)" />
      <path d="M160 90 V70" stroke="rgb(var(--primary))" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M160 78 C151 78 147 71 147 64 C155 64 160 70 160 78 Z" fill="rgb(var(--primary))" />
      <path d="M160 73 C169 73 173 66 173 59 C165 59 160 65 160 73 Z" fill="rgb(var(--primary))" />
    </svg>
  );
}
