import { z } from 'zod';
import { exportFileSchema, rootStateSchema } from '@/lib/schemas';
import { ciKey } from '@/lib/habits/schedule';
import type { ProfileData } from '@/lib/types';
import { downloadFile } from '@/lib/utils';
import { migrate, SCHEMA_VERSION, type PersistedRoot } from '@/store/migrations';
import { todayKey } from '@/lib/date';
import { markBackedUp } from '@/lib/backup';

export function buildExport(root: PersistedRoot, opts: { stripKeys?: boolean } = { stripKeys: true }) {
  const clone: PersistedRoot = JSON.parse(JSON.stringify({ activeProfileId: root.activeProfileId, profiles: root.profiles }));
  if (opts.stripKeys) for (const p of Object.values(clone.profiles)) p.profile.settings.ai.apiKey = '';
  return { app: 'sprig' as const, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), state: clone };
}

export function exportJSON(root: PersistedRoot) {
  downloadFile(`sprig-backup-${todayKey()}.json`, JSON.stringify(buildExport(root), null, 2));
  markBackedUp();
}

const csvCell = (v: unknown) => {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function checkInsCSV(data: ProfileData): string {
  const names = new Map(data.habits.map((h) => [h.id, h]));
  const rows = Object.values(data.checkIns).sort((a, b) => (a.date === b.date ? a.habitId.localeCompare(b.habitId) : a.date.localeCompare(b.date)));
  const header = ['date', 'habit', 'category', 'type', 'value', 'unit', 'completed', 'skipped', 'frozen', 'tiny', 'mood', 'note'];
  const lines = rows.map((c) => {
    const h = names.get(c.habitId);
    return [c.date, h?.name ?? c.habitId, h?.category, h?.type, c.value, h?.type === 'duration' ? 'min' : h?.unit, c.completed, !!c.skipped, !!c.frozen, !!c.tiny, c.mood, c.note].map(csvCell).join(',');
  });
  return [header.join(','), ...lines].join('\n');
}

export function habitsCSV(data: ProfileData): string {
  const header = ['name', 'emoji', 'category', 'type', 'target', 'unit', 'schedule', 'timeOfDay', 'status', 'startDate', 'why', 'cue', 'tinyVersion'];
  const lines = data.habits.map((h) => [h.name, h.emoji, h.category, h.type, h.target, h.unit, JSON.stringify(h.schedule), h.timeOfDay, h.status, h.startDate, h.why, h.cue, h.tinyVersion].map(csvCell).join(','));
  return [header.join(','), ...lines].join('\n');
}

export interface ImportPreview {
  root: PersistedRoot;
  profiles: { name: string; habits: number; checkIns: number; journal: number }[];
  exportedAt?: string;
}

/** Parse + validate + migrate an export file. Throws a friendly Error on failure. */
export function parseImport(text: string): ImportPreview {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('That file isn’t valid JSON. Make sure you picked a Sprig backup file.');
  }
  const file = exportFileSchema.safeParse(raw);
  if (!file.success) throw new Error('This doesn’t look like a Sprig backup (missing the “app: sprig” header).');
  if (file.data.schemaVersion > SCHEMA_VERSION) throw new Error('This backup is from a newer version of Sprig. Please update the app first.');
  const migrated = migrate(file.data.state, file.data.schemaVersion);
  const parsed = rootStateSchema.safeParse(migrated);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`The backup is damaged at “${issue.path.join('.')}”: ${issue.message}`);
  }
  const root = parsed.data as PersistedRoot;
  // Re-key check-ins defensively in case they were edited by hand.
  for (const p of Object.values(root.profiles)) {
    const fixed: ProfileData['checkIns'] = {};
    for (const c of Object.values(p.checkIns)) fixed[ciKey(c.habitId, c.date)] = c;
    p.checkIns = fixed;
  }
  if (!root.profiles[root.activeProfileId]) root.activeProfileId = Object.keys(root.profiles)[0];
  return {
    root,
    exportedAt: file.data.exportedAt,
    profiles: Object.values(root.profiles).map((p) => ({ name: p.profile.name || 'Unnamed', habits: p.habits.length, checkIns: Object.keys(p.checkIns).length, journal: p.journal.length })),
  };
}

export type ExportFile = z.infer<typeof exportFileSchema>;
