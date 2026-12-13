import {
  AlertTriangle,
  CalendarPlus,
  Database,
  FileJson,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import {
  checkInsCSV,
  exportJSON,
  habitsCSV,
  parseImport,
  type ImportPreview,
} from '@/features/data/io';
import { todayKey } from '@/lib/date';
import { habitsToICS } from '@/lib/ics';
import { markBackedUp, readLastBackup } from '@/lib/backup';
import { t } from '@/lib/i18n/en';
import { toast } from '@/lib/toast';
import { downloadFile } from '@/lib/utils';
import { selectActive, useData, useStore } from '@/store/store';
import { Divider, Section } from './Section';

const c = t.settings.data;

function readText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result ?? ''));
    r.onerror = () => reject(new Error(c.readError));
    r.readAsText(file);
  });
}

function ActionRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    // Wraps instead of squeezing: once the label would drop below ~16rem, the buttons move underneath.
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-[min(100%,16rem)] flex-1">
        <p className="text-sm font-medium text-fg">{title}</p>
        <p className="mt-0.5 text-xs text-fg-muted">{description}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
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
  const lastBackupLine =
    lastBackup === null
      ? t.backup.lastNever
      : t.backup.lastAgo(Math.max(0, Math.floor((Date.now() - lastBackup) / 86_400_000)));

  const stamp = todayKey();
  const activeHabits = data.habits.filter((h) => h.status === 'active');

  const onExportJSON = () => {
    exportJSON(useStore.getState());
    setLastBackup(readLastBackup());
    toast({ title: c.exportedTitle, emoji: '💾', description: c.exportedHint, tone: 'success' });
  };
  const onExportCSV = () => {
    const d = selectActive(useStore.getState());
    downloadFile(`sprig-checkins-${stamp}.csv`, checkInsCSV(d), 'text/csv;charset=utf-8');
    downloadFile(`sprig-habits-${stamp}.csv`, habitsCSV(d), 'text/csv;charset=utf-8');
    toast({ title: c.csvTitle, emoji: '📊', description: c.csvHint });
  };
  const onExportICS = () => {
    if (!activeHabits.length) {
      toast({ title: c.noHabitsTitle, description: c.noHabitsHint, tone: 'danger' });
      return;
    }
    downloadFile(
      `sprig-reminders-${stamp}.ics`,
      habitsToICS(activeHabits),
      'text/calendar;charset=utf-8',
    );
    toast({ title: c.icsTitle, emoji: '📅', description: c.icsHint });
  };

  const onFile = async (file: File | undefined) => {
    setImportError(null);
    if (!file) return;
    try {
      const text = await readText(file);
      setPreview(parseImport(text));
    } catch (e) {
      setImportError(e instanceof Error ? e.message : c.importFailed);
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
    toast({
      title: c.restoredTitle,
      emoji: '🌱',
      description: c.restoredHint(preview.profiles.length),
      tone: 'success',
    });
  };

  const wipe = () => {
    setWipeOpen(false);
    resetEverything();
    toast({ title: c.clearedTitle, description: c.clearedHint });
  };

  return (
    <Section id="data" title={c.title} subtitle={c.subtitle} icon={Database}>
      <ActionRow title={c.exportTitle} description={c.exportDescription(lastBackupLine)}>
        <Button variant="secondary" onClick={onExportJSON}>
          <FileJson aria-hidden /> {c.exportJSON}
        </Button>
        <Button variant="secondary" onClick={onExportCSV}>
          <FileSpreadsheet aria-hidden /> {c.exportCSV}
        </Button>
      </ActionRow>
      <Divider />
      <div className="space-y-2">
        <ActionRow title={c.importTitle} description={c.importDescription}>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload aria-hidden /> {c.importJSON}
          </Button>
        </ActionRow>
        <label className="sr-only" htmlFor="sprig-import-file">
          {c.chooseFile}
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
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger-strong"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {importError}
          </p>
        )}
      </div>
      <Divider />
      <ActionRow title={c.calendarTitle} description={c.calendarDescription}>
        <Button variant="secondary" onClick={onExportICS}>
          <CalendarPlus aria-hidden /> {c.exportICS}
        </Button>
        <Button variant="secondary" asChild>
          <Link to="/print">
            <Printer aria-hidden /> {c.print}
          </Link>
        </Button>
      </ActionRow>
      <Divider />
      <ActionRow title={c.demoTitle} description={c.demoDescription}>
        <Button variant="secondary" onClick={() => setDemoOpen(true)}>
          <RotateCcw aria-hidden /> {c.demoButton}
        </Button>
      </ActionRow>
      <div className="rounded-lg border border-danger/30 bg-danger-soft/40 p-4">
        <ActionRow title={c.clearTitle} description={c.clearDescription}>
          <Button
            variant="danger"
            onClick={() => {
              setWipeText('');
              setWipeOpen(true);
            }}
          >
            <Trash2 aria-hidden /> {c.clearButton}
          </Button>
        </ActionRow>
      </div>

      <ConfirmDialog
        open={demoOpen}
        onOpenChange={setDemoOpen}
        title={c.demoConfirmTitle}
        description={c.demoConfirmDescription(data.profile.name || c.thisProfile)}
        confirmLabel={c.demoConfirm}
        onConfirm={() => {
          loadDemo(data.profile.name || undefined);
          toast({
            title: c.demoLoadedTitle,
            emoji: '✨',
            description: c.demoLoadedHint,
            tone: 'success',
          });
        }}
      />

      <Dialog open={wipeOpen} onOpenChange={setWipeOpen}>
        <DialogContent title={c.wipeTitle} description={c.wipeDescription} size="sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (wipeText === 'DELETE') wipe();
            }}
            className="space-y-4"
          >
            <Field
              label={
                <>
                  {c.wipeTypePrefix} <strong className="font-mono">{c.wipeWord}</strong>{' '}
                  {c.wipeTypeSuffix}
                </>
              }
            >
              {(p) => (
                <Input
                  {...p}
                  value={wipeText}
                  onChange={(e) => setWipeText(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              )}
            </Field>
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="secondary">{c.cancel}</Button>
              </DialogClose>
              <Button type="submit" variant="danger" disabled={wipeText !== 'DELETE'}>
                {c.wipeConfirm}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent
          title={c.importDialogTitle}
          description={
            preview?.exportedAt
              ? c.exportedAt(new Date(preview.exportedAt).toLocaleString())
              : c.sprigBackup
          }
        >
          {preview && (
            <div className="space-y-4">
              <ul
                className="divide-y divide-border rounded-lg border border-border"
                aria-label={c.profilesInBackup}
              >
                {preview.profiles.map((p, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                  >
                    <span className="font-semibold">{p.name}</span>
                    <span className="text-fg-muted">
                      {c.habits(p.habits)} · {c.checkIns(p.checkIns)} ·{' '}
                      {c.journalEntries(p.journal)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="flex items-start gap-2 rounded-md bg-warning-soft px-3 py-2 text-sm text-warning-strong">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {c.importWarning}
              </p>
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="secondary">{c.cancel}</Button>
                </DialogClose>
                <Button onClick={confirmImport}>{c.replaceImport}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Section>
  );
}
