import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Hills } from '@/components/Doodles';
import { HABIT_COLORS } from '@/lib/colors';
import { computeStreak } from '@/lib/habits/streaks';
import type { CheckInMap, DateKey, Habit } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Growth stage from a streak: seed → sprout → leafy → bud → bloom. Periodic habits count weeks, so they grow faster per unit. */
export function plantStage(streak: number, unit: 'day' | 'week' | 'month'): 0 | 1 | 2 | 3 | 4 {
  const d = unit === 'day' ? streak : unit === 'week' ? streak * 7 : streak * 30;
  if (d <= 0) return 0;
  if (d < 4) return 1;
  if (d < 10) return 2;
  if (d < 21) return 3;
  return 4;
}

const STAGE_LABEL = ['a seed waiting for its first day', 'a sprout', 'a leafy seedling', 'in bud', 'in full bloom'];

function Plant({ stage, color }: { stage: number; color: string }) {
  const h = [0, 18, 34, 48, 58][stage];
  const top = 78 - h;
  return (
    <svg viewBox="0 0 60 90" className="h-[84px] w-[56px] overflow-visible" aria-hidden focusable="false">
      <ellipse cx="30" cy="82" rx="18" ry="4" fill="rgb(var(--clay) / .35)" />
      {stage === 0 ? (
        <ellipse cx="30" cy="78" rx="6" ry="4" fill="rgb(var(--clay))" />
      ) : (
        <g className="origin-bottom animate-grow" style={{ transformBox: 'fill-box' }}>
          <path d={`M30 80V${top}`} stroke="rgb(var(--primary))" strokeWidth="3" strokeLinecap="round" />
          <path d={`M30 ${80 - h * 0.35}c-9 0-14-5-14-12 8 0 14 5 14 12Z`} fill="rgb(var(--leaf))" />
          {stage >= 2 && <path d={`M30 ${80 - h * 0.6}c0-8 5-13 13-13 0 8-5 13-13 13Z`} fill="rgb(var(--primary))" opacity=".85" />}
          {stage === 3 && <ellipse cx="30" cy={top - 3} rx="5" ry="7" fill={color} />}
          {stage === 4 && (
            <g transform={`translate(30 ${top - 4})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-7" rx="5" ry="8" fill={color} transform={`rotate(${a})`} />
              ))}
              <circle r="4.5" fill="rgb(var(--sun))" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

/** "Your garden": every active habit as a plant that grows with its current streak. */
export function GardenBed({ habits, map, today, ws }: { habits: Habit[]; map: CheckInMap; today: DateKey; ws: 0 | 1 }) {
  const plants = useMemo(
    () =>
      habits
        .filter((h) => h.status === 'active')
        .map((h) => {
          const s = computeStreak(h, map, today, ws);
          return { h, s, stage: plantStage(s.current, s.unit) };
        }),
    [habits, map, today, ws],
  );
  if (plants.length === 0) return null;
  const blooming = plants.filter((p) => p.stage === 4).length;
  return (
    <section aria-labelledby="garden-title" className="relative mt-6 overflow-hidden rounded-leaf border border-border bg-gradient-to-b from-sun-soft/70 to-surface p-5 pb-3 shadow-card">
      <div className="relative flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="garden-title" className="font-display text-[1.15rem] font-semibold">Your garden</h2>
        <p className="text-xs text-fg-muted">
          {blooming > 0 ? `${blooming} in bloom · ` : ''}Each plant grows with its habit’s current streak.
        </p>
      </div>
      <Hills className="absolute inset-x-0 bottom-0 h-14 w-full" />
      <ul className="relative mt-2 flex flex-wrap items-end justify-around gap-x-2 gap-y-3 sm:justify-start sm:gap-x-6">
        {plants.map(({ h, s, stage }) => (
          <li key={h.id}>
            <Link
              to={`/habits/${h.id}`}
              className={cn('group flex w-[96px] flex-col items-center rounded-xl px-1 pb-1 text-center transition-transform duration-base ease-spring hover:-translate-y-1')}
              aria-label={`${h.name}: ${STAGE_LABEL[stage]}, ${s.current}-${s.unit} streak`}
            >
              <Plant stage={stage} color={(HABIT_COLORS[h.color] ?? HABIT_COLORS.violet).fg} />
              <span className="w-full truncate rounded-full bg-surface/85 px-1.5 text-[11px] font-semibold text-fg">{h.emoji} {h.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
