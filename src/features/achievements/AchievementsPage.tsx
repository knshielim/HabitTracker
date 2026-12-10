import { m as motion, useReducedMotion } from 'framer-motion';
import { Sparkles, Target, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Companion } from '@/components/Companion';
import { Hills } from '@/components/Doodles';
import { EmptyState } from '@/components/EmptyState';
import { HexBadge } from '@/components/HexBadge';
import { TrophyIllustration } from '@/components/Illustrations';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { CountUp } from '@/components/ui/misc';
import { ProgressBar, ProgressRing } from '@/components/ui/progress';
import { Segmented } from '@/components/ui/segmented';
import { useToday } from '@/hooks/useToday';
import {
  evaluateAchievements,
  nextAchievements,
  type AchievementStatus,
  type AchievementTier,
} from '@/lib/gamification/achievements';
import { STAGE_NAMES, companionStage } from '@/lib/gamification/companion';
import { buildContext } from '@/lib/gamification/context';
import { computeXp, levelFromXp, levelTitle } from '@/lib/gamification/xp';
import { formatDate, toKey } from '@/lib/date';
import { confetti, sounds } from '@/lib/feedback';
import { cn } from '@/lib/utils';
import { useData } from '@/store/store';
import { t } from '@/lib/i18n/en';

type Filter = 'all' | 'unlocked' | 'progress' | 'locked';

/** Tier chips in garden materials: copper pot, pebble, marigold and plum (all AA). */
export const TIER_STYLE: Record<AchievementTier, { label: string; className: string }> = {
  bronze: {
    label: 'Bronze',
    className: 'bg-[#f6e3d3] text-[#7c3f12] dark:bg-[#3a2516] dark:text-[#f0c49b]',
  },
  silver: {
    label: 'Silver',
    className: 'bg-[#ebe6dc] text-[#4a4538] dark:bg-[#2e2c26] dark:text-[#ddd6c6]',
  },
  gold: {
    label: 'Gold',
    className: 'bg-[#fdf0c4] text-[#7a5a00] dark:bg-[#3a3010] dark:text-[#f7d96b]',
  },
  legendary: {
    label: 'Legendary',
    className: 'bg-[#f3e3ee] text-[#7a2f5f] dark:bg-[#3a1e31] dark:text-[#f0b8db]',
  },
};

const XP_RULES: { label: string; value: string }[] = [
  { label: 'Each check-in', value: '+10 XP' },
  { label: 'Perfect day', value: '+15 XP' },
  { label: 'Note or mood', value: '+2 XP' },
  { label: 'Journal entry', value: '+10 XP' },
  { label: 'Every 5 focus minutes', value: '+1 XP' },
  { label: 'Achievements', value: 'their badge XP' },
];

const levelKey = (profileId: string) => `sprig-last-level-${profileId}`;

function readLastLevel(profileId: string): number | null {
  try {
    const raw = window.localStorage.getItem(levelKey(profileId));
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function writeLastLevel(profileId: string, level: number) {
  try {
    window.localStorage.setItem(levelKey(profileId), String(level));
  } catch {
    /* storage unavailable — the celebration simply won't be remembered */
  }
}

export default function AchievementsPage() {
  const data = useData();
  const today = useToday();
  const [filter, setFilter] = useState<Filter>('all');
  const [levelUp, setLevelUp] = useState<number | null>(null);

  const ctx = useMemo(() => buildContext(data, today), [data, today]);
  const statuses = useMemo<AchievementStatus[]>(
    () =>
      evaluateAchievements(ctx).map((s) =>
        data.achievements[s.def.id] && !s.unlocked
          ? { ...s, unlocked: true, current: s.target, ratio: 1 }
          : s,
      ),
    [ctx, data.achievements],
  );
  const unlockedIds = useMemo(() => Object.keys(data.achievements), [data.achievements]);
  const xp = useMemo(() => computeXp(ctx, unlockedIds), [ctx, unlockedIds]);
  const lvl = levelFromXp(xp);
  const title = levelTitle(lvl.level);
  const unlockedCount = statuses.filter((s) => s.unlocked).length;
  const profileId = data.profile.id;

  // Level-up moment: compare against the last level this profile has seen.
  useEffect(() => {
    const last = readLastLevel(profileId);
    if (last !== null && lvl.level > last) {
      setLevelUp(lvl.level);
      void confetti('big');
      if (data.profile.settings.sounds) sounds.celebrate();
    }
    if (last === null || lvl.level !== last) writeLastLevel(profileId, lvl.level);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to level/profile changes
  }, [profileId, lvl.level]);

  const filtered = statuses.filter((s) => {
    if (filter === 'unlocked') return s.unlocked;
    if (filter === 'progress') return !s.unlocked && s.current > 0;
    if (filter === 'locked') return !s.unlocked;
    return true;
  });

  const recent = useMemo(
    () =>
      Object.values(data.achievements)
        .map((u) => ({ u, s: statuses.find((x) => x.def.id === u.id) }))
        .filter((x): x is { u: (typeof x)['u']; s: AchievementStatus } => !!x.s)
        .sort((a, b) => b.u.unlockedAt - a.u.unlockedAt)
        .slice(0, 8),
    [data.achievements, statuses],
  );
  const almost = nextAchievements(statuses, 3);
  const companionName = data.profile.companionName || 'Pip';

  return (
    <div>
      <PageHeader
        eyebrow={t.pages.achievements.eyebrow}
        title={t.pages.achievements.title}
        subtitle={t.pages.achievements.subtitle}
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <div className="flex h-full flex-col gap-6 bg-gradient-to-br from-primary-soft/70 via-surface to-surface p-5 sm:flex-row sm:items-center sm:p-6">
            <ProgressRing
              value={lvl.progress * 100}
              size={132}
              stroke={10}
              label={`Level ${lvl.level}, ${Math.round(lvl.progress * 100)}% of the way to level ${lvl.level + 1}`}
              className="self-center"
            >
              <div className="text-center leading-none">
                <div className="text-2xs font-semibold uppercase tracking-wider text-fg-muted">
                  Level
                </div>
                <div className="tabular mt-1 font-display text-4xl font-bold text-fg">
                  {lvl.level}
                </div>
              </div>
            </ProgressRing>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-sm font-medium text-primary">{title}</p>
                <p className="font-display text-3xl font-bold text-fg">
                  <CountUp value={xp} />{' '}
                  <span className="text-base font-semibold text-fg-muted">XP total</span>
                </p>
              </div>
              <div className="space-y-1.5">
                <ProgressBar
                  value={lvl.progress * 100}
                  label={`Progress to level ${lvl.level + 1}`}
                />
                <p className="tabular text-xs text-fg-muted">
                  {lvl.into.toLocaleString()} / {lvl.needed.toLocaleString()} XP ·{' '}
                  {(lvl.needed - lvl.into).toLocaleString()} XP to{' '}
                  {levelTitle(lvl.level + 1) === title
                    ? `level ${lvl.level + 1}`
                    : levelTitle(lvl.level + 1)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="primary">
                  <Trophy className="size-3.5" aria-hidden /> {unlockedCount} of {statuses.length}{' '}
                  unlocked
                </Badge>
                {almost.length > 0 && <Badge tone="neutral">{almost.length} within reach</Badge>}
              </div>
            </div>
            <PipVisit level={lvl.level} name={companionName} />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="How XP works"
            subtitle="XP is calculated from your history, so it's always fair."
            icon={<Sparkles className="size-4 text-primary" aria-hidden />}
          />
          <CardBody className="pt-3">
            <ul className="space-y-2 text-sm">
              {XP_RULES.map((r) => (
                <li key={r.label} className="flex items-center justify-between gap-3">
                  <span className="text-fg-muted">{r.label}</span>
                  <span className="tabular font-semibold text-fg">{r.value}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>

      {almost.length > 0 && (
        <section aria-labelledby="almost-h" className="mt-6">
          <h2
            id="almost-h"
            className="mb-3 flex items-center gap-2 font-display text-lg font-semibold"
          >
            <Target className="size-4 text-primary" aria-hidden /> Almost there
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {almost.map((s) => (
              <Card key={s.def.id} className="flex items-center gap-3 p-4">
                <HexBadge
                  emoji={s.def.emoji}
                  color={s.def.color}
                  locked
                  progress={s.ratio}
                  size={44}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{s.def.name}</p>
                  <ProgressBar
                    value={s.ratio * 100}
                    size="sm"
                    className="mt-1.5"
                    label={`${s.def.name} progress`}
                  />
                  <p className="tabular mt-1 text-xs text-fg-muted">
                    {s.current} / {s.target} · {s.target - s.current} to go
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_320px]">
        <section aria-labelledby="gallery-h">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="gallery-h" className="font-display text-lg font-semibold">
              Badge gallery
            </h2>
            <Segmented<Filter>
              label="Filter achievements"
              size="sm"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'unlocked', label: 'Unlocked' },
                { value: 'progress', label: 'In progress' },
                { value: 'locked', label: 'Locked' },
              ]}
            />
          </div>
          {unlockedCount === 0 && filter !== 'locked' && filter !== 'progress' && (
            <Card className="mb-4">
              <EmptyState
                compact
                illustration={<TrophyIllustration />}
                title="Your trophy shelf is waiting"
                body="Complete your first habit to earn the First Sprout badge. Every tiny win counts here."
              />
            </Card>
          )}
          {filtered.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-fg-muted">
              Nothing here yet. Keep going, it'll fill up!
            </p>
          ) : (
            <ul
              className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
              aria-label="Achievements"
            >
              {filtered.map((s) => (
                <BadgeCard
                  key={s.def.id}
                  s={s}
                  unlockedAt={data.achievements[s.def.id]?.unlockedAt}
                />
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-h">
          <h2 id="recent-h" className="mb-3 font-display text-lg font-semibold">
            Recently unlocked
          </h2>
          <Card className="p-5">
            {recent.length === 0 ? (
              <p className="text-sm text-fg-muted">
                Your unlocks will appear here as a little timeline of wins.
              </p>
            ) : (
              <ol className="relative space-y-5 border-l-2 border-border pl-5">
                {recent.map(({ u, s }) => (
                  <li key={u.id} className="relative">
                    <span
                      className="absolute -left-[29px] top-1 size-3.5 rounded-full border-2 border-surface"
                      style={{ background: s.def.color }}
                      aria-hidden
                    />
                    <div className="flex items-center gap-3">
                      <HexBadge emoji={s.def.emoji} color={s.def.color} size={32} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{s.def.name}</p>
                        <p className="text-xs text-fg-muted">
                          <time dateTime={new Date(u.unlockedAt).toISOString()}>
                            {formatDate(toKey(new Date(u.unlockedAt)), {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </time>{' '}
                          · +{s.def.xp} XP
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </section>
      </div>

      <LevelUpDialog level={levelUp} onClose={() => setLevelUp(null)} />
    </div>
  );
}

function BadgeCard({ s, unlockedAt }: { s: AchievementStatus; unlockedAt?: number }) {
  const tier = TIER_STYLE[s.def.tier];
  return (
    <li
      className={cn(
        'card flex flex-col items-center gap-2 p-4 text-center transition-all duration-base ease-out hover:-translate-y-0.5 hover:shadow-lift',
        !s.unlocked && 'bg-surface-2/40',
      )}
    >
      <HexBadge
        emoji={s.def.emoji}
        color={s.def.color}
        locked={!s.unlocked}
        progress={s.unlocked ? undefined : s.ratio}
        size={60}
      />
      <div className="min-w-0">
        <h3 className={cn('text-sm font-semibold', !s.unlocked && 'text-fg-muted')}>
          {s.def.name}
        </h3>
        <p className="mt-0.5 text-xs text-fg-muted">{s.def.description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <span className={cn('rounded-full px-2 py-0.5 text-2xs font-semibold', tier.className)}>
          {tier.label}
        </span>
        <span className="tabular rounded-full bg-surface-2 px-2 py-0.5 text-2xs font-semibold text-fg-muted">
          {s.def.xp} XP
        </span>
      </div>
      <div className="mt-auto w-full pt-1">
        {s.unlocked ? (
          <p className="text-xs font-medium text-success-strong">
            <span className="sr-only">Unlocked </span>
            {unlockedAt
              ? `Earned ${formatDate(toKey(new Date(unlockedAt)), { month: 'short', day: 'numeric', year: 'numeric' })}`
              : 'Earned'}
          </p>
        ) : (
          <>
            <ProgressBar value={s.ratio * 100} size="sm" label={`${s.def.name} progress`} />
            <p className="tabular mt-1 text-xs text-fg-muted">
              <span className="sr-only">Locked. </span>
              {s.current} / {s.target}
            </p>
          </>
        )}
      </div>
    </li>
  );
}

/** Pip pops by the level card to show how levels make the companion grow. */
function PipVisit({ level, name }: { level: number; name: string }) {
  const stage = companionStage(level);
  const nextAt = [2, 3, 6, 10, 15][stage];
  return (
    <div className="relative hidden w-36 shrink-0 flex-col items-center justify-center text-center sm:flex">
      <div className="relative w-full">
        <Hills fade className="absolute inset-x-0 bottom-0 h-12 w-full" />
        <Companion stage={stage} size={112} className="relative mx-auto" label={`${name} is at the ${STAGE_NAMES[stage]} stage`} />
      </div>
      <p className="relative mt-1 text-2xs leading-snug text-fg-muted">
        <span className="font-semibold text-fg">{name}</span> · {STAGE_NAMES[stage]}
        <br />
        {nextAt ? `Grows again at level ${nextAt}` : 'Fully grown. Wow.'}
      </p>
    </div>
  );
}

function LevelUpDialog({ level, onClose }: { level: number | null; onClose: () => void }) {
  const reduce = useReducedMotion();
  return (
    <Dialog open={level !== null} onOpenChange={(o) => !o && onClose()}>
      {level !== null && (
        <DialogContent title="Level up!" hideTitle size="sm">
          <motion.div
            initial={reduce ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="flex flex-col items-center gap-3 py-2 text-center"
          >
            <ProgressRing value={100} size={112} stroke={9} color="rgb(var(--primary))">
              <span className="tabular font-display text-4xl font-bold">{level}</span>
            </ProgressRing>
            <p className="font-display text-2xl font-bold" aria-hidden>
              Level up!
            </p>
            <p className="text-sm text-fg-muted">
              You're now a <strong className="text-fg">{levelTitle(level)}</strong>. All those small
              check-ins are adding up to something real.
            </p>
            <Button className="mt-2" onClick={onClose}>
              Keep growing
            </Button>
          </motion.div>
        </DialogContent>
      )}
    </Dialog>
  );
}
