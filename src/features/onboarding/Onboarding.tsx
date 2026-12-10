import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  Database,
  Flame,
  Monitor,
  Moon,
  ShieldCheck,
  Sprout,
  Sun,
} from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Hills, SeedlingsDoodle, SunDoodle } from '@/components/Doodles';
import { HabitIcon } from '@/components/HabitIcon';
import { Logomark } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/misc';
import { Segmented } from '@/components/ui/segmented';
import { TEMPLATES } from '@/data/templates';
import { AccentPicker, AvatarPicker } from '@/features/settings/pickers';
import { scheduleLabel } from '@/lib/habits/schedule';
import { confetti } from '@/lib/feedback';
import { toast } from '@/lib/toast';
import type { ThemePref } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useProfile, useSettings, useStore } from '@/store/store';

const STEPS = ['Welcome', 'Your name', 'Preferences', 'Starting habits', 'Finish'] as const;
const MAX_HABITS = 6;
const POPULAR = TEMPLATES.filter((t) => t.popular);

const VALUE_PROPS = [
  {
    icon: ShieldCheck,
    title: 'Private & offline',
    body: 'No account, no servers. Your data never leaves this device.',
  },
  {
    icon: Flame,
    title: 'Streaks without guilt',
    body: 'Rest days and streak freezes keep a bad day from erasing your progress.',
  },
  {
    icon: BarChart3,
    title: 'Smart insights',
    body: 'Spot your best days and times, and get gentle tips that actually help.',
  },
];

function Blobs() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* A garden horizon: sun (or moon) and rolling hills, instead of gradient blobs */}
      {/* On phones the sun tucks into the header gap so it never sits on a heading */}
      <SunDoodle className="absolute left-1/2 top-2 size-11 -translate-x-1/2 animate-sway opacity-90 dark:hidden sm:left-auto sm:right-[8%] sm:top-[10%] sm:size-20 sm:translate-x-0" />
      <svg
        viewBox="0 0 40 40"
        className="absolute left-1/2 top-3 hidden size-8 -translate-x-1/2 dark:block sm:left-auto sm:right-[8%] sm:top-[10%] sm:size-14 sm:translate-x-0"
      >
        <path d="M26 6a15 15 0 1 0 9 22A12 12 0 0 1 26 6Z" fill="rgb(var(--sun))" />
      </svg>
      <Hills className="absolute inset-x-0 bottom-0 h-[18vh] w-full" />
      <SeedlingsDoodle className="absolute bottom-[6vh] left-[6%] hidden size-24 sm:block" />
    </div>
  );
}

function StepHeading({
  children,
  sub,
  headingRef,
}: {
  children: ReactNode;
  sub?: ReactNode;
  headingRef: React.RefObject<HTMLHeadingElement>;
}) {
  return (
    <div className="mb-6 text-center">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl"
      >
        {children}
      </h1>
      {sub && <p className="mx-auto mt-2 max-w-md text-sm text-fg-muted sm:text-base">{sub}</p>}
    </div>
  );
}

export default function Onboarding() {
  const profile = useProfile();
  const settings = useSettings();
  const updateSettings = useStore((s) => s.updateSettings);
  const completeOnboarding = useStore((s) => s.completeOnboarding);
  const reduce = useReducedMotion();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar || 'initials');
  const [picked, setPicked] = useState<string[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    // Move focus to each step's heading (also on load, so Enter works straight away and
    // screen readers announce where they are). Wait for the slide transition on later steps.
    const delay = firstRender.current || reduce ? 0 : 220;
    firstRender.current = false;
    const id = window.setTimeout(() => headingRef.current?.focus({ preventScroll: true }), delay);
    return () => window.clearTimeout(id);
  }, [step, reduce]);

  const go = (n: number) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, n));
    setDir(next > step ? 1 : -1);
    setStep(next);
  };
  const next = () => go(step + 1);
  const back = () => go(step - 1);

  const finish = (demo: boolean) => {
    const finalName = name.trim() || 'Friend';
    completeOnboarding({
      name: finalName,
      avatar,
      weekStart: settings.weekStart,
      accent: settings.accent,
      templateIds: demo ? undefined : picked,
      demo,
    });
    void confetti('big');
    toast({
      title: `Welcome to Sprig, ${finalName}!`,
      emoji: '🌱',
      description: demo
        ? 'Demo data loaded — explore every screen.'
        : 'Your garden is planted. Check off your first habit today.',
      tone: 'celebrate',
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
    const t = e.target as HTMLElement;
    if (t.closest('button, a, textarea, select, [role="radio"], [role="checkbox"]')) return;
    if (step >= STEPS.length - 1) return;
    e.preventDefault();
    next();
  };

  const toggle = (id: string) =>
    setPicked((cur) =>
      cur.includes(id)
        ? cur.filter((x) => x !== id)
        : cur.length >= MAX_HABITS
          ? cur
          : [...cur, id],
    );

  const variants = reduce
    ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        enter: (d: number) => ({ opacity: 0, x: d * 48 }),
        center: { opacity: 1, x: 0 },
        exit: (d: number) => ({ opacity: 0, x: d * -48 }),
      };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg text-fg" onKeyDown={onKeyDown}>
      <Blobs />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <Logomark size={28} />
            <span className="font-display text-lg font-bold tracking-tight">sprig</span>
          </span>
          <ol
            className="flex items-center gap-2"
            aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}
          >
            {STEPS.map((s, i) => (
              <li key={s} aria-current={i === step ? 'step' : undefined}>
                <span className="sr-only">
                  {s}
                  {i < step ? ' (done)' : ''}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'block h-2 rounded-full transition-all duration-base',
                    i === step
                      ? 'w-6 bg-primary'
                      : i < step
                        ? 'w-2 bg-primary/60'
                        : 'w-2 bg-surface-3',
                  )}
                />
              </li>
            ))}
          </ol>
        </header>

        <main className="flex flex-1 flex-col justify-center py-8">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={step}
              custom={dir}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduce ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 0 && (
                <div className="text-center">
                  <motion.div
                    className="mx-auto mb-6 w-fit"
                    initial={reduce ? false : { scale: 0.6, rotate: -8 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                  >
                    <Logomark size={96} className="drop-shadow-xl" />
                  </motion.div>
                  <StepHeading headingRef={headingRef} sub="Tiny habits. Real growth.">
                    Welcome to Sprig
                  </StepHeading>
                  <ul className="grid gap-3 text-left sm:grid-cols-3">
                    {VALUE_PROPS.map((v) => (
                      <li key={v.title} className="card p-4">
                        <span
                          className="mb-3 grid size-9 place-items-center rounded-lg bg-primary-soft text-primary"
                          aria-hidden
                        >
                          <v.icon className="size-[18px]" />
                        </span>
                        <p className="text-sm font-semibold">{v.title}</p>
                        <p className="mt-1 text-xs text-fg-muted">{v.body}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {step === 1 && (
                <div>
                  <StepHeading
                    headingRef={headingRef}
                    sub="Just a first name or nickname — it stays on this device."
                  >
                    What should we call you?
                  </StepHeading>
                  <div className="card mx-auto max-w-md space-y-5 p-5">
                    <div className="flex justify-center">
                      <Avatar name={name || 'Friend'} avatar={avatar} size={72} />
                    </div>
                    <Field
                      label="Your name"
                      hint="Optional — we’ll call you “Friend” if you skip it."
                    >
                      {(p) => (
                        <Input
                          {...p}
                          value={name}
                          maxLength={40}
                          placeholder="Friend"
                          autoComplete="given-name"
                          onChange={(e) => setName(e.target.value)}
                        />
                      )}
                    </Field>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Pick an avatar</p>
                      <AvatarPicker name={name} value={avatar} onChange={setAvatar} />
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <StepHeading
                    headingRef={headingRef}
                    sub="You can change all of this later in Settings."
                  >
                    Make it feel like yours
                  </StepHeading>
                  <div className="card mx-auto max-w-lg space-y-6 p-5">
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Your week starts on</p>
                      <Segmented<0 | 1>
                        label="Week starts on"
                        value={settings.weekStart}
                        onChange={(weekStart) => updateSettings({ weekStart })}
                        options={[
                          { value: 1, label: 'Monday' },
                          { value: 0, label: 'Sunday' },
                        ]}
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Accent colour</p>
                      <AccentPicker
                        value={settings.accent}
                        onChange={(accent) => updateSettings({ accent })}
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Theme</p>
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
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <StepHeading
                    headingRef={headingRef}
                    sub={`Start small — pick up to ${MAX_HABITS}. You can add, edit or remove habits any time.`}
                  >
                    Pick a few starting habits
                  </StepHeading>
                  <ul className="grid gap-2.5 sm:grid-cols-2" aria-label="Habit templates">
                    {POPULAR.map((t) => {
                      const on = picked.includes(t.id);
                      const full = !on && picked.length >= MAX_HABITS;
                      return (
                        <li key={t.id}>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            aria-disabled={full || undefined}
                            onClick={() => toggle(t.id)}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-lg border bg-surface p-3 text-left shadow-xs transition-all',
                              on
                                ? 'border-primary ring-2 ring-primary/20'
                                : 'border-border hover:-translate-y-0.5 hover:shadow-lift',
                              full &&
                                'cursor-not-allowed opacity-50 hover:translate-y-0 hover:shadow-xs',
                            )}
                          >
                            <HabitIcon emoji={t.emoji} color={t.color} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold">{t.name}</span>
                              <span className="block truncate text-xs text-fg-muted">
                                {scheduleLabel(t)}
                                {t.target ? ` · ${t.target} ${t.unit ?? ''}` : ''}
                              </span>
                            </span>
                            <span
                              className={cn(
                                'grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors',
                                on ? 'border-primary bg-primary text-primary-fg' : 'border-border',
                              )}
                              aria-hidden
                            >
                              {on && <Check className="size-3.5" strokeWidth={3} />}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-3 text-center text-xs text-fg-muted" aria-live="polite">
                    {picked.length} of {MAX_HABITS} selected
                  </p>
                </div>
              )}

              {step === 4 && (
                <div>
                  <StepHeading
                    headingRef={headingRef}
                    sub="Two ways to begin. Either way, you can change your mind later."
                  >
                    {name.trim() ? `You’re all set, ${name.trim()}!` : 'You’re all set!'}
                  </StepHeading>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => finish(true)}
                      className="card group flex flex-col items-start gap-3 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-lift"
                    >
                      <span
                        className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary"
                        aria-hidden
                      >
                        <Database className="size-5" />
                      </span>
                      <span className="font-display text-lg font-semibold">Load demo data</span>
                      <span className="text-sm text-fg-muted">
                        90 days of realistic history so every screen comes alive — you can reset it
                        any time in Settings.
                      </span>
                      <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-primary">
                        Explore Sprig{' '}
                        <ArrowRight
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => finish(false)}
                      className="card group flex flex-col items-start gap-3 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-lift"
                    >
                      <span
                        className="grid size-11 place-items-center rounded-xl bg-success-soft text-success-strong"
                        aria-hidden
                      >
                        <Sprout className="size-5" />
                      </span>
                      <span className="font-display text-lg font-semibold">Start fresh</span>
                      <span className="text-sm text-fg-muted">
                        {picked.length
                          ? `Begin today with your ${picked.length} selected habit${picked.length === 1 ? '' : 's'}.`
                          : 'Begin with a clean slate and add your own habits.'}
                      </span>
                      <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-primary">
                        Plant my garden{' '}
                        <ArrowRight
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <Button variant="ghost" onClick={back}>
              <ArrowLeft aria-hidden /> Back
            </Button>
          ) : (
            <span />
          )}
          {step < STEPS.length - 1 && (
            <Button size="lg" onClick={next}>
              {step === 0
                ? 'Get started'
                : step === 3 && !picked.length
                  ? 'Skip for now'
                  : 'Continue'}{' '}
              <ArrowRight aria-hidden />
            </Button>
          )}
        </footer>
      </div>
    </div>
  );
}
