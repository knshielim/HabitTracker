import { useEffect, useRef } from 'react';
import { useToday } from '@/hooks/useToday';
import { badgeSupported, habitsLeft, syncAppBadge } from '@/lib/appBadge';
import { getCheckIn, isDue, isSuccess } from '@/lib/habits/schedule';
import { startOfWeekKey, weekday } from '@/lib/date';
import { t } from '@/lib/i18n/en';
import { toast } from '@/lib/toast';
import { selectActive, useStore } from '@/store/store';
import { useUI } from '@/store/ui';

/** Background jobs: daily freeze pass, achievement/challenge sync, reminders, weekly-review nudge. */
export function AppEffects() {
  const today = useToday();
  const hydrated = useStore((s) => s.hydrated);
  const profileId = useStore((s) => s.activeProfileId);
  const onboarded = useStore((s) => selectActive(s).profile.onboarded);
  const reviewNudged = useRef<string | null>(null);

  useEffect(() => {
    if (!hydrated || !onboarded) return;
    const s = useStore.getState();
    const saved = s.runDailyMaintenance(today);
    for (const x of saved) toast({ title: t.toasts.freezeSaved(x.habit.name, x.streak), tone: 'celebrate', duration: 6000 });
    s.syncAchievements(today);
    s.syncChallenges(today);

    const d = selectActive(s);
    const ws = d.profile.settings.weekStart;
    const reviewKey = `${profileId}|${today}`;
    if (weekday(today) === d.profile.settings.reviewDay && reviewNudged.current !== reviewKey && d.habits.length) {
      const weekStart = startOfWeekKey(today, ws);
      const done = d.journal.some((j) => j.type === 'weekly-review' && j.date >= weekStart);
      if (!done) {
        reviewNudged.current = reviewKey;
        toast({ title: 'It’s weekly review day', description: 'Three quick questions to steer next week.', emoji: '🪞', duration: 9000, action: { label: 'Start', onClick: () => useUI.getState().set({ review: true }) } });
      }
    }
  }, [hydrated, onboarded, today, profileId]);

  // Reminders via the Notifications API (only while the app is open — no server needed).
  useEffect(() => {
    if (!hydrated) return;
    const fired = new Set<string>();
    const tick = () => {
      const d = selectActive(useStore.getState());
      if (!d.profile.settings.reminders || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      for (const h of d.habits) {
        if (!h.reminders.includes(hhmm) || !isDue(h, d.checkIns, today, d.profile.settings.weekStart)) continue;
        if (isSuccess(h, getCheckIn(d.checkIns, h.id, today))) continue;
        const key = `${h.id}|${today}|${hhmm}`;
        if (fired.has(key)) continue;
        fired.add(key);
        try {
          new Notification(`${h.emoji} Time for ${h.name}`, { body: h.why ?? 'A tiny step keeps the streak alive.', icon: `${import.meta.env.BASE_URL}pwa-192.png`, tag: key });
        } catch {
          /* some platforms require a service worker for notifications */
        }
      }
    };
    const id = window.setInterval(tick, 20_000);
    tick();
    return () => window.clearInterval(id);
  }, [hydrated, today]);

  // Installed app: the icon badge counts habits still left today and clears once they're done.
  useEffect(() => {
    if (!hydrated || !badgeSupported()) return;
    let last = '';
    const sync = () => {
      const d = selectActive(useStore.getState());
      const enabled = d.profile.onboarded && d.profile.settings.appBadge !== false;
      const left = habitsLeft(d.habits, d.checkIns, today, d.profile.settings.weekStart);
      const key = `${enabled}|${left}`;
      if (key === last) return;
      last = key;
      void syncAppBadge(left, enabled);
    };
    sync();
    return useStore.subscribe(sync);
  }, [hydrated, today]);

  return null;
}
