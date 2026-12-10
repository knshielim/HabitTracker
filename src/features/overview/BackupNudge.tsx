import { Download, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { exportJSON } from '@/features/data/io';
import { backupStatus, readBackupSnooze, readLastBackup, snoozeBackup } from '@/lib/backup';
import { t } from '@/lib/i18n/en';
import { toast } from '@/lib/toast';
import type { ProfileData } from '@/lib/types';
import { useStore } from '@/store/store';

/**
 * A gentle "back up your garden" note on the dashboard, shown only when a fair amount of
 * real progress lives solely in this browser. "Remind me next week" snoozes it.
 */
export function BackupNudge({ data }: { data: ProfileData }) {
  const [hidden, setHidden] = useState(false);
  const status = useMemo(
    () => backupStatus(data.checkIns, readLastBackup(), readBackupSnooze(), Date.now()),
    [data.checkIns],
  );
  if (hidden || !status.due) return null;

  const later = () => {
    snoozeBackup();
    setHidden(true);
  };
  const download = () => {
    exportJSON(useStore.getState());
    setHidden(true);
    toast({ title: t.backup.done, emoji: '💾', tone: 'success' });
  };

  return (
    <section
      aria-labelledby="backup-nudge-title"
      className="relative flex flex-col gap-3 overflow-hidden rounded-lg border border-dashed border-primary/40 bg-surface px-5 py-4 shadow-xs sm:flex-row sm:items-center sm:gap-5 sm:px-6"
    >
      <SeedJar />
      <div className="min-w-0 flex-1 space-y-1 pr-8 sm:pr-0">
        <h2 id="backup-nudge-title" className="font-display text-lg font-semibold text-fg">
          {t.backup.title}
        </h2>
        <p className="text-sm text-fg-muted">{t.backup.body(status.unsaved)}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 sm:pr-8">
        <Button size="sm" onClick={download}>
          <Download aria-hidden /> {t.backup.download}
        </Button>
        <Button size="sm" variant="ghost" onClick={later}>
          {t.backup.later}
        </Button>
      </div>
      <button
        type="button"
        onClick={later}
        aria-label={t.backup.close}
        className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
      >
        <X className="size-4" aria-hidden />
      </button>
    </section>
  );
}

/** A little jar of seeds: the garden, kept safe. Decorative. */
function SeedJar() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="hidden size-12 shrink-0 sm:block">
      <rect x="14" y="6" width="20" height="6" rx="2" fill="rgb(var(--warning) / 0.7)" />
      <path
        d="M12 14h24v24a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V14Z"
        fill="rgb(var(--primary) / 0.12)"
        stroke="rgb(var(--primary))"
        strokeWidth="2"
      />
      <ellipse cx="20" cy="34" rx="2.5" ry="1.6" fill="rgb(var(--warning))" />
      <ellipse cx="28" cy="36" rx="2.5" ry="1.6" fill="rgb(var(--warning))" />
      <ellipse cx="24" cy="30" rx="2.5" ry="1.6" fill="rgb(var(--warning))" />
      <path d="M24 28v-8" stroke="rgb(var(--primary))" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 23c-4 0-6-3-6-6 4 0 6 3 6 6Z" fill="rgb(var(--primary))" />
      <path d="M24 21c4 0 6-3 6-6-4 0-6 3-6 6Z" fill="rgb(var(--primary))" />
    </svg>
  );
}
