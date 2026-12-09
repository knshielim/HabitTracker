import type { GameContext } from './context';
import { ACHIEVEMENT_BY_ID } from './achievements';

/**
 * XP is *derived* from data rather than stored, so undo / delete / import can never
 * leave it inconsistent.
 */
export function computeXp(ctx: GameContext, unlockedIds: string[]): number {
  const fromAchievements = unlockedIds.reduce((s, id) => s + (ACHIEVEMENT_BY_ID.get(id)?.xp ?? 0), 0);
  return (
    ctx.totalCompletions * 10 +
    ctx.perfectDays * 15 +
    ctx.notes * 2 +
    ctx.moods * 2 +
    ctx.journalEntries * 10 +
    Math.floor(ctx.focusMinutes / 5) +
    fromAchievements
  );
}

/** Total XP required to *reach* a level. Level 1 = 0 XP; each level needs 100 more than the last. */
export function xpForLevel(level: number): number {
  return 50 * (level - 1) * level;
}

export function levelFromXp(xp: number) {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const floor = xpForLevel(level);
  const ceil = xpForLevel(level + 1);
  return { level, xp, into: xp - floor, needed: ceil - floor, progress: (xp - floor) / (ceil - floor) };
}

const TITLES = ['Seedling', 'Sprout', 'Sapling', 'Bloomer', 'Grower', 'Gardener', 'Cultivator', 'Arborist', 'Forester', 'Grove Keeper', 'Evergreen'];
export function levelTitle(level: number): string {
  return TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 2))];
}
