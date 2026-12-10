import { BellRing, CalendarDays, ExternalLink, Github, Info, Keyboard, Monitor, Moon, Palette, ShieldCheck, Sparkles, Sun, UserRound, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logomark } from '@/components/Logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';
import { Avatar } from '@/components/ui/misc';
import { ProgressBar } from '@/components/ui/progress';
import { Segmented } from '@/components/ui/segmented';
import { badgeSupported } from '@/lib/appBadge';
import { sounds } from '@/lib/feedback';
import { toast } from '@/lib/toast';
import type { Settings, ThemePref } from '@/lib/types';
import { useProfile, useSettings, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { AccentPicker, ACCENTS, AvatarPicker, ToggleRow } from './pickers';
import { Divider, Section } from './Section';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION || '1.0.0';
export const REPO_URL = 'https://github.com/knshielim/HabitTracker';

/* ---------------- Profile ---------------- */
export function ProfileSection() {
  const profile = useProfile();
  const updateProfile = useStore((s) => s.updateProfile);
  return (
    <Section id="profile" title="Profile" subtitle="How Sprig greets you." icon={UserRound}>
      <div className="flex items-center gap-4">
        <Avatar name={profile.name || 'Friend'} avatar={profile.avatar} size={56} />
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold">{profile.name || 'Friend'}</p>
          <p className="text-xs text-fg-muted">Your profile lives only on this device.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" hint="Used in greetings and on your share card.">
          {(p) => <Input {...p} value={profile.name} maxLength={40} placeholder="Friend" autoComplete="given-name" onChange={(e) => updateProfile({ name: e.target.value })} />}
        </Field>
        <Field label="Your plant buddy" hint="Name the little plant that grows with your habits.">
          {(p) => <Input {...p} value={profile.companionName} maxLength={24} placeholder="Pip" onChange={(e) => updateProfile({ companionName: e.target.value })} />}
        </Field>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Avatar</p>
        <AvatarPicker name={profile.name} value={profile.avatar} onChange={(avatar) => updateProfile({ avatar })} />
      </div>
    </Section>
  );
}

/* ---------------- Appearance ---------------- */
export function AppearanceSection() {
  const settings = useSettings();
  const updateSettings = useStore((s) => s.updateSettings);
  const accent = ACCENTS.find((a) => a.id === settings.accent) ?? ACCENTS[0];
  return (
    <Section id="appearance" title="Appearance" subtitle="Make Sprig feel like yours." icon={Palette}>
      <div className="space-y-2">
        <p className="text-sm font-medium">
          Theme
        </p>
        <Segmented<ThemePref>
          label="Theme"
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
          options={[
            { value: 'light', label: 'Light', icon: <Sun /> },
            { value: 'dark', label: 'Dark', icon: <Moon /> },
            { value: 'system', label: 'System', icon: <Monitor /> },
          ]}
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Accent colour</p>
        <AccentPicker value={settings.accent} onChange={(a) => updateSettings({ accent: a })} />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Live preview</p>
        <div className="rounded-lg border border-border bg-bg p-4" aria-label={`Preview of the ${accent.label} accent`} role="img">
          <div className="card flex items-center gap-3 p-3">
            <span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-lg" aria-hidden>
              📚
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Read 20 minutes</p>
              <ProgressBar value={65} size="sm" className="mt-1.5" label="Preview progress" />
            </div>
            <span className="grid size-7 place-items-center rounded-full bg-primary text-primary-fg" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5 10 17.5 19 7.5" />
              </svg>
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg">Primary</span>
            <span className="inline-flex h-8 items-center rounded-md bg-primary-soft px-3 text-xs font-semibold text-primary">Soft</span>
            <Badge tone="primary">🔥 12-day streak</Badge>
          </div>
        </div>
      </div>
    </Section>
  );
}

/* ---------------- Habits & days ---------------- */
const ROLLOVER_LABELS = ['Midnight (default)', '1 AM', '2 AM', '3 AM', '4 AM', '5 AM', '6 AM'];
const BACKFILL = [0, 1, 3, 7, 14, 30, 365];
const backfillLabel = (n: number) => (n === 0 ? 'Today only' : n === 365 ? 'Up to a year' : n === 1 ? 'Yesterday' : `Last ${n} days`);

export function DaysSection() {
  const s = useSettings();
  const updateSettings = useStore((st) => st.updateSettings);
  return (
    <Section id="days" title="Habits & days" subtitle="How Sprig counts your days and weeks." icon={CalendarDays}>
      <div className="space-y-2">
        <p className="text-sm font-medium">Week starts on</p>
        <Segmented<0 | 1>
          label="Week starts on"
          value={s.weekStart}
          onChange={(weekStart) => updateSettings({ weekStart })}
          options={[
            { value: 1, label: 'Monday' },
            { value: 0, label: 'Sunday' },
          ]}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Day ends at" hint="Night owl? Let your day end at 3 AM — late check-ins still count for “today”.">
          {(p) => (
            <Select {...p} value={s.dayRolloverHour} onChange={(e) => updateSettings({ dayRolloverHour: Number(e.target.value) })}>
              {ROLLOVER_LABELS.map((l, i) => (
                <option key={i} value={i}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Log past days" hint="How far back you can tick off a habit you forgot to log.">
          {(p) => (
            <Select {...p} value={s.backfillDays} onChange={(e) => updateSettings({ backfillDays: Number(e.target.value) })}>
              {BACKFILL.map((n) => (
                <option key={n} value={n}>
                  {backfillLabel(n)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Weekly review day" hint="We’ll nudge you to reflect on your week on this day.">
          {(p) => (
            <Select {...p} value={s.reviewDay} onChange={(e) => updateSettings({ reviewDay: Number(e.target.value) })}>
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
    </Section>
  );
}

/* ---------------- Reminders & sound ---------------- */
type NotifState = 'unsupported' | 'denied' | 'default' | 'granted';
function notifState(): NotifState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission as NotifState;
}

const SOUNDSCAPES: { value: Settings['soundscape']; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'brown', label: 'Brown noise (deep, rumbly)' },
  { value: 'pink', label: 'Pink noise (soft rain)' },
  { value: 'white', label: 'White noise (crisp static)' },
];

export function RemindersSection() {
  const s = useSettings();
  const updateSettings = useStore((st) => st.updateSettings);
  const [perm, setPerm] = useState<NotifState>(notifState);
  const [busy, setBusy] = useState(false);

  const toggleReminders = async (on: boolean) => {
    if (!on) {
      updateSettings({ reminders: false });
      return;
    }
    const cur = notifState();
    if (cur === 'unsupported') {
      setPerm(cur);
      toast({ title: 'Notifications aren’t supported here', description: 'Try installing Sprig or using another browser.', tone: 'danger' });
      return;
    }
    let next: NotifState = cur;
    if (cur === 'default') {
      setBusy(true);
      try {
        next = (await Notification.requestPermission()) as NotifState;
      } catch {
        next = notifState();
      } finally {
        setBusy(false);
      }
    }
    setPerm(next);
    if (next === 'granted') {
      updateSettings({ reminders: true });
      toast({ title: 'Reminders on', emoji: '🔔', description: 'We’ll nudge you at each habit’s reminder time.', tone: 'success' });
    } else {
      updateSettings({ reminders: false });
      toast({ title: 'Notifications are blocked', description: 'You can allow them in your browser’s site settings.', tone: 'danger' });
    }
  };

  const note =
    perm === 'unsupported'
      ? 'This browser doesn’t support notifications. You can still export reminders to your calendar from “Your data”.'
      : perm === 'denied'
        ? 'Notifications are blocked for Sprig. Allow them in your browser’s site settings, then try again.'
        : null;

  return (
    <Section id="reminders" title="Reminders & sound" subtitle="Gentle nudges and satisfying feedback." icon={BellRing}>
      <ToggleRow
        label="Habit reminders"
        description="Reminders work while Sprig is open or installed as an app. For reminders that fire anywhere, export them to your calendar."
        checked={s.reminders && perm === 'granted'}
        disabled={busy}
        onCheckedChange={(v) => void toggleReminders(v)}
      >
        {note && (
          <p className="mt-2 rounded-md bg-warning-soft px-3 py-2 text-xs text-warning-strong" role="status">
            {note}
          </p>
        )}
      </ToggleRow>
      <Divider />
      <ToggleRow
        label="Habits-left badge"
        description={badgeSupported() ? 'When Sprig is installed, its app icon shows how many habits are left today and clears once you’re done.' : 'When Sprig is installed as an app, its icon can show how many habits are left today. This browser doesn’t support icon badges yet.'}
        checked={s.appBadge !== false}
        onCheckedChange={(appBadge) => updateSettings({ appBadge })}
      />
      <Divider />
      <ToggleRow label="Check-off sounds" description="A soft chime when you complete a habit." checked={s.sounds} onCheckedChange={(sounds) => updateSettings({ sounds })}>
        <Button variant="secondary" size="sm" className="mt-2" onClick={() => sounds.check()}>
          <Volume2 aria-hidden /> Test sound
        </Button>
      </ToggleRow>
      <Divider />
      <Field label="Focus soundscape" hint="Background noise that plays during focus sessions.">
        {(p) => (
          <Select {...p} value={s.soundscape} onChange={(e) => updateSettings({ soundscape: e.target.value as Settings['soundscape'] })}>
            {SOUNDSCAPES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </Section>
  );
}

/* ---------------- About ---------------- */
export function AboutSection() {
  return (
    <Section id="about" title="About Sprig" subtitle="Tiny habits. Real growth." icon={Info}>
      <div className="flex items-center gap-4">
        <Logomark size={48} />
        <div>
          <p className="font-display text-lg font-bold">Sprig</p>
          <p className="text-xs text-fg-muted">
            Version <span className="tabular">{APP_VERSION}</span> · Built by Shielim Keisha Nalani (knshielim)
          </p>
        </div>
      </div>
      <div className="flex gap-3 rounded-lg bg-success-soft p-4 text-sm text-success-strong">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
        <p>
          <strong>100% local. No tracking. No account.</strong> Everything you log stays in this browser on this device. Sprig has no servers, no analytics and no ads — the only thing that
          ever leaves your device is an optional AI request you explicitly turn on.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" asChild>
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            <Github aria-hidden /> Source on GitHub <ExternalLink className="!size-3.5" aria-hidden />
          </a>
        </Button>
        <Button variant="secondary" onClick={() => useUI.getState().set({ shortcuts: true })}>
          <Keyboard aria-hidden /> Keyboard shortcuts
        </Button>
        <Button variant="secondary" asChild>
          <Link to="/design">
            <Sparkles aria-hidden /> Design system
          </Link>
        </Button>
      </div>
    </Section>
  );
}
