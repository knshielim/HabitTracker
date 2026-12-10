import { createProfile, emptyProfileData, DEFAULT_SETTINGS } from '@/lib/defaults';
import type { ProfileData } from '@/lib/types';

export const SCHEMA_VERSION = 3;

export interface PersistedRoot {
  activeProfileId: string;
  profiles: Record<string, ProfileData>;
}

type AnyObj = Record<string, unknown>;

/**
 * Storage migrations. Each step upgrades from version N to N+1 and must never
 * discard user data. Unknown future fields are preserved.
 *
 * v0 → v1: single-profile shape `{ profile, habits, checkIns, … }` → `{ activeProfileId, profiles }`.
 * v1 → v2: settings gained `soundscape` and `ai`; profiles gained `focusSessions` and `freezeAwards`.
 * v2 → v3: the Sunrise Garden restyle made Fern the default accent. Profiles still on the old
 *          default (`iris`) or the retired `leaf` move to `fern`; every other choice is kept.
 */
export const MIGRATIONS: Record<number, (s: AnyObj) => AnyObj> = {
  0: (s) => {
    if ('profiles' in s) return s;
    const profile = (s.profile as AnyObj | undefined) ?? createProfile();
    const id = (profile.id as string) ?? 'p_default';
    return { activeProfileId: id, profiles: { [id]: { ...emptyProfileData(), ...s, profile: { ...profile, id } } } };
  },
  1: (s) => {
    const profiles = (s.profiles ?? {}) as Record<string, AnyObj>;
    for (const p of Object.values(profiles)) {
      const prof = p.profile as AnyObj;
      prof.settings = { ...DEFAULT_SETTINGS, ...(prof.settings as AnyObj), ai: { ...DEFAULT_SETTINGS.ai, ...((prof.settings as AnyObj)?.ai as AnyObj) } };
      prof.freezeAwards ??= [];
      prof.freezeTokens ??= 0;
      prof.companionName ??= 'Pip';
      p.focusSessions ??= [];
      p.routines ??= [];
      p.challenges ??= [];
      p.journal ??= [];
      p.dayLogs ??= {};
      p.achievements ??= {};
    }
    return s;
  },
  2: (s) => {
    const profiles = (s.profiles ?? {}) as Record<string, AnyObj>;
    for (const p of Object.values(profiles)) {
      const settings = (p.profile as AnyObj | undefined)?.settings as AnyObj | undefined;
      if (settings && (settings.accent === 'iris' || settings.accent === 'leaf')) settings.accent = 'fern';
    }
    return s;
  },
};

export function migrate(state: unknown, fromVersion: number): PersistedRoot {
  let s = (state && typeof state === 'object' ? state : {}) as AnyObj;
  for (let v = fromVersion; v < SCHEMA_VERSION; v++) {
    const step = MIGRATIONS[v];
    if (step) s = step(s);
  }
  return s as unknown as PersistedRoot;
}
