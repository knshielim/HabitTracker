import { AlertTriangle, CalendarPlus, Database, FileJson, FileSpreadsheet, Printer, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { checkInsCSV, exportJSON, habitsCSV, parseImport, type ImportPreview } from '@/features/data/io';
import { todayKey } from '@/lib/date';
import { habitsToICS } from '@/lib/ics';
import { markBackedUp, readLastBackup } from '@/lib/backup';
import { t } from '@/lib/i18n/en';
import { toast } from '@/lib/toast';
import { downloadFile, plural } from '@/lib/utils';
import { selectActive, useData, useStore } from '@/store/store';
import { Divider, Section } from './Section';

function readText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result ?? ''));
    r.onerror = () => reject(new Error('We couldn’t read that file. Please try again.'));
    r.readAsText(file);
  });
}

function ActionRow({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-fg">{title}</p>
        <p className="mt-0.5 text-xs text-fg-muted">{description}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function DataSection() {
  const data = useData();
  const loadDemo = useStore((s) => s.loadDemo);
  const resetEverything = useStore((s) => s.resetEverything);
  const importState = useStore((s) => s.importState);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipeText, setWipeText] = useState('');
  const [lastBackup, setLastBackup] = useState(readLastBackup);
  const lastBackupLine = lastBackup === null ? t.backup.lastNever : t.backup.lastAgo(Math.max(0, Math.floor((Date.now() - lastBackup) / 86_400_000)));

  const stamp = todayKey();
  const activeHabits = data.habits.filter((h) => h.status === 'active');

  const onExportJSON = () => {
    exportJSON(useStore.getState());
    setLastBackup(readLastBackup());
    toast({ title: 'Backup downloaded', emoji: '💾', description: 'API keys are never included in exports.', tone: 'success' });
  };
  const onExportCSV = () => {
    const d = selectActive(useStore.getState());
    downloadFile(`sprig-checkins-${stamp}.csv`, checkInsCSV(d), 'text/csv;charset=utf-8');
    downloadFile(`sprig-habits-${stamp}.csv`, habitsCSV(d), 'text/csv;charset=utf-8');
    toast({ title: 'CSV files downloaded', emoji: '📊', description: 'Check-ins and habits, ready for any spreadsheet.' });
  };
  const onExportICS = () => {
    if (!activeHabits.length) {
      toast({ title: 'No active habits to export', description: 'Add a habit first, then come back.', tone: 'danger' });
      return;
    }
    downloadFile(`sprig-reminders-${stamp}.ics`, habitsToICS(activeHabits), 'text/calendar;charset=utf-8');
    toast({ title: 'Calendar file downloaded', emoji: '📅', description: 'Open it to add your habit reminders to any calendar app.' });
  };

  const onFile = async (file: File | undefined) => {
    setImportError(null);
    if (!file) return;
    try {
      const text = await readText(file);
      setPreview(parseImport(text));
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'That file couldn’t be imported.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const confirmImport = () => {
    if (!preview) return;
    importState(preview.root);
    // The data now on this device came straight from a backup file.
    markBackedUp();
    setLastBackup(readLastBackup());
    setPreview(null);
    toast({ title: 'Backup restored', emoji: '🌱', description: `${plural(preview.profiles.length, 'profile')} imported.`, tone: 'success' });
  };

  const wipe = () => {
    setWipeOpen(false);
    resetEverything();
    toast({ title: 'All data cleared', description: 'A fresh start — let’s set things up again.' });
  };

  return (
    <Section id="data" title="Your data" subtitle="It’s yours. Export it, back it up, or start over any time." icon={Database}>
      <ActionRow title="Export a backup" description={`A full JSON backup of every profile (minus API keys), or CSV files for spreadsheets. ${lastBackupLine}`}>
        <Button variant="secondary" onClick={onExportJSON}>
          <FileJson aria-hidden /> Export JSON
        </Button>
        <Button variant="secondary" onClick={onExportCSV}>
          <FileSpreadsheet aria-hidden /> Export CSV
        </Button>
      </ActionRow>
      <Divider />
      <div className="space-y-2">
        <ActionRow title="Import a backup" description="Restore from a Sprig JSON backup. You’ll see a preview before anything changes.">
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload aria-hidden /> Import JSON
          </Button>
        </ActionRow>
        <label className="sr-only" htmlFor="sprig-import-file">
          Choose a Sprig backup file
        </label>
        <input
          ref={fileRef}
          id="sprig-import-file"
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        {importError && (
          <p role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger-strong">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {importError}
          </p>
        )}
      </div>
      <Divider />
      <ActionRow title="Calendar & print" description="Add habit reminders to Google, Apple or Outlook calendar, or print a paper tracker.">
        <Button variant="secondary" onClick={onExportICS}>
          <CalendarPlus aria-hidden /> Export calendar (.ics)
        </Button>
        <Button variant="secondary" asChild>
          <Link to="/print">
            <Printer aria-hidden /> Print monthly tracker
          </Link>
        </Button>
      </ActionRow>
      <Divider />
      <ActionRow title="Reset demo data" description="Replace this profile with 90 days of realistic sample history. Great for exploring.">
        <Button variant="secondary" onClick={() => setDemoOpen(true)}>
          <RotateCcw aria-hidden /> Reset demo data
        </Button>
      </ActionRow>
      <div className="rounded-lg border border-danger/30 bg-danger-soft/40 p-4">
        <ActionRow title="Clear everything" description="Permanently delete all profiles, habits and history from this device.">
          <Button variant="danger" onClick={() => {
              setWipeText('');
              setWipeOpen(true);
            }}>
            <Trash2 aria-hidden /> Clear everything
          </Button>
        </ActionRow>
      </div>

      <ConfirmDialog
        open={demoOpen}
        onOpenChange={setDemoOpen}
        title="Reset to demo data?"
        description={`This replaces ${data.profile.name || 'this profile'}’s habits and history with fresh demo data. Your settings are kept. Export a backup first if you want to keep your current data.`}
        confirmLabel="Load demo data"
        onConfirm={() => {
          loadDemo(data.profile.name || undefined);
          toast({ title: 'Demo data loaded', emoji: '✨', description: '90 days of history — explore away!', tone: 'success' });
        }}
      />

      <Dialog open={wipeOpen} onOpenChange={setWipeOpen}>
        <DialogContent title="Clear everything?" description="This permanently deletes every profile, habit, check-in and journal entry on this device. It can’t be undone." size="sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (wipeText === 'DELETE') wipe();
            }}
            className="space-y-4"
          >
            <Field label={<>Type <strong className="font-mono">DELETE</strong> to confirm</>}>
              {(p) => <Input {...p} value={wipeText} onChange={(e) => setWipeText(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />}
            </Field>
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="secondary">Cancel</Button>
              </DialogClose>
              <Button type="submit" variant="danger" disabled={wipeText !== 'DELETE'}>
                Delete everything
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent title="Import this backup?" description={preview?.exportedAt ? `Exported ${new Date(preview.exportedAt).toLocaleString()}` : 'Sprig backup'}>
          {preview && (
            <div className="space-y-4">
              <ul className="divide-y divide-border rounded-lg border border-border" aria-label="Profiles in this backup">
                {preview.profiles.map((p, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                    <span className="font-semibold">{p.name}</span>
                    <span className="text-fg-muted">
                      {plural(p.habits, 'habit')} · {plural(p.checkIns, 'check-in')} · {plural(p.journal, 'journal entry', 'journal entries')}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="flex items-start gap-2 rounded-md bg-warning-soft px-3 py-2 text-sm text-warning-strong">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                Importing replaces all of your current data on this device. Export a backup first if you want to keep it.
              </p>
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="secondary">Cancel</Button>
                </DialogClose>
                <Button onClick={confirmImport}>Replace & import</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Section>
  );
}
