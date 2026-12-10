import { act } from '@testing-library/react';
import { useStore, selectActive } from './store';
import { migrate, SCHEMA_VERSION } from './migrations';
import { profileDataSchema, rootStateSchema } from '@/lib/schemas';
import { generateDemoData } from '@/data/demo';
import { ciKey } from '@/lib/habits/schedule';

const D = '2024-06-10';
const s = () => useStore.getState();
const data = () => selectActive(useStore.getState());

beforeEach(() => act(() => s().resetEverything()));

describe('store: habits', () => {
  it('adds, updates, reorders, deletes and restores a habit', () => {
    const id = s().addHabit({ name: 'Read', emoji: '📚', color: 'violet', category: 'learning', type: 'boolean', schedule: { kind: 'daily' }, timeOfDay: 'evening', reminders: [], startDate: '2024-06-01' });
    const id2 = s().addFromTemplate('water', '2024-06-01')!;
    expect(data().habits.map((h) => h.id)).toEqual([id, id2]);
    s().updateHabit(id, { name: 'Read 20 pages' });
    expect(data().habits[0].name).toBe('Read 20 pages');
    s().reorderHabits([id2, id]);
    expect(data().habits[0].id).toBe(id2);

    s().toggleCheckIn(id, D);
    s().saveRoutine({ name: 'Eve', emoji: '🌙', habitIds: [id, id2], timeOfDay: 'evening' });
    const snap = s().deleteHabit(id)!;
    expect(data().habits).toHaveLength(1);
    expect(data().checkIns[ciKey(id, D)]).toBeUndefined();
    expect(data().routines[0].habitIds).toEqual([id2]);
    s().restoreHabit(snap);
    expect(data().habits).toHaveLength(2);
    expect(data().checkIns[ciKey(id, D)]?.completed).toBe(true);
    expect(data().routines[0].habitIds).toContain(id);
    expect(s().deleteHabit('nope')).toBeNull();
    expect(s().addFromTemplate('nope')).toBeNull();
  });
});

describe('store: check-ins', () => {
  let id: string;
  beforeEach(() => {
    id = s().addHabit({ name: 'Water', emoji: '💧', color: 'sky', category: 'health', type: 'count', target: 8, unit: 'glasses', step: 1, schedule: { kind: 'daily' }, timeOfDay: 'anytime', reminders: [], startDate: '2024-06-01' });
  });
  it('toggles, increments, skips and restores', () => {
    const { prev, next } = s().toggleCheckIn(id, D);
    expect(prev).toBeUndefined();
    expect(next).toMatchObject({ completed: true, value: 8 });
    s().toggleCheckIn(id, D);
    expect(data().checkIns[ciKey(id, D)]).toBeUndefined();

    s().addValue(id, D, 3);
    expect(data().checkIns[ciKey(id, D)]).toMatchObject({ value: 3, completed: false });
    s().addValue(id, D, 5);
    expect(data().checkIns[ciKey(id, D)]).toMatchObject({ value: 8, completed: true });
    s().addValue(id, D, -8);
    expect(data().checkIns[ciKey(id, D)]).toBeUndefined();

    const r = s().skipDay(id, D);
    expect(r.next?.skipped).toBe(true);
    s().restoreCheckIn(id, D, r.prev);
    expect(data().checkIns[ciKey(id, D)]).toBeUndefined();
    s().logSlip(id, D);
    expect(data().checkIns[ciKey(id, D)]).toMatchObject({ completed: false, value: 1 });
  });
  it('logs a tiny version that counts, survives small steps and clears on a full check', () => {
    s().addValue(id, D, 2);
    const { next } = s().logTiny(id, D);
    expect(next).toMatchObject({ completed: true, tiny: true, value: 2 });
    s().addValue(id, D, 1);
    expect(data().checkIns[ciKey(id, D)]).toMatchObject({ completed: true, tiny: true, value: 3 });
    s().addValue(id, D, 5);
    expect(data().checkIns[ciKey(id, D)]).toMatchObject({ completed: true, tiny: false, value: 8 });
    s().toggleCheckIn(id, D);
    expect(data().checkIns[ciKey(id, D)]).toBeUndefined();
    s().logTiny(id, D);
    s().skipDay(id, D);
    expect(data().checkIns[ciKey(id, D)]).toMatchObject({ skipped: true, tiny: false, completed: false });
  });
  it('keeps notes when un-completing', () => {
    s().setCheckIn(id, D, { note: 'hello', mood: 4 });
    s().toggleCheckIn(id, D);
    s().toggleCheckIn(id, D);
    expect(data().checkIns[ciKey(id, D)]).toMatchObject({ note: 'hello', completed: false });
    s().setCheckIn(id, D, null);
    expect(data().checkIns[ciKey(id, D)]).toBeUndefined();
  });
  it('awards a freeze token at a 7-day streak', () => {
    for (let i = 1; i <= 7; i++) s().toggleCheckIn(id, `2024-06-0${i}`);
    expect(data().profile.freezeTokens).toBe(1);
    s().toggleCheckIn(id, '2024-06-07');
    s().toggleCheckIn(id, '2024-06-07');
    expect(data().profile.freezeTokens).toBe(1);
  });
  it('logs focus minutes into the check-in', () => {
    s().logFocus(id, 5, D);
    s().logFocus(id, 0, D);
    expect(data().focusSessions).toHaveLength(1);
    expect(data().checkIns[ciKey(id, D)].value).toBe(5);
  });
  it('runs daily maintenance once per day and spends tokens', () => {
    for (let i = 1; i <= 8; i++) s().toggleCheckIn(id, `2024-06-0${i}`);
    const saved = s().runDailyMaintenance(D);
    expect(saved).toHaveLength(1);
    expect(data().checkIns[ciKey(id, '2024-06-09')].frozen).toBe(true);
    expect(data().profile.freezeTokens).toBe(0);
    expect(s().runDailyMaintenance(D)).toEqual([]);
  });
});

describe('store: breaks (bulk rest days)', () => {
  it('rests many days at once, comes back early, and undoes both', () => {
    const id = s().addHabit({ name: 'Run', emoji: '🏃', color: 'orange', category: 'fitness', type: 'boolean', schedule: { kind: 'daily' }, timeOfDay: 'morning', reminders: [], startDate: '2024-06-01' });
    s().toggleCheckIn(id, '2024-06-11');
    s().setCheckIn(id, '2024-06-12', { note: 'feeling rough' });
    const slots = ['2024-06-10', '2024-06-12'].map((date) => ({ habitId: id, date }));
    const undo = s().setRestDays(slots, true);
    expect(data().checkIns[ciKey(id, '2024-06-10')]).toMatchObject({ skipped: true, completed: false });
    expect(data().checkIns[ciKey(id, '2024-06-12')]).toMatchObject({ skipped: true, note: 'feeling rough' });
    expect(data().checkIns[ciKey(id, '2024-06-11')].completed).toBe(true);

    s().setRestDays(slots, false);
    expect(data().checkIns[ciKey(id, '2024-06-10')]).toBeUndefined();
    expect(data().checkIns[ciKey(id, '2024-06-12')]).toMatchObject({ skipped: false, note: 'feeling rough' });

    s().restoreCheckIns(undo);
    expect(data().checkIns[ciKey(id, '2024-06-10')]).toBeUndefined();
    expect(data().checkIns[ciKey(id, '2024-06-12')].skipped).toBeFalsy();
  });
});

describe('store: routines, journal, challenges, day logs', () => {
  it('completes a routine in one tap', () => {
    const a = s().addFromTemplate('water', '2024-06-01')!;
    const b = s().addFromTemplate('meditate', '2024-06-01')!;
    const r = s().saveRoutine({ name: 'Morning', emoji: '🌅', habitIds: [a, b], timeOfDay: 'morning' });
    const prevs = s().completeRoutine(r, D);
    expect(prevs).toHaveLength(2);
    expect(data().checkIns[ciKey(a, D)].completed).toBe(true);
    expect(s().completeRoutine(r, D)).toHaveLength(0);
    s().saveRoutine({ id: r, name: 'AM', emoji: '🌅', habitIds: [a], timeOfDay: 'morning' });
    expect(data().routines[0].name).toBe('AM');
    const del = s().deleteRoutine(r)!;
    expect(data().routines).toHaveLength(0);
    s().restoreRoutine(del);
    expect(data().routines).toHaveLength(1);
  });
  it('manages journal entries', () => {
    const id = s().addJournal({ date: D, type: 'daily', content: 'Hi' });
    s().updateJournal(id, { content: 'Hello' });
    expect(data().journal[0].content).toBe('Hello');
    const e = s().deleteJournal(id)!;
    expect(data().journal).toHaveLength(0);
    s().restoreJournal(e);
    expect(data().journal).toHaveLength(1);
  });
  it('completes a challenge once every scheduled day is done', () => {
    const h = s().addFromTemplate('read', '2024-06-01')!;
    const c = s().startChallenge(h, 7, '2024-06-01');
    for (let i = 1; i <= 6; i++) s().toggleCheckIn(h, `2024-06-0${i}`);
    expect(s().syncChallenges(D)).toHaveLength(0);
    s().toggleCheckIn(h, '2024-06-07');
    expect(s().syncChallenges(D).map((x) => x.id)).toEqual([c]);
    expect(data().challenges[0].status).toBe('completed');
    const c2 = s().startChallenge(h, 30, D);
    s().abandonChallenge(c2);
    expect(data().challenges[1].status).toBe('abandoned');
  });
  it('sets and clears day logs', () => {
    s().setDayLog(D, { mood: 4 });
    expect(data().dayLogs[D].mood).toBe(4);
    s().setDayLog(D, { mood: undefined });
    expect(data().dayLogs[D]).toBeUndefined();
  });
  it('syncs achievements', () => {
    const h = s().addFromTemplate('read', '2024-06-01')!;
    expect(s().syncAchievements(D)).toEqual([]);
    s().toggleCheckIn(h, D);
    expect(s().syncAchievements(D).map((a) => a.id)).toContain('first-step');
    expect(s().syncAchievements(D)).toEqual([]);
  });
});

describe('store: profiles & data', () => {
  it('onboards with templates or demo data', () => {
    s().completeOnboarding({ name: 'Keisha', templateIds: ['water', 'read'], weekStart: 0, accent: 'leaf' });
    expect(data().profile).toMatchObject({ name: 'Keisha', onboarded: true });
    expect(data().profile.settings).toMatchObject({ weekStart: 0, accent: 'leaf' });
    expect(data().habits).toHaveLength(2);
    s().completeOnboarding({ name: 'Keisha', demo: true });
    expect(data().habits.length).toBeGreaterThan(4);
    expect(data().profile.name).toBe('Keisha');
  });
  it('supports multiple local profiles', () => {
    const first = s().activeProfileId;
    const second = s().addProfile('Sam');
    expect(s().activeProfileId).toBe(second);
    expect(data().profile.name).toBe('Sam');
    s().switchProfile(first);
    expect(s().activeProfileId).toBe(first);
    s().deleteProfile(second);
    expect(Object.keys(s().profiles)).toEqual([first]);
    s().deleteProfile(first); // can't delete the last one
    expect(Object.keys(s().profiles)).toEqual([first]);
  });
  it('clears the active profile but keeps settings', () => {
    s().updateSettings({ accent: 'rose' });
    s().loadDemo('K');
    s().clearActiveProfile();
    expect(data().habits).toHaveLength(0);
    expect(data().profile.settings.accent).toBe('rose');
  });
  it('round-trips through export/import validation', () => {
    s().loadDemo('Keisha');
    const root = JSON.parse(JSON.stringify({ activeProfileId: s().activeProfileId, profiles: s().profiles }));
    expect(rootStateSchema.safeParse(root).success).toBe(true);
    s().resetEverything();
    s().importState(root);
    expect(data().habits.length).toBeGreaterThan(4);
  });
  it('updates profile fields', () => {
    s().updateProfile({ companionName: 'Fern' });
    expect(data().profile.companionName).toBe('Fern');
  });
});

describe('migrations', () => {
  it('upgrades a v0 single-profile shape without losing data', () => {
    const legacy = generateDemoData(D);
    const v0 = { ...legacy } as Record<string, unknown>;
    delete v0.focusSessions;
    const p = { ...(v0.profile as object) } as Record<string, unknown>;
    delete p.freezeAwards;
    p.settings = { theme: 'dark' };
    v0.profile = p;
    const out = migrate(v0, 0);
    const prof = out.profiles[out.activeProfileId];
    expect(prof.habits).toHaveLength(legacy.habits.length);
    expect(Object.keys(prof.checkIns)).toHaveLength(Object.keys(legacy.checkIns).length);
    expect(prof.profile.settings.theme).toBe('dark');
    expect(prof.profile.settings.ai.enabled).toBe(false);
    expect(prof.focusSessions).toEqual([]);
    expect(profileDataSchema.safeParse(prof).success).toBe(true);
  });
  it('moves the old default accent to Fern but keeps deliberate choices (v2 → v3)', () => {
    const mk = (accent: string) => ({ profile: { settings: { accent, theme: 'light' } } });
    const v2 = { activeProfileId: 'a', profiles: { a: mk('iris'), b: mk('leaf'), c: mk('ocean') } };
    const out = migrate(v2, 2) as unknown as { profiles: Record<string, { profile: { settings: { accent: string; theme: string } } }> };
    expect(out.profiles.a.profile.settings.accent).toBe('fern');
    expect(out.profiles.b.profile.settings.accent).toBe('fern');
    expect(out.profiles.c.profile.settings.accent).toBe('ocean');
    expect(out.profiles.a.profile.settings.theme).toBe('light');
  });
  it('is a no-op at the current version and tolerates garbage', () => {
    const root = { activeProfileId: 'x', profiles: {} };
    expect(migrate(root, SCHEMA_VERSION)).toBe(root);
    expect(migrate(null, 0)).toHaveProperty('profiles');
  });
});
