import type { GameContext } from './context';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'legendary';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  emoji: string;
  /** Badge colour from the garden palette (fern, moss, marigold, terracotta, petal, lavender, pond, eucalyptus). */
  color: string;
  tier: AchievementTier;
  xp: number;
  /** Returns [current, target]. Unlocked when current >= target. */
  progress: (c: GameContext) => [number, number];
  secret?: boolean;
}

const a = (def: AchievementDef) => def;

export const ACHIEVEMENTS: AchievementDef[] = [
  a({ id: 'first-step', name: 'First Sprout', description: 'Complete your very first habit.', emoji: '🌱', color: '#5aa565', tier: 'bronze', xp: 25, progress: (c) => [c.totalCompletions, 1] }),
  a({ id: 'ten-checks', name: 'Taking Root', description: 'Complete 10 habits.', emoji: '🪴', color: '#3e8f52', tier: 'bronze', xp: 25, progress: (c) => [c.totalCompletions, 10] }),
  a({ id: 'hundred-checks', name: 'Centurion', description: 'Complete 100 habits.', emoji: '💯', color: '#8e7cc3', tier: 'silver', xp: 75, progress: (c) => [c.totalCompletions, 100] }),
  a({ id: 'five-hundred', name: 'Habit Machine', description: 'Complete 500 habits.', emoji: '⚙️', color: '#4a7fb0', tier: 'gold', xp: 150, progress: (c) => [c.totalCompletions, 500] }),
  a({ id: 'thousand', name: 'Grandmaster', description: 'Complete 1,000 habits.', emoji: '👑', color: '#e9a23b', tier: 'legendary', xp: 300, progress: (c) => [c.totalCompletions, 1000] }),
  a({ id: 'streak-3', name: 'Strong Start', description: 'Reach a 3-day streak on any habit.', emoji: '🏁', color: '#d97a45', tier: 'bronze', xp: 25, progress: (c) => [c.bestHabitStreak, 3] }),
  a({ id: 'streak-7', name: 'On Fire', description: 'Reach a 7-day streak on any habit.', emoji: '🔥', color: '#d97a45', tier: 'bronze', xp: 50, progress: (c) => [c.bestHabitStreak, 7] }),
  a({ id: 'streak-30', name: 'Unstoppable', description: 'Reach a 30-day streak on any habit.', emoji: '⚡', color: '#dcae3a', tier: 'silver', xp: 120, progress: (c) => [c.bestHabitStreak, 30] }),
  a({ id: 'streak-100', name: 'Triple Digits', description: 'Reach a 100-day streak on any habit.', emoji: '🏆', color: '#e9a23b', tier: 'gold', xp: 250, progress: (c) => [c.bestHabitStreak, 100] }),
  a({ id: 'streak-365', name: 'Evergreen', description: 'Keep a habit going for 365 days.', emoji: '🌲', color: '#2d7547', tier: 'legendary', xp: 500, progress: (c) => [c.bestHabitStreak, 365] }),
  a({ id: 'show-up-14', name: 'Showing Up', description: 'Check in at least once a day for 14 days.', emoji: '📆', color: '#3f8fb5', tier: 'silver', xp: 80, progress: (c) => [c.bestGlobalStreak, 14] }),
  a({ id: 'perfect-day', name: 'Clean Sweep', description: 'Complete every habit due in a day.', emoji: '✨', color: '#a070b8', tier: 'bronze', xp: 30, progress: (c) => [c.perfectDays, 1] }),
  a({ id: 'perfect-week', name: 'Perfect Week', description: 'Seven perfect days in one week.', emoji: '🌈', color: '#d96c9a', tier: 'gold', xp: 150, progress: (c) => [c.perfectWeeks, 1] }),
  a({ id: 'early-bird', name: 'Early Bird', description: 'Check in before 8 AM ten times.', emoji: '🐦', color: '#e9a23b', tier: 'silver', xp: 60, progress: (c) => [c.earlyCheckIns, 10] }),
  a({ id: 'night-owl', name: 'Night Owl', description: 'Check in after 10 PM ten times.', emoji: '🦉', color: '#7466b8', tier: 'silver', xp: 60, progress: (c) => [c.lateCheckIns, 10] }),
  a({ id: 'comeback', name: 'Comeback Kid', description: 'Return after 3+ days away. Fresh starts count!', emoji: '🔄', color: '#3e9a8a', tier: 'bronze', xp: 40, progress: (c) => [c.comebacks, 1] }),
  a({ id: 'hydrated', name: 'Hydration Hero', description: 'Hit your water goal on 14 days.', emoji: '💧', color: '#3f8fb5', tier: 'silver', xp: 60, progress: (c) => [c.hydrationDays, 14] }),
  a({ id: 'bookworm', name: 'Bookworm', description: 'Complete 30 learning habits.', emoji: '📖', color: '#8e7cc3', tier: 'silver', xp: 80, progress: (c) => [c.completionsByCategory.learning ?? 0, 30] }),
  a({ id: 'zen', name: 'Zen Mode', description: 'Complete 30 mindfulness habits.', emoji: '🧘', color: '#3e9a8a', tier: 'silver', xp: 80, progress: (c) => [c.completionsByCategory.mindfulness ?? 0, 30] }),
  a({ id: 'athlete', name: 'Athlete', description: 'Complete 30 fitness habits.', emoji: '🏋️', color: '#d97a45', tier: 'silver', xp: 80, progress: (c) => [c.completionsByCategory.fitness ?? 0, 30] }),
  a({ id: 'collector', name: 'Well-Rounded', description: 'Have habits in 4 different categories.', emoji: '🎨', color: '#d96c9a', tier: 'bronze', xp: 40, progress: (c) => [c.categoriesUsed, 4] }),
  a({ id: 'architect', name: 'Architect', description: 'Create 5 habits.', emoji: '🏗️', color: '#4a7fb0', tier: 'bronze', xp: 30, progress: (c) => [c.habitCount, 5] }),
  a({ id: 'storyteller', name: 'Storyteller', description: 'Add 10 notes to your check-ins.', emoji: '📝', color: '#e9a23b', tier: 'bronze', xp: 40, progress: (c) => [c.notes, 10] }),
  a({ id: 'self-aware', name: 'Self-Aware', description: 'Log your mood 14 times.', emoji: '🙂', color: '#5aa565', tier: 'bronze', xp: 40, progress: (c) => [c.moods, 14] }),
  a({ id: 'reflective', name: 'Reflective', description: 'Complete 4 weekly reviews.', emoji: '🪞', color: '#a070b8', tier: 'silver', xp: 80, progress: (c) => [c.weeklyReviews, 4] }),
  a({ id: 'focus-60', name: 'In the Zone', description: 'Log 60 minutes with the focus timer.', emoji: '⏱️', color: '#cf5a48', tier: 'bronze', xp: 40, progress: (c) => [c.focusMinutes, 60] }),
  a({ id: 'focus-600', name: 'Flow State', description: 'Log 10 hours with the focus timer.', emoji: '🌊', color: '#3f8fb5', tier: 'gold', xp: 150, progress: (c) => [c.focusMinutes, 600] }),
  a({ id: 'challenger', name: 'Challenger', description: 'Finish a challenge.', emoji: '🎖️', color: '#dcae3a', tier: 'silver', xp: 100, progress: (c) => [c.challengesCompleted, 1] }),
  a({ id: 'routine', name: 'Creature of Habit', description: 'Build your first routine.', emoji: '🧩', color: '#8aa83a', tier: 'bronze', xp: 30, progress: (c) => [c.routines, 1] }),
  a({ id: 'iceberg', name: 'Cool Under Pressure', description: 'Have a streak freeze save the day.', emoji: '🧊', color: '#6aaed0', tier: 'bronze', xp: 30, progress: (c) => [c.freezesUsed, 1] }),
  a({ id: 'rest', name: 'Rest Is Productive', description: 'Take 3 planned rest days.', emoji: '😴', color: '#a993d6', tier: 'bronze', xp: 20, progress: (c) => [c.restDays, 3] }),
  a({ id: 'resist', name: 'Iron Will', description: 'Stay on track with a quit habit for 21 days.', emoji: '🛡️', color: '#7a7466', tier: 'gold', xp: 120, progress: (c) => [c.quitBest, 21] }),
];

export const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((x) => [x.id, x]));

export interface AchievementStatus {
  def: AchievementDef;
  current: number;
  target: number;
  ratio: number;
  unlocked: boolean;
}

export function evaluateAchievements(ctx: GameContext): AchievementStatus[] {
  return ACHIEVEMENTS.map((def) => {
    const [cur, target] = def.progress(ctx);
    const current = Math.min(cur, target);
    return { def, current, target, ratio: target ? current / target : 0, unlocked: cur >= target };
  });
}

/** Nearest locked achievements by completion ratio — used for "almost there" nudges. */
export function nextAchievements(statuses: AchievementStatus[], n = 3) {
  return statuses
    .filter((s) => !s.unlocked && s.current > 0)
    .sort((x, y) => y.ratio - x.ratio)
    .slice(0, n);
}
