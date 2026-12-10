import { generateDemoData } from '@/data/demo';
import { emptyProfileData } from '@/lib/defaults';
import { ACHIEVEMENTS, evaluateAchievements, nextAchievements } from './achievements';
import { companionMood, companionStage, companionWilt } from './companion';
import { buildContext } from './context';
import { computeXp, levelFromXp, levelTitle, xpForLevel } from './xp';
import { ci, mapOf } from '@/test/factories';

const TODAY = '2024-06-10';

describe('achievements', () => {
  it('defines at least 25 unique achievements', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(25);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });
  it('nothing is unlocked for an empty profile', () => {
    const st = evaluateAchievements(buildContext(emptyProfileData(), TODAY));
    expect(st.every((s) => !s.unlocked)).toBe(true);
    expect(nextAchievements(st)).toEqual([]);
  });
  it('demo data unlocks a healthy mix and leaves some locked', () => {
    const data = generateDemoData(TODAY);
    const st = evaluateAchievements(buildContext(data, TODAY));
    const unlocked = st.filter((s) => s.unlocked).length;
    expect(unlocked).toBeGreaterThan(8);
    expect(unlocked).toBeLessThan(ACHIEVEMENTS.length);
    expect(nextAchievements(st, 3).length).toBeGreaterThan(0);
  });
});

describe('xp & levels', () => {
  it('maps xp to levels', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(300);
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(350)).toMatchObject({ level: 3, into: 50, needed: 300 });
    expect(levelTitle(1)).toBe('Seedling');
    expect(levelTitle(99)).toBe('Evergreen');
  });
  it('derives xp from activity and achievements', () => {
    const data = generateDemoData(TODAY);
    const ctx = buildContext(data, TODAY);
    const base = computeXp(ctx, []);
    expect(base).toBeGreaterThan(ctx.totalCompletions * 10 - 1);
    expect(computeXp(ctx, ['first-step'])).toBe(base + 25);
  });
});

describe('companion', () => {
  it('grows with level', () => {
    expect(companionStage(1)).toBe(0);
    expect(companionStage(2)).toBe(1);
    expect(companionStage(4)).toBe(2);
    expect(companionStage(7)).toBe(3);
    expect(companionStage(12)).toBe(4);
    expect(companionStage(20)).toBe(5);
  });
  it('wilts with inactivity but never below zero', () => {
    expect(companionWilt({}, TODAY).wilt).toBe(0);
    expect(companionWilt(mapOf(ci('a', '2024-06-09')), TODAY).wilt).toBe(0);
    expect(companionWilt(mapOf(ci('a', '2024-06-07')), TODAY).wilt).toBe(0.35);
    expect(companionWilt(mapOf(ci('a', '2024-05-01')), TODAY).wilt).toBe(1);
  });
  it('describes its mood', () => {
    expect(companionMood(1, 0)).toMatch(/droopy/);
    expect(companionMood(0.35, 0)).toMatch(/misses/);
    expect(companionMood(0, 60, 1)).toMatch(/small step/);
    expect(companionMood(0, 100, 1)).toMatch(/glowing/);
    expect(companionMood(0, 100)).toMatch(/glowing/);
    expect(companionMood(0, 60)).toMatch(/sunshine/);
    expect(companionMood(0, 0)).toMatch(/ready/);
  });
});
