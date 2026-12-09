import { Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Companion } from '@/components/Companion';
import { ProgressBar } from '@/components/ui/progress';
import { STAGE_NAMES, companionMood, companionStage, companionWilt } from '@/lib/gamification/companion';
import { buildContext } from '@/lib/gamification/context';
import { computeXp, levelFromXp } from '@/lib/gamification/xp';
import { dayRatio } from '@/lib/habits/stats';
import type { DateKey, ProfileData } from '@/lib/types';
import { useStore } from '@/store/store';
import { toast } from '@/lib/toast';

export function CompanionCard({ data, today }: { data: ProfileData; today: DateKey }) {
  const [editing, setEditing] = useState(false);
  const { lv, stage, wilt, mood } = useMemo(() => {
    const ctx = buildContext(data, today);
    const lv = levelFromXp(computeXp(ctx, Object.keys(data.achievements)));
    const stage = companionStage(lv.level);
    const { wilt } = companionWilt(data.checkIns, today);
    const r = dayRatio(data.habits, data.checkIns, today, data.profile.settings.weekStart);
    return { lv, stage, wilt, mood: companionMood(wilt, r.rate) };
  }, [data, today]);
  const name = data.profile.companionName || 'Pip';
  const nextStageLevel = [2, 3, 6, 10, 15][stage];

  return (
    <Card className="relative flex flex-col items-center overflow-hidden p-5 text-center">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-success-soft to-transparent" aria-hidden />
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
            <h2 className="font-display text-lg font-bold">{name}</h2>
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
        <ProgressBar value={lv.progress * 100} label="Progress to next level" color="#22c55e" />
        <p className="mt-1.5 text-[11px] text-fg-muted">
          {lv.needed - lv.into} XP to level {lv.level + 1}
          {nextStageLevel ? ` · grows again at level ${nextStageLevel}` : ' · fully grown!'}
        </p>
      </div>
    </Card>
  );
}
