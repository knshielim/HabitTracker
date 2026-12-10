import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { generateDemoData } from '@/data/demo';
import { TEMPLATES } from '@/data/templates';
import { addDays, rangeKeys, todayKey } from '@/lib/date';
import { createProfile, emptyProfileData, habitFromTemplate } from '@/lib/defaults';
import { evaluateAchievements, ACHIEVEMENT_BY_ID, type AchievementDef } from '@/lib/gamification/achievements';
import { buildContext } from '@/lib/gamification/context';
import { autoApplyFreezes, freezeAwardFor, MAX_FREEZE_TOKENS } from '@/lib/habits/freeze';
import { ciKey, isScheduled, isSuccess } from '@/lib/habits/schedule';
import type {
  Challenge, CheckIn, DateKey, DayLog, Habit, JournalEntry, Profile, ProfileData, Routine, Settings,
} from '@/lib/types';
import { uid } from '@/lib/utils';
import { migrate, SCHEMA_VERSION, type PersistedRoot } from './migrations';
import { idbStorage } from './storage';

export const STORAGE_KEY = 'sprig-state';

export type HabitInput = Omit<Habit, 'id' | 'order' | 'createdAt' | 'updatedAt' | 'status'> & Partial<Pick<Habit, 'status'>>;

export interface StoreState extends PersistedRoot {
  hydrated: boolean;
  storageError: string | null;

  // profile
  updateProfile: (patch: Partial<Profile>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  addProfile: (name: string) => string;
  switchProfile: (id: string) => void;
  renameProfile: (id: string, name: string) => void;
  deleteProfile: (id: string) => void;

  // habits
  addHabit: (input: HabitInput) => string;
  addFromTemplate: (templateId: string, startDate?: DateKey) => string | null;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  deleteHabit: (id: string) => HabitSnapshot | null;
  restoreHabit: (snap: HabitSnapshot) => void;
  reorderHabits: (ids: string[]) => void;

  // check-ins
  setCheckIn: (habitId: string, date: DateKey, patch: Partial<CheckIn> | null) => CheckIn | undefined;
  toggleCheckIn: (habitId: string, date: DateKey) => { prev?: CheckIn; next?: CheckIn };
  addValue: (habitId: string, date: DateKey, delta: number) => { prev?: CheckIn; next?: CheckIn };
  skipDay: (habitId: string, date: DateKey) => { prev?: CheckIn; next?: CheckIn };
  logSlip: (habitId: string, date: DateKey) => { prev?: CheckIn; next?: CheckIn };
  /** Log the habit's tiny version: completed, flagged `tiny`, keeping any value already logged. */
  logTiny: (habitId: string, date: DateKey) => { prev?: CheckIn; next?: CheckIn };
  restoreCheckIn: (habitId: string, date: DateKey, prev: CheckIn | undefined) => void;
  /** Mark many (habit, day) pairs as rest days (true) or clear plain rest days (false). Returns what to restore for undo. */
  setRestDays: (slots: { habitId: string; date: DateKey }[], rest: boolean) => { habitId: string; date: DateKey; prev?: CheckIn }[];
  restoreCheckIns: (items: { habitId: string; date: DateKey; prev?: CheckIn }[]) => void;

  setDayLog: (date: DateKey, patch: Partial<DayLog>) => void;

  // journal
  addJournal: (e: Omit<JournalEntry, 'id' | 'createdAt'>) => string;
  updateJournal: (id: string, patch: Partial<JournalEntry>) => void;
  deleteJournal: (id: string) => JournalEntry | null;
  restoreJournal: (e: JournalEntry) => void;

  // routines
  saveRoutine: (r: Omit<Routine, 'id'> & { id?: string }) => string;
  deleteRoutine: (id: string) => Routine | null;
  restoreRoutine: (r: Routine) => void;
  completeRoutine: (id: string, date: DateKey) => CheckIn[] /* previous values for undo */;

  // challenges
  startChallenge: (habitId: string, length: Challenge['length'], startDate: DateKey) => string;
  abandonChallenge: (id: string) => void;

  // focus
  logFocus: (habitId: string, minutes: number, date: DateKey) => void;

  // system
  runDailyMaintenance: (today: DateKey) => { habit: Habit; streak: number }[];
  syncAchievements: (today: DateKey) => AchievementDef[];
  syncChallenges: (today: DateKey) => Challenge[];
  loadDemo: (name?: string) => void;
  completeOnboarding: (p: { name: string; avatar?: string; weekStart?: 0 | 1; accent?: Settings['accent']; templateIds?: string[]; demo?: boolean }) => void;
  resetEverything: () => void;
  clearActiveProfile: () => void;
  importState: (root: PersistedRoot) => void;
}

export interface HabitSnapshot {
  habit: Habit;
  checkIns: CheckIn[];
  routines: Routine[];
  challenges: Challenge[];
}

function initialRoot(): PersistedRoot {
  const data = emptyProfileData();
  return { activeProfileId: data.profile.id, profiles: { [data.profile.id]: data } };
}

/** Returns the active profile's data for mutation inside an immer producer. */
function active(s: PersistedRoot): ProfileData {
  const p = s.profiles[s.activeProfileId];
  if (p) return p;
  const first = Object.keys(s.profiles)[0];
  if (first) {
    s.activeProfileId = first;
    return s.profiles[first];
  }
  const data = emptyProfileData();
  s.profiles[data.profile.id] = data;
  s.activeProfileId = data.profile.id;
  return data;
}

function getActive(s: PersistedRoot): ProfileData {
  return s.profiles[s.activeProfileId] ?? Object.values(s.profiles)[0];
}

function today(s: PersistedRoot) {
  return todayKey(getActive(s)?.profile.settings.dayRolloverHour ?? 0);
}

export const useStore = create<StoreState>()(
  persist(
    immer((set, get) => {
      /** Award freeze tokens after a successful check-in. */
      const maybeAwardFreeze = (habitId: string, date: DateKey) =>
        set((s) => {
          const d = active(s);
          const h = d.habits.find((x) => x.id === habitId);
          if (!h) return;
          const key = freezeAwardFor(h, d.checkIns, date, d.profile.freezeAwards, d.profile.freezeTokens, d.profile.settings.weekStart);
          if (key) {
            d.profile.freezeAwards.push(key);
            d.profile.freezeTokens = Math.min(MAX_FREEZE_TOKENS, d.profile.freezeTokens + 1);
          }
        });

      const writeCheckIn = (habitId: string, date: DateKey, build: (h: Habit, prev?: CheckIn) => CheckIn | null) => {
        const prev = getActive(get()).checkIns[ciKey(habitId, date)];
        let next: CheckIn | undefined;
        set((s) => {
          const d = active(s);
          const h = d.habits.find((x) => x.id === habitId);
          if (!h) return;
          const res = build(h, prev);
          const k = ciKey(habitId, date);
          if (res) {
            d.checkIns[k] = res;
            next = res;
          } else delete d.checkIns[k];
        });
        const h = getActive(get()).habits.find((x) => x.id === habitId);
        if (h && next && isSuccess(h, next)) maybeAwardFreeze(habitId, date);
        return { prev: prev ? { ...prev } : undefined, next };
      };

      const base = (habitId: string, date: DateKey, prev?: CheckIn): CheckIn =>
        prev ? { ...prev, updatedAt: Date.now() } : { id: uid('c_'), habitId, date, value: 0, completed: false, createdAt: Date.now() };

      return {
        ...initialRoot(),
        hydrated: false,
        storageError: null,

        updateProfile: (patch) => set((s) => void Object.assign(active(s).profile, patch)),
        updateSettings: (patch) => set((s) => void Object.assign(active(s).profile.settings, patch)),
        addProfile: (name) => {
          const data = emptyProfileData(createProfile(name, { onboarded: true }));
          const cur = getActive(get());
          data.profile.settings = { ...cur.profile.settings, ai: { ...cur.profile.settings.ai, apiKey: '' } };
          set((s) => {
            s.profiles[data.profile.id] = data;
            s.activeProfileId = data.profile.id;
          });
          return data.profile.id;
        },
        renameProfile: (id, name) =>
          set((s) => {
            const p = s.profiles[id];
            if (p) p.profile.name = name;
          }),
        switchProfile: (id) => set((s) => void (s.profiles[id] && (s.activeProfileId = id))),
        deleteProfile: (id) =>
          set((s) => {
            if (Object.keys(s.profiles).length <= 1) return;
            delete s.profiles[id];
            if (s.activeProfileId === id) s.activeProfileId = Object.keys(s.profiles)[0];
          }),

        addHabit: (input) => {
          const id = uid('h_');
          set((s) => {
            const d = active(s);
            const now = Date.now();
            const order = d.habits.reduce((m, h) => Math.max(m, h.order), -1) + 1;
            d.habits.push({ status: 'active', ...input, id, order, createdAt: now, updatedAt: now });
          });
          return id;
        },
        addFromTemplate: (templateId, startDate) => {
          const t = TEMPLATES.find((x) => x.id === templateId);
          if (!t) return null;
          const d = getActive(get());
          const h = habitFromTemplate(t, d.habits.length, startDate ?? today(get()));
          set((s) => void active(s).habits.push(h));
          return h.id;
        },
        updateHabit: (id, patch) =>
          set((s) => {
            const h = active(s).habits.find((x) => x.id === id);
            if (h) Object.assign(h, patch, { updatedAt: Date.now() });
          }),
        deleteHabit: (id) => {
          const d = getActive(get());
          const habit = d.habits.find((h) => h.id === id);
          if (!habit) return null;
          const snap: HabitSnapshot = {
            habit: structuredClone(habit),
            checkIns: Object.values(d.checkIns).filter((c) => c.habitId === id).map((c) => ({ ...c })),
            routines: d.routines.filter((r) => r.habitIds.includes(id)).map((r) => structuredClone(r)),
            challenges: d.challenges.filter((c) => c.habitId === id).map((c) => ({ ...c })),
          };
          set((s) => {
            const a = active(s);
            a.habits = a.habits.filter((h) => h.id !== id);
            for (const k of Object.keys(a.checkIns)) if (a.checkIns[k].habitId === id) delete a.checkIns[k];
            for (const r of a.routines) r.habitIds = r.habitIds.filter((x) => x !== id);
            a.challenges = a.challenges.filter((c) => c.habitId !== id);
          });
          return snap;
        },
        restoreHabit: (snap) =>
          set((s) => {
            const a = active(s);
            if (!a.habits.some((h) => h.id === snap.habit.id)) a.habits.push(snap.habit);
            a.habits.sort((x, y) => x.order - y.order);
            for (const c of snap.checkIns) a.checkIns[ciKey(c.habitId, c.date)] = c;
            for (const r of snap.routines) {
              const cur = a.routines.find((x) => x.id === r.id);
              if (cur) cur.habitIds = r.habitIds;
              else a.routines.push(r);
            }
            for (const c of snap.challenges) if (!a.challenges.some((x) => x.id === c.id)) a.challenges.push(c);
          }),
        reorderHabits: (ids) =>
          set((s) => {
            const a = active(s);
            ids.forEach((id, i) => {
              const h = a.habits.find((x) => x.id === id);
              if (h) h.order = i;
            });
            a.habits.sort((x, y) => x.order - y.order);
          }),

        setCheckIn: (habitId, date, patch) =>
          writeCheckIn(habitId, date, (_h, prev) => (patch === null ? null : { ...base(habitId, date, prev), ...patch })).next,
        toggleCheckIn: (habitId, date) =>
          writeCheckIn(habitId, date, (h, prev) => {
            const done = isSuccess(h, prev);
            const c = base(habitId, date, prev);
            if (done) {
              // Un-complete: keep notes/mood, reset value.
              if (!c.note && !c.mood) return null;
              return { ...c, completed: false, value: 0, skipped: false, tiny: false };
            }
            const target = h.type === 'count' || h.type === 'duration' ? h.target ?? 1 : 1;
            return { ...c, completed: true, skipped: false, frozen: false, tiny: false, value: Math.max(c.value, target), createdAt: prev?.completed ? c.createdAt : Date.now() };
          }),
        addValue: (habitId, date, delta) =>
          writeCheckIn(habitId, date, (h, prev) => {
            const c = base(habitId, date, prev);
            const value = Math.max(0, Math.round((c.value + delta) * 100) / 100);
            const target = h.target ?? 1;
            if (value === 0 && !c.note && !c.mood) return null;
            const full = value >= target;
            return { ...c, value, completed: full || !!c.tiny, tiny: full ? false : c.tiny, skipped: false, frozen: false };
          }),
        skipDay: (habitId, date) =>
          writeCheckIn(habitId, date, (_h, prev) => {
            const c = base(habitId, date, prev);
            if (prev?.skipped) return c.note || c.mood ? { ...c, skipped: false } : null;
            return { ...c, skipped: true, completed: false, frozen: false, tiny: false, value: 0 };
          }),
        logSlip: (habitId, date) =>
          writeCheckIn(habitId, date, (_h, prev) => ({ ...base(habitId, date, prev), completed: false, value: 1, skipped: false })),
        logTiny: (habitId, date) =>
          writeCheckIn(habitId, date, (_h, prev) => ({ ...base(habitId, date, prev), completed: true, tiny: true, skipped: false, frozen: false })),
        restoreCheckIn: (habitId, date, prev) =>
          set((s) => {
            const a = active(s);
            const k = ciKey(habitId, date);
            if (prev) a.checkIns[k] = prev;
            else delete a.checkIns[k];
          }),

        setRestDays: (slots, rest) => {
          const a0 = getActive(get());
          const undo = slots.map(({ habitId, date }) => {
            const prev = a0.checkIns[ciKey(habitId, date)];
            return { habitId, date, prev: prev ? { ...prev } : undefined };
          });
          set((s) => {
            const a = active(s);
            for (const { habitId, date } of slots) {
              const k = ciKey(habitId, date);
              const prev = a.checkIns[k];
              if (rest) a.checkIns[k] = { ...base(habitId, date, prev), skipped: true, completed: false, frozen: false, value: 0 };
              else if (prev?.skipped) {
                if (prev.note || prev.mood) a.checkIns[k] = { ...prev, skipped: false, updatedAt: Date.now() };
                else delete a.checkIns[k];
              }
            }
          });
          return undo;
        },
        restoreCheckIns: (items) =>
          set((s) => {
            const a = active(s);
            for (const { habitId, date, prev } of items) {
              const k = ciKey(habitId, date);
              if (prev) a.checkIns[k] = prev;
              else delete a.checkIns[k];
            }
          }),

        setDayLog: (date, patch) =>
          set((s) => {
            const a = active(s);
            const next = { ...(a.dayLogs[date] ?? { date }), ...patch, date };
            if (!next.mood && !next.note) delete a.dayLogs[date];
            else a.dayLogs[date] = next;
          }),

        addJournal: (e) => {
          const id = uid('j_');
          set((s) => {
            const a = active(s);
            a.journal.unshift({ ...e, id, createdAt: Date.now() });
            a.journal.sort((x, y) => (x.date === y.date ? y.createdAt - x.createdAt : x.date < y.date ? 1 : -1));
          });
          return id;
        },
        updateJournal: (id, patch) =>
          set((s) => {
            const j = active(s).journal.find((x) => x.id === id);
            if (j) Object.assign(j, patch);
          }),
        deleteJournal: (id) => {
          const e = getActive(get()).journal.find((j) => j.id === id) ?? null;
          set((s) => {
            const a = active(s);
            a.journal = a.journal.filter((j) => j.id !== id);
          });
          return e ? { ...e } : null;
        },
        restoreJournal: (e) =>
          set((s) => {
            const a = active(s);
            a.journal.push(e);
            a.journal.sort((x, y) => (x.date === y.date ? y.createdAt - x.createdAt : x.date < y.date ? 1 : -1));
          }),

        saveRoutine: (r) => {
          const id = r.id ?? uid('r_');
          set((s) => {
            const a = active(s);
            const cur = a.routines.find((x) => x.id === id);
            if (cur) Object.assign(cur, r, { id });
            else a.routines.push({ ...r, id });
          });
          return id;
        },
        deleteRoutine: (id) => {
          const r = getActive(get()).routines.find((x) => x.id === id) ?? null;
          set((s) => {
            const a = active(s);
            a.routines = a.routines.filter((x) => x.id !== id);
          });
          return r ? structuredClone(r) : null;
        },
        restoreRoutine: (r) => set((s) => void active(s).routines.push(r)),
        completeRoutine: (id, date) => {
          const d = getActive(get());
          const r = d.routines.find((x) => x.id === id);
          if (!r) return [];
          const prevs: CheckIn[] = [];
          for (const hid of r.habitIds) {
            const h = d.habits.find((x) => x.id === hid);
            if (!h || h.status !== 'active') continue;
            const prev = d.checkIns[ciKey(hid, date)];
            if (isSuccess(h, prev)) continue;
            prevs.push(prev ?? ({ id: '', habitId: hid, date, value: -1, completed: false, createdAt: 0 } as CheckIn));
            get().toggleCheckIn(hid, date);
          }
          return prevs;
        },

        startChallenge: (habitId, length, startDate) => {
          const id = uid('ch_');
          set((s) => void active(s).challenges.push({ id, habitId, length, startDate, status: 'active' }));
          return id;
        },
        abandonChallenge: (id) =>
          set((s) => {
            const c = active(s).challenges.find((x) => x.id === id);
            if (c) c.status = 'abandoned';
          }),

        logFocus: (habitId, minutes, date) => {
          if (minutes <= 0) return;
          set((s) => void active(s).focusSessions.push({ id: uid('f_'), habitId, date, minutes, endedAt: Date.now() }));
          get().addValue(habitId, date, minutes);
        },

        runDailyMaintenance: (t) => {
          const d = getActive(get());
          if (d.profile.lastFreezeCheck === t) return [];
          const res = autoApplyFreezes(d.habits, d.checkIns, t, d.profile.freezeTokens, d.profile.settings.weekStart);
          set((s) => {
            const a = active(s);
            for (const c of res.checkIns) a.checkIns[ciKey(c.habitId, c.date)] = c;
            a.profile.freezeTokens -= res.checkIns.length;
            a.profile.lastFreezeCheck = t;
          });
          return res.saved;
        },
        syncAchievements: (t) => {
          const d = getActive(get());
          if (!d.habits.length) return [];
          const fresh = evaluateAchievements(buildContext(d, t)).filter((x) => x.unlocked && !d.achievements[x.def.id]);
          if (!fresh.length) return [];
          set((s) => {
            const a = active(s);
            for (const f of fresh) a.achievements[f.def.id] = { id: f.def.id, unlockedAt: Date.now() };
          });
          return fresh.map((f) => ACHIEVEMENT_BY_ID.get(f.def.id)!);
        },
        syncChallenges: (t) => {
          const d = getActive(get());
          const done: Challenge[] = [];
          for (const c of d.challenges) {
            if (c.status !== 'active') continue;
            const h = d.habits.find((x) => x.id === c.habitId);
            if (!h) continue;
            const end = addDays(c.startDate, c.length - 1);
            const days = rangeKeys(c.startDate, end < t ? end : t).filter((x) => isScheduled(h, x));
            const ok = days.filter((x) => isSuccess(h, d.checkIns[ciKey(h.id, x)]) || d.checkIns[ciKey(h.id, x)]?.frozen || d.checkIns[ciKey(h.id, x)]?.skipped).length;
            const needed = rangeKeys(c.startDate, end).filter((x) => isScheduled(h, x)).length;
            if (ok >= needed && needed > 0) done.push(c);
          }
          if (done.length)
            set((s) => {
              for (const c of active(s).challenges) if (done.some((x) => x.id === c.id)) Object.assign(c, { status: 'completed', completedAt: Date.now() });
            });
          return done;
        },
        loadDemo: (name) => {
          const cur = getActive(get());
          const data = generateDemoData(today(get()), name ?? (cur.profile.name || 'Keisha'));
          data.profile.id = cur.profile.id;
          data.profile.settings = { ...cur.profile.settings };
          data.profile.avatar = cur.profile.avatar;
          set((s) => void (s.profiles[cur.profile.id] = data));
        },
        completeOnboarding: ({ name, avatar, weekStart, accent, templateIds, demo }) => {
          if (demo) get().loadDemo(name);
          set((s) => {
            const a = active(s);
            a.profile.name = name;
            a.profile.onboarded = true;
            if (avatar) a.profile.avatar = avatar;
            if (weekStart !== undefined) a.profile.settings.weekStart = weekStart;
            if (accent) a.profile.settings.accent = accent;
          });
          if (!demo) for (const id of templateIds ?? []) get().addFromTemplate(id);
        },
        resetEverything: () => set(() => ({ ...initialRoot() })),
        clearActiveProfile: () =>
          set((s) => {
            const a = active(s);
            const fresh = emptyProfileData({ ...a.profile, freezeTokens: 0, freezeAwards: [], lastFreezeCheck: undefined });
            s.profiles[a.profile.id] = fresh;
          }),
        importState: (root) => set(() => ({ activeProfileId: root.activeProfileId, profiles: root.profiles })),
      };
    }),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({ activeProfileId: s.activeProfileId, profiles: s.profiles }),
      migrate: (persisted, version) => migrate(persisted, version) as unknown as StoreState,
      merge: (persisted, current) => {
        const p = persisted as Partial<PersistedRoot> | undefined;
        if (!p || !p.profiles || !Object.keys(p.profiles).length) return current;
        return { ...current, activeProfileId: p.activeProfileId ?? Object.keys(p.profiles)[0], profiles: p.profiles };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error) useStore.setState({ storageError: String(error) });
        if (state) state.hydrated = true;
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

/* ---------- selectors ---------- */
export const selectActive = (s: StoreState): ProfileData => getActive(s);
export const useData = () => useStore(selectActive);
export const useProfile = () => useStore((s) => getActive(s).profile);
export const useSettings = () => useStore((s) => getActive(s).profile.settings);
export const useHabits = () => useStore((s) => getActive(s).habits);
export const useCheckIns = () => useStore((s) => getActive(s).checkIns);
