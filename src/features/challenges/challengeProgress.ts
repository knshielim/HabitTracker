import { addDays, diffDays, rangeKeys } from '@/lib/date';
import { getCheckIn, isScheduled, isSuccess } from '@/lib/habits/schedule';
import type { Challenge, CheckInMap, DateKey, Habit } from '@/lib/types';

export type NodeState = 'done' | 'missed' | 'rest' | 'today' | 'upcoming';

export interface ChallengeNode {
  date: DateKey;
  /** 1-based index among scheduled days. */
  index: number;
  state: NodeState;
}

export interface ChallengeProgress {
  nodes: ChallengeNode[];
  endDate: DateKey;
  /** Calendar day of the challenge (1…length), clamped. */
  day: number;
  /** Days that count (done + rest/frozen). */
  counted: number;
  done: number;
  missed: number;
  rest: number;
  total: number;
  percent: number;
}

export const CHALLENGE_LENGTHS: {
  length: Challenge['length'];
  name: string;
  blurb: string;
  emoji: string;
}[] = [
  { length: 7, name: 'Spark 7', blurb: 'A gentle first week to light the fuse.', emoji: '✨' },
  { length: 21, name: 'Momentum 21', blurb: 'Three weeks to find your rhythm.', emoji: '🌀' },
  { length: 30, name: 'Transform 30', blurb: 'A full month of steady progress.', emoji: '🦋' },
  {
    length: 66,
    name: 'Lifestyle 66',
    blurb: 'The average time it takes a habit to stick.',
    emoji: '🌳',
  },
];

export const challengeName = (length: Challenge['length']) =>
  CHALLENGE_LENGTHS.find((x) => x.length === length)?.name ?? `${length}-day challenge`;

export function challengeProgress(
  c: Challenge,
  h: Habit,
  map: CheckInMap,
  today: DateKey,
): ChallengeProgress {
  const endDate = addDays(c.startDate, c.length - 1);
  // A challenge's days are its own window — the habit's lifetime start shouldn't hide nodes.
  const sched = { ...h, startDate: h.startDate < c.startDate ? h.startDate : c.startDate };
  const days = rangeKeys(c.startDate, endDate).filter((d) => isScheduled(sched, d));
  let done = 0;
  let missed = 0;
  let rest = 0;
  const nodes = days.map<ChallengeNode>((date, i) => {
    const ci = getCheckIn(map, h.id, date);
    let state: NodeState;
    if (isSuccess(h, ci)) state = 'done';
    else if (ci?.skipped || ci?.frozen) state = 'rest';
    else if (date === today) state = 'today';
    else if (date < today) state = 'missed';
    else state = 'upcoming';
    if (state === 'done') done++;
    if (state === 'missed') missed++;
    if (state === 'rest') rest++;
    return { date, index: i + 1, state };
  });
  const total = nodes.length;
  const counted = done + rest;
  const day = Math.max(1, Math.min(c.length, diffDays(c.startDate, today) + 1));
  return {
    nodes,
    endDate,
    day,
    counted,
    done,
    missed,
    rest,
    total,
    percent: total ? Math.round((counted / total) * 100) : 0,
  };
}
