import {
  BellRing,
  CalendarDays,
  ExternalLink,
  Github,
  Info,
  Keyboard,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  Volume2,
} from 'lucide-react';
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
import { t } from '@/lib/i18n/en';
import { toast } from '@/lib/toast';
import type { Settings, ThemePref } from '@/lib/types';
import { useProfile, useSettings, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { AccentPicker, ACCENTS, AvatarPicker, ToggleRow } from './pickers';
import { Divider, Section } from './Section';

export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION || '1.0.0';
export const REPO_URL = 'https://github.com/knshielim/HabitTracker';

/* ---------------- Profile ---------------- */
export function ProfileSection() {
  const c = t.settings.profile;
  const profile = useProfile();
  const updateProfile = useStore((s) => s.updateProfile);
  return (
    <Section id="profile" title={c.title} subtitle={c.subtitle} icon={UserRound}>
      <div className="flex items-center gap-4">
        <Avatar name={profile.name || c.fallbackName} avatar={profile.avatar} size={56} />
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold">
            {profile.name || c.fallbackName}
          </p>
          <p className="text-xs text-fg-muted">{c.localOnly}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={c.nameLabel} hint={c.nameHint}>
          {(p) => (
            <Input
              {...p}
              value={profile.name}
              maxLength={40}
              placeholder={c.namePlaceholder}
              autoComplete="given-name"
              onChange={(e) => updateProfile({ name: e.target.value })}
            />
          )}
        </Field>
        <Field label={c.buddyLabel} hint={c.buddyHint}>
          {(p) => (
            <Input
              {...p}
              value={profile.companionName}
              maxLength={24}
              placeholder={c.buddyPlaceholder}
              onChange={(e) => updateProfile({ companionName: e.target.value })}
            />
          )}
        </Field>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">{c.avatar}</p>
        <AvatarPicker
          name={profile.name}
          value={profile.avatar}
          onChange={(avatar) => updateProfile({ avatar })}
        />
      </div>
    </Section>
  );
}

/* ---------------- Appearance ---------------- */
export function AppearanceSection() {
  const c = t.settings.appearance;
  const settings = useSettings();
  const updateSettings = useStore((s) => s.updateSettings);
  const accent = ACCENTS.find((a) => a.id === settings.accent) ?? ACCENTS[0];
  return (
    <Section id="appearance" title={c.title} subtitle={c.subtitle} icon={Palette}>
      <div className="space-y-2">
        <p className="text-sm font-medium">{c.theme}</p>
        <Segmented<ThemePref>
          label={c.theme}
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
          options={[
            { value: 'light', label: c.themes.light, icon: <Sun /> },
            { value: 'dark', label: c.themes.dark, icon: <Moon /> },
            { value: 'system', label: c.themes.system, icon: <Monitor /> },
          ]}
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">{c.accent}</p>
        <AccentPicker value={settings.accent} onChange={(a) => updateSettings({ accent: a })} />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">{c.livePreview}</p>
        <div
          className="rounded-lg border border-border bg-bg p-4"
          aria-label={c.previewOf(accent.label)}
          role="img"
        >
          <div className="card flex items-center gap-3 p-3">
            <span
              className="grid size-9 place-items-center rounded-lg bg-primary-soft text-lg"
              aria-hidden
            >
              📚
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{c.previewHabit}</p>
              <ProgressBar value={65} size="sm" className="mt-1.5" label={c.previewProgress} />
            </div>
            <span
              className="grid size-7 place-items-center rounded-full bg-primary text-primary-fg"
              aria-hidden
            >
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12.5 10 17.5 19 7.5" />
              </svg>
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg">
              {c.primary}
            </span>
            <span className="inline-flex h-8 items-center rounded-md bg-primary-soft px-3 text-xs font-semibold text-primary">
              {c.soft}
            </span>
            <Badge tone="primary">{c.previewStreak}</Badge>
          </div>
        </div>
      </div>
    </Section>
  );
}

/* ---------------- Habits & days ---------------- */
const BACKFILL = [0, 1, 3, 7, 14, 30, 365];

export function DaysSection() {
  const c = t.settings.days;
  const s = useSettings();
  const updateSettings = useStore((st) => st.updateSettings);
  return (
    <Section id="days" title={c.title} subtitle={c.subtitle} icon={CalendarDays}>
      <div className="space-y-2">
        <p className="text-sm font-medium">{c.weekStart}</p>
        <Segmented<0 | 1>
          label={c.weekStart}
          value={s.weekStart}
          onChange={(weekStart) => updateSettings({ weekStart })}
          options={[
            { value: 1, label: c.monday },
            { value: 0, label: c.sunday },
          ]}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={c.rolloverLabel} hint={c.rolloverHint}>
          {(p) => (
            <Select
              {...p}
              value={s.dayRolloverHour}
              onChange={(e) => updateSettings({ dayRolloverHour: Number(e.target.value) })}
            >
              {c.rolloverOptions.map((l, i) => (
                <option key={i} value={i}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={c.backfillLabel} hint={c.backfillHint}>
          {(p) => (
            <Select
              {...p}
              value={s.backfillDays}
              onChange={(e) => updateSettings({ backfillDays: Number(e.target.value) })}
            >
              {BACKFILL.map((n) => (
                <option key={n} value={n}>
                  {c.backfillOption(n)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={c.reviewDayLabel} hint={c.reviewDayHint}>
          {(p) => (
            <Select
              {...p}
              value={s.reviewDay}
              onChange={(e) => updateSettings({ reviewDay: Number(e.target.value) })}
            >
              {c.weekdays.map((d, i) => (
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
  { value: 'off', label: t.settings.reminders.soundscapes.off },
  { value: 'brown', label: t.settings.reminders.soundscapes.brown },
  { value: 'pink', label: t.settings.reminders.soundscapes.pink },
  { value: 'white', label: t.settings.reminders.soundscapes.white },
];

export function RemindersSection() {
  const c = t.settings.reminders;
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
      toast({ title: c.unsupportedTitle, description: c.unsupportedHint, tone: 'danger' });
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
      toast({ title: c.onTitle, emoji: '🔔', description: c.onHint, tone: 'success' });
    } else {
      updateSettings({ reminders: false });
      toast({ title: c.blockedTitle, description: c.blockedHint, tone: 'danger' });
    }
  };

  const note = perm === 'unsupported' ? c.unsupportedNote : perm === 'denied' ? c.deniedNote : null;

  return (
    <Section id="reminders" title={c.title} subtitle={c.subtitle} icon={BellRing}>
      <ToggleRow
        label={c.remindersLabel}
        description={c.remindersDescription}
        checked={s.reminders && perm === 'granted'}
        disabled={busy}
        onCheckedChange={(v) => void toggleReminders(v)}
      >
        {note && (
          <p
            className="mt-2 rounded-md bg-warning-soft px-3 py-2 text-xs text-warning-strong"
            role="status"
          >
            {note}
          </p>
        )}
      </ToggleRow>
      <Divider />
      <ToggleRow
        label={c.badgeLabel}
        description={badgeSupported() ? c.badgeSupported : c.badgeUnsupported}
        checked={s.appBadge !== false}
        onCheckedChange={(appBadge) => updateSettings({ appBadge })}
      />
      <Divider />
      <ToggleRow
        label={c.soundsLabel}
        description={c.soundsDescription}
        checked={s.sounds}
        onCheckedChange={(sounds) => updateSettings({ sounds })}
      >
        <Button variant="secondary" size="sm" className="mt-2" onClick={() => sounds.check()}>
          <Volume2 aria-hidden /> {c.testSound}
        </Button>
      </ToggleRow>
      <Divider />
      <Field label={c.soundscapeLabel} hint={c.soundscapeHint}>
        {(p) => (
          <Select
            {...p}
            value={s.soundscape}
            onChange={(e) =>
              updateSettings({ soundscape: e.target.value as Settings['soundscape'] })
            }
          >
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
  const c = t.settings.about;
  return (
    <Section id="about" title={c.title} subtitle={c.subtitle} icon={Info}>
      <div className="flex items-center gap-4">
        <Logomark size={48} />
        <div>
          <p className="font-display text-lg font-bold">{c.name}</p>
          <p className="text-xs text-fg-muted">
            {c.version} <span className="tabular">{APP_VERSION}</span> {c.builtBy}
          </p>
        </div>
      </div>
      <div className="flex gap-3 rounded-lg bg-success-soft p-4 text-sm text-success-strong">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
        <p>
          <strong>{c.privacyStrong}</strong> {c.privacyBody}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" asChild>
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            <Github aria-hidden /> {c.source} <ExternalLink className="!size-3.5" aria-hidden />
          </a>
        </Button>
        <Button variant="secondary" onClick={() => useUI.getState().set({ shortcuts: true })}>
          <Keyboard aria-hidden /> {c.shortcuts}
        </Button>
        <Button variant="secondary" asChild>
          <Link to="/design">
            <Sparkles aria-hidden /> {c.designSystem}
          </Link>
        </Button>
      </div>
    </Section>
  );
}
