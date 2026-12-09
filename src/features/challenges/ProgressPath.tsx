import { useReducedMotion } from 'framer-motion';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { HABIT_COLORS } from '@/lib/colors';
import { formatDate } from '@/lib/date';
import type { HabitColor } from '@/lib/types';
import { plural } from '@/lib/utils';
import type { ChallengeProgress, NodeState } from './challengeProgress';

const CELL = 46;
const ROW = 54;
const PAD = 26;
const R = 14;

const STATE_LABEL: Record<NodeState, string> = {
  done: 'Done',
  missed: 'Missed',
  rest: 'Rest or freeze (counts)',
  today: 'Today',
  upcoming: 'Upcoming',
};

function perRowFor(total: number, wide: boolean) {
  if (total <= 7) return Math.max(1, total);
  if (!wide) return total % 6 === 0 || total > 21 ? 6 : 7;
  if (total % 11 === 0) return 11;
  if (total % 10 === 0) return 10;
  return 7;
}

/** A winding trail of day nodes, snaking left→right then right→left, ending at a 🏁. */
export function ProgressPath({
  progress,
  color,
  habitName,
}: {
  progress: ChallengeProgress;
  color: HabitColor;
  habitName: string;
}) {
  const wide = useMediaQuery('(min-width: 768px)');
  const reduce = useReducedMotion();
  const { nodes } = progress;
  const count = nodes.length + 1; // + finish flag
  const perRow = perRowFor(nodes.length, wide);
  const rows = Math.ceil(count / perRow);
  const width = perRow * CELL + PAD * 2;
  const height = rows * ROW + 8;
  const c = HABIT_COLORS[color] ?? HABIT_COLORS.violet;

  const pos = (i: number) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const x = PAD + (row % 2 === 0 ? col : perRow - 1 - col) * CELL + CELL / 2;
    const y = 4 + row * ROW + ROW / 2;
    return { x, y, row };
  };

  let d = '';
  for (let i = 0; i < count; i++) {
    const p = pos(i);
    if (i === 0) {
      d += `M${p.x} ${p.y}`;
      continue;
    }
    const prev = pos(i - 1);
    if (prev.row === p.row) d += ` L${p.x} ${p.y}`;
    else {
      const dir = prev.row % 2 === 0 ? 1 : -1;
      const bulge = CELL * 0.75 * dir;
      d += ` C${prev.x + bulge} ${prev.y} ${p.x + bulge} ${p.y} ${p.x} ${p.y}`;
    }
  }

  const summary = `${habitName}: ${progress.done} done, ${progress.rest} rest, ${progress.missed} missed, ${plural(progress.total - progress.done - progress.rest - progress.missed, 'day')} to go`;

  return (
    <div
      className="[--c:var(--c-light)] dark:[--c:var(--c-dark)]"
      style={{ ['--c-light' as string]: c.fg, ['--c-dark' as string]: c.darkFg }}
    >
      <div role="img" aria-label={summary} className="mx-auto w-full" style={{ maxWidth: width }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full overflow-visible"
          aria-hidden
        >
          <path
            d={d}
            fill="none"
            stroke="rgb(var(--surface-3))"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {nodes.map((n, i) => {
            const p = pos(i);
            return (
              <g key={n.date} transform={`translate(${p.x} ${p.y})`}>
                <title>{`Day ${n.index} · ${formatDate(n.date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${STATE_LABEL[n.state]}`}</title>
                {n.state === 'done' && (
                  <>
                    <circle r={R} fill="var(--c)" />
                    <path
                      d="M-5.5 0.5 -1.5 4.5 6 -4"
                      fill="none"
                      stroke="white"
                      strokeWidth={2.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}
                {n.state === 'missed' && (
                  <>
                    <circle
                      r={R}
                      fill="rgb(var(--surface-2))"
                      stroke="rgb(var(--border))"
                      strokeWidth={2}
                    />
                    <path
                      d="M-4 -4 4 4M4 -4 -4 4"
                      stroke="rgb(var(--fg-subtle))"
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  </>
                )}
                {n.state === 'rest' && (
                  <>
                    <circle
                      r={R}
                      fill="rgb(var(--surface))"
                      stroke="var(--c)"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                    <path d="M-5 0h10" stroke="var(--c)" strokeWidth={2.2} strokeLinecap="round" />
                  </>
                )}
                {n.state === 'today' && (
                  <>
                    <circle
                      r={R + 5}
                      fill="none"
                      stroke="var(--c)"
                      strokeWidth={2}
                      opacity={0.5}
                      className={reduce ? undefined : 'motion-safe:animate-pulse'}
                    />
                    <circle r={R} fill="rgb(var(--surface))" stroke="var(--c)" strokeWidth={3} />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={11}
                      fontWeight={700}
                      fill="rgb(var(--fg))"
                    >
                      {n.index}
                    </text>
                  </>
                )}
                {n.state === 'upcoming' && (
                  <>
                    <circle
                      r={R}
                      fill="rgb(var(--surface))"
                      stroke="rgb(var(--border))"
                      strokeWidth={2}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={10}
                      fontWeight={600}
                      fill="rgb(var(--fg-subtle))"
                    >
                      {n.index}
                    </text>
                  </>
                )}
              </g>
            );
          })}
          {(() => {
            const p = pos(nodes.length);
            return (
              <g transform={`translate(${p.x} ${p.y})`}>
                <title>Finish line</title>
                <circle
                  r={R + 2}
                  fill="rgb(var(--surface-2))"
                  stroke="rgb(var(--border))"
                  strokeWidth={2}
                />
                <text textAnchor="middle" dominantBaseline="central" fontSize={16}>
                  🏁
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}

export function PathLegend() {
  const item = 'inline-flex items-center gap-1.5';
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-fg-muted" aria-label="Legend">
      <li className={item}>
        <svg viewBox="-8 -8 16 16" className="size-3.5" aria-hidden>
          <circle r={7} fill="rgb(var(--primary))" />
        </svg>
        Done
      </li>
      <li className={item}>
        <svg viewBox="-8 -8 16 16" className="size-3.5" aria-hidden>
          <circle
            r={7}
            fill="none"
            stroke="rgb(var(--primary))"
            strokeWidth={1.5}
            strokeDasharray="3 2"
          />
        </svg>
        Rest / freeze
      </li>
      <li className={item}>
        <svg viewBox="-8 -8 16 16" className="size-3.5" aria-hidden>
          <circle r={7} fill="rgb(var(--surface-2))" stroke="rgb(var(--border))" />
          <path d="M-3 -3 3 3M3 -3 -3 3" stroke="rgb(var(--fg-subtle))" strokeWidth={1.5} />
        </svg>
        Missed
      </li>
      <li className={item}>
        <svg viewBox="-8 -8 16 16" className="size-3.5" aria-hidden>
          <circle r={6} fill="none" stroke="rgb(var(--primary))" strokeWidth={2.5} />
        </svg>
        Today
      </li>
      <li className={item}>
        <svg viewBox="-8 -8 16 16" className="size-3.5" aria-hidden>
          <circle r={7} fill="none" stroke="rgb(var(--fg-subtle))" strokeWidth={1.5} />
        </svg>
        Upcoming
      </li>
    </ul>
  );
}
