import { Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Hills, SunDoodle } from '@/components/Doodles';
import { Companion } from '@/components/Companion';
import { ProgressBar } from '@/components/ui/progress';
import { STAGE_NAMES, type CompanionStage, companionMood, companionStage, companionWilt } from '@/lib/gamification/companion';
import { buildContext } from '@/lib/gamification/context';
import { computeXp, levelFromXp } from '@/lib/gamification/xp';
import { dayRatio } from '@/lib/habits/stats';
import type { DateKey, ProfileData } from '@/lib/types';
import { useStore } from '@/store/store';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';

/** The level each stage starts at (mirrors `companionStage`). */
const STAGE_LEVELS = [1, 2, 3, 6, 10, 15] as const;

export function CompanionCard({ data, today }: { data: ProfileData; today: DateKey }) {
  const [editing, setEditing] = useState(false);
  const { lv, stage, wilt, mood } = useMemo(() => {
    const ctx = buildContext(data, today);
    const lv = levelFromXp(computeXp(ctx, Object.keys(data.achievements)));
    const stage = companionStage(lv.level);
    const { wilt } = companionWilt(data.checkIns, today);
    const r = dayRatio(data.habits, data.checkIns, today, data.profile.settings.weekStart);
    const tinyToday = Object.values(data.checkIns).filter((c) => c.date === today && c.tiny && c.completed).length;
    return { lv, stage, wilt, mood: companionMood(wilt, r.rate, tinyToday) };
  }, [data, today]);
  const name = data.profile.companionName || 'Pip';
  const nextStageLevel = STAGE_LEVELS[stage + 1];

  return (
    <Card className="relative flex h-full flex-col items-center overflow-hidden p-5 text-center">
      {/* A little garden window: sunrise sky by day, a moonlit one at night */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[190px] bg-gradient-to-b from-sun-soft via-sun-soft/40 to-transparent dark:from-primary-soft dark:via-primary-soft/30" aria-hidden />
      <SunDoodle className="absolute right-5 top-4 size-11 animate-sway dark:hidden" />
      <svg viewBox="0 0 40 40" className="absolute right-6 top-5 hidden size-9 dark:block" aria-hidden>
        <path d="M26 6a15 15 0 1 0 9 22A12 12 0 0 1 26 6Z" fill="rgb(var(--sun))" />
      </svg>
      <Hills fade className="absolute inset-x-0 top-[112px] h-[84px] w-full" />
      <Companion stage={stage} wilt={wilt} size={150} className="relative" label={`${name}, your companion plant, is at the ${STAGE_NAMES[stage]} stage${wilt > 0 ? ' and a little droopy' : ''}`} />
      <div className="relative mt-1 flex items-center gap-1.5">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const v = String(new FormData(e.currentTarget).get('n') ?? '').trim().slice(0, 30);
              if (v) {
                useStore.getState().updateProfile({ companionName: v });
                toast({ title: `Say hi to ${v}!`, emoji: '🌱' });
              }
              setEditing(false);
            }}
          >
            <label htmlFor="companion-name" className="sr-only">Companion name</label>
            <input id="companion-name" name="n" defaultValue={name} autoFocus onBlur={(e) => e.currentTarget.form?.requestSubmit()} className="h-8 w-36 rounded-md border border-border bg-surface px-2 text-center text-sm font-semibold" />
          </form>
        ) : (
          <>
            <h2 className="font-display text-xl font-semibold">{name}</h2>
            <button onClick={() => setEditing(true)} className="rounded p-1 text-fg-subtle hover:bg-surface-2 hover:text-fg" aria-label={`Rename ${name}`}>
              <Pencil className="size-3.5" />
            </button>
          </>
        )}
      </div>
      <p className="relative text-xs font-semibold uppercase tracking-wide text-success-strong">{STAGE_NAMES[stage]} · Level {lv.level}</p>
      <p className="relative mt-2 max-w-[240px] text-sm text-fg-muted">
        {name} {mood}
      </p>
      <div className="relative mt-4 w-full">
        <ProgressBar value={lv.progress * 100} label="Progress to next level" color="linear-gradient(90deg, rgb(var(--leaf)), rgb(var(--primary)))" />
        <p className="mt-1.5 text-[11px] text-fg-muted">
          {lv.needed - lv.into} XP to level {lv.level + 1}
          {nextStageLevel ? ` · grows again at level ${nextStageLevel}` : ' · fully grown!'}
        </p>
      </div>
      {/* The growth path: every stage Pip has been and will be, so the next one has a face. */}
      <ol className="relative mt-auto flex w-full items-center justify-between pt-5" aria-label={`${name}'s growth path`}>
        <span className="absolute inset-x-4 top-[calc(50%+10px)] border-t-2 border-dotted border-border" aria-hidden />
        {STAGE_NAMES.map((label, i) => (
          <li key={label} className="relative" title={`${label}${i > stage ? ` · level ${STAGE_LEVELS[i]}` : ''}`} aria-current={i === stage ? 'step' : undefined}>
            <span aria-hidden className={cn('grid place-items-center rounded-full bg-surface-2', i === stage ? 'size-10 bg-primary-soft ring-2 ring-primary/50' : 'size-8', i > stage && 'opacity-50 grayscale')}>
              <Companion stage={i as CompanionStage} wilt={0} size={i === stage ? 34 : 26} />
            </span>
            <span className="sr-only">{label}{i < stage ? ', reached' : i === stage ? ', now' : `, at level ${STAGE_LEVELS[i]}`}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
