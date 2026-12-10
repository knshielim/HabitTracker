import { Bell, Heart, Plus, Search, Settings2, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { CheckToggle } from '@/components/CheckToggle';
import { HabitIcon } from '@/components/HabitIcon';
import { HexBadge } from '@/components/HexBadge';
import { CalendarIllustration, ChartIllustration, JournalIllustration, PlantIllustration, SearchIllustration, TrophyIllustration } from '@/components/Illustrations';
import { FlameBloomDoodle, Hills, SeedlingsDoodle, SproutDoodle, SunDoodle, WateringCanDoodle } from '@/components/Doodles';
import { Logo, Logomark } from '@/components/Logo';
import { SeedPacket } from '@/components/SeedPacket';
import { Vine } from '@/components/Vine';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Kbd } from '@/components/ui/misc';
import { ProgressBar, ProgressRing } from '@/components/ui/progress';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ACCENTS } from '@/features/settings/pickers';
import { HABIT_COLOR_KEYS, HABIT_COLORS } from '@/lib/colors';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { useSettings, useStore } from '@/store/store';
import { ALL_TOKENS, channelsToHex, readComputed, readRuleVars, TOKEN_GROUPS } from './tokens';

const SECTIONS = [
  ['brand', 'Brand'],
  ['signature', 'Signature'],
  ['colour', 'Colour tokens'],
  ['accents', 'Accents'],
  ['palette', 'Habit palette'],
  ['type', 'Typography'],
  ['buttons', 'Buttons'],
  ['forms', 'Form controls'],
  ['surfaces', 'Cards & badges'],
  ['progress', 'Progress'],
  ['gamification', 'Badges & check-offs'],
  ['illustrations', 'Illustrations'],
  ['shape', 'Radius & shadow'],
  ['motion', 'Motion'],
] as const;

function DSection({ id, title, note, children }: { id: string; title: string; note: ReactNode; children: ReactNode }) {
  return (
    <section id={`ds-${id}`} aria-labelledby={`ds-${id}-h`} className="scroll-mt-24 lg:scroll-mt-8">
      <div className="mb-3">
        <h2 id={`ds-${id}-h`} className="font-display text-xl font-bold tracking-tight">
          {title}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-fg-muted">{note}</p>
      </div>
      {children}
    </section>
  );
}

function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="size-10 shrink-0 rounded-md border border-border shadow-xs" style={{ background: `rgb(var(--${name}))` }} aria-hidden />
      <span className="min-w-0">
        <code className="block truncate text-xs font-semibold text-fg">--{name}</code>
        <span className="block font-mono text-2xs text-fg-muted">{value ? `${channelsToHex(value)} · ${value}` : '—'}</span>
      </span>
    </li>
  );
}

/** Light + dark token panels. Values are read live from computed styles on each panel. */
function TokenPanels() {
  const { accent, theme } = useSettings();
  const [tick, setTick] = useState(0);
  const [lightEl, setLightEl] = useState<HTMLDivElement | null>(null);
  const [darkEl, setDarkEl] = useState<HTMLDivElement | null>(null);
  const [values, setValues] = useState<{ light: Record<string, string>; dark: Record<string, string> }>({ light: {}, dark: {} });

  useEffect(() => {
    const mo = new MutationObserver(() => setTick((t) => t + 1));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-accent'] });
    return () => mo.disconnect();
  }, []);

  // Force the light palette (the app may be in dark mode) by inlining the :root tokens.
  const lightVars = useMemo(() => {
    void tick;
    return { ...readRuleVars(':root'), ...(accent !== 'fern' && accent !== 'leaf' ? readRuleVars(`[data-accent='${accent}']`) : {}) } as CSSProperties;
  }, [accent, tick]);

  useEffect(() => {
    if (!lightEl || !darkEl) return;
    const id = requestAnimationFrame(() => setValues({ light: readComputed(lightEl, ALL_TOKENS), dark: readComputed(darkEl, ALL_TOKENS) }));
    return () => cancelAnimationFrame(id);
  }, [lightEl, darkEl, lightVars, theme, tick]);

  const panel = (mode: 'light' | 'dark') => (
    <div
      ref={mode === 'light' ? setLightEl : setDarkEl}
      className={cn('rounded-lg border border-border bg-bg p-4 text-fg sm:p-5', mode === 'dark' && 'dark')}
      data-accent={mode === 'dark' && accent !== 'fern' && accent !== 'leaf' ? accent : undefined}
      style={mode === 'light' ? { ...lightVars, colorScheme: 'light' } : { colorScheme: 'dark' }}
    >
      <p className="mb-4 flex items-center gap-2 text-sm font-semibold">
        <span className={cn('size-2.5 rounded-full', mode === 'light' ? 'bg-warning' : 'bg-info')} aria-hidden />
        {mode === 'light' ? 'Light' : 'Dark'}
      </p>
      <div className="space-y-5">
        {TOKEN_GROUPS.map((g) => (
          <div key={g.label}>
            <h3 className="mb-2 text-2xs font-semibold uppercase tracking-wider text-fg-subtle">{g.label}</h3>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {g.tokens.map((t) => (
                <Swatch key={t} name={t} value={values[mode][t] ?? ''} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );

  return <div className="grid gap-4 xl:grid-cols-2">{panel('light')}{panel('dark')}</div>;
}

const TYPE_SCALE: { cls: string; label: string; sample: string; display?: boolean }[] = [
  { cls: 'text-4xl font-bold', label: 'Display · 36/40 · Bold', sample: 'Tiny habits. Real growth.', display: true },
  { cls: 'text-[1.75rem] font-bold', label: 'H1 · 28 · Bold', sample: 'Good morning, Keisha', display: true },
  { cls: 'text-xl font-bold', label: 'H2 · 20 · Bold', sample: 'This week at a glance', display: true },
  { cls: 'text-base font-semibold', label: 'H3 · 16 · Semibold', sample: 'Morning routine', display: true },
  { cls: 'text-base', label: 'Body L · 16', sample: 'Small steps, repeated, become who you are.' },
  { cls: 'text-sm', label: 'Body · 14', sample: 'Check off a habit to grow your streak and your plant buddy.' },
  { cls: 'text-xs text-fg-muted', label: 'Caption · 12', sample: 'Updated just now · 3 of 5 done' },
  { cls: 'text-2xs font-semibold uppercase tracking-wider text-fg-subtle', label: 'Overline · 11', sample: 'Insights' },
];

const ILLUSTRATIONS: [string, ComponentType<{ className?: string }>][] = [
  ['Plant', PlantIllustration],
  ['Calendar', CalendarIllustration],
  ['Trophy', TrophyIllustration],
  ['Journal', JournalIllustration],
  ['Chart', ChartIllustration],
  ['Search', SearchIllustration],
];

const BUTTON_VARIANTS = ['primary', 'secondary', 'soft', 'ghost', 'danger', 'link'] as const;
const BUTTON_SIZES = ['sm', 'md', 'lg'] as const;
const BADGE_TONES = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'] as const;
const RADII = ['sm', 'md', 'lg', 'xl', '2xl', 'leaf'] as const;
const DOODLES: [string, ComponentType<{ className?: string }>][] = [
  ['Sprout', SproutDoodle],
  ['Sun', SunDoodle],
  ['Flame bloom', FlameBloomDoodle],
  ['Watering can', WateringCanDoodle],
  ['Seedlings', SeedlingsDoodle],
];
const SHADOWS = ['xs', 'card', 'lift', 'pop'] as const;
const DURATIONS = [
  { token: '--dur-fast', ms: 120, use: 'Hover, press, small toggles' },
  { token: '--dur-base', ms: 200, use: 'Switches, tabs, dropdowns' },
  { token: '--dur-slow', ms: 360, use: 'Progress fills, panels, page elements' },
];
const EASINGS = [
  { token: '--ease-out', value: 'cubic-bezier(0.22, 1, 0.36, 1)', use: 'Default — confident and calm' },
  { token: '--ease-spring', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', use: 'Celebrations — check-offs, badges' },
];

function MotionDemo() {
  const [on, setOn] = useState(false);
  return (
    <Card>
      <CardBody className="space-y-5">
        <Button variant="secondary" size="sm" onClick={() => setOn((v) => !v)} aria-pressed={on}>
          <Sparkles aria-hidden /> {on ? 'Reset' : 'Play'} motion demo
        </Button>
        <div className="space-y-4">
          {[...DURATIONS.map((d) => ({ label: `${d.token} · ${d.ms}ms`, use: d.use, dur: `var(${d.token})`, ease: 'var(--ease-out)' })), ...EASINGS.map((e) => ({ label: `${e.token}`, use: `${e.use} · ${e.value}`, dur: '600ms', ease: `var(${e.token})` }))].map((m) => (
            <div key={m.label}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
                <code className="font-semibold">{m.label}</code>
                <span className="text-fg-muted">{m.use}</span>
              </div>
              <div className="relative h-7 rounded-full bg-surface-2">
                <span
                  className="absolute top-1 size-5 rounded-full bg-primary shadow-xs"
                  style={{ left: on ? 'calc(100% - 1.5rem)' : '0.25rem', transitionProperty: 'left', transitionDuration: m.dur, transitionTimingFunction: m.ease }}
                  aria-hidden
                />
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-fg-muted">All motion is disabled when the user prefers reduced motion; framer-motion uses <code>reducedMotion=&quot;user&quot;</code> app-wide.</p>
      </CardBody>
    </Card>
  );
}

function FormsDemo() {
  const [sw, setSw] = useState(true);
  const [seg, setSeg] = useState<'day' | 'week' | 'month'>('week');
  return (
    <Card>
      <CardBody className="grid gap-5 md:grid-cols-2">
        <Field label="Habit name" hint="Short and specific works best.">
          {(p) => <Input {...p} placeholder="e.g. Read 20 minutes" />}
        </Field>
        <Field label="With an error" error="Please give your habit a name.">
          {(p) => <Input {...p} defaultValue="" placeholder="Required" />}
        </Field>
        <Field label="Category">
          {(p) => (
            <Select {...p} defaultValue="learning">
              <option value="health">Health</option>
              <option value="learning">Learning</option>
              <option value="mindfulness">Mindfulness</option>
            </Select>
          )}
        </Field>
        <Field label="Disabled input">
          {(p) => <Input {...p} disabled value="Can’t touch this" readOnly />}
        </Field>
        <Field label="Why does this matter?" className="md:col-span-2">
          {(p) => <Textarea {...p} placeholder="Future me will thank me because…" />}
        </Field>
        <div className="flex items-center gap-3">
          <Switch id="ds-switch" checked={sw} onCheckedChange={setSw} />
          <label htmlFor="ds-switch" className="text-sm font-medium">
            Switch ({sw ? 'on' : 'off'})
          </label>
          <Switch disabled aria-label="Disabled switch" />
        </div>
        <div>
          <Segmented
            label="Range"
            value={seg}
            onChange={setSeg}
            options={[
              { value: 'day', label: 'Day' },
              { value: 'week', label: 'Week' },
              { value: 'month', label: 'Month' },
            ]}
          />
        </div>
        <Tabs defaultValue="today" className="md:col-span-2">
          <TabsList aria-label="Example tabs">
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="week">This week</TabsTrigger>
            <TabsTrigger value="all">All time</TabsTrigger>
          </TabsList>
          <TabsContent value="today" className="mt-3 text-sm text-fg-muted">
            Tabs switch between views of the same content. Use arrow keys to move between them.
          </TabsContent>
          <TabsContent value="week" className="mt-3 text-sm text-fg-muted">
            You’ve completed 23 of 28 habits this week. 🎉
          </TabsContent>
          <TabsContent value="all" className="mt-3 text-sm text-fg-muted">
            1,284 check-ins since you planted your first habit.
          </TabsContent>
        </Tabs>
      </CardBody>
    </Card>
  );
}

function CheckDemo() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(true);
  return (
    <div className="flex flex-wrap items-center gap-5">
      {[
        { el: <CheckToggle checked={a} onToggle={() => setA((v) => !v)} label="Interactive check" />, cap: 'Interactive' },
        { el: <CheckToggle checked={b} onToggle={() => setB((v) => !v)} label="Checked" color="rgb(var(--primary))" />, cap: 'Checked' },
        { el: <CheckToggle checked={false} onToggle={() => undefined} label="Partial progress" partial={0.6} />, cap: 'Partial 60%' },
        { el: <CheckToggle checked={false} onToggle={() => undefined} label="Rest day" variant="skip" />, cap: 'Rest day' },
        { el: <CheckToggle checked={false} onToggle={() => undefined} label="Frozen" variant="frozen" />, cap: 'Frozen' },
        { el: <CheckToggle checked onToggle={() => undefined} label="Large" size={44} color="#f97316" />, cap: '44px' },
        { el: <CheckToggle checked={false} onToggle={() => undefined} label="Disabled" disabled />, cap: 'Disabled' },
      ].map((x) => (
        <div key={x.cap} className="flex flex-col items-center gap-1.5">
          {x.el}
          <span className="text-2xs text-fg-muted">{x.cap}</span>
        </div>
      ))}
    </div>
  );
}

export default function DesignPage() {
  const settings = useSettings();
  const updateSettings = useStore((s) => s.updateSettings);

  const jump = (id: string) => {
    const el = document.getElementById(`ds-${id}`);
    el?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    window.setTimeout(() => document.getElementById(`ds-${id}-h`)?.focus({ preventScroll: true }), 300);
  };

  return (
    <div className="[&_h2]:outline-none">
      <PageHeader eyebrow="Design system" title="Sprig, by design" subtitle="The tokens, components and principles behind every screen. Everything here is live — switch themes and accents to see it adapt." />

      <nav aria-label="Design system sections" className="mb-8 flex flex-wrap gap-1.5">
        {SECTIONS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => jump(id)} className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-fg-muted transition-colors hover:border-primary hover:text-primary">
            {label}
          </button>
        ))}
      </nav>

      <div className="space-y-12">
        <DSection id="brand" title="Brand" note="The logomark is a check-off whose tip sprouts a leaf: every tiny completed habit is the start of something growing. Keep clear space of ¼ the mark’s width around it.">
          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <Card className="relative overflow-hidden">
              <Hills className="absolute inset-x-0 bottom-0 h-12 w-full" />
              <CardBody className="relative space-y-5 pb-14">
                <Logo size={48} className="[&>span:last-child]:text-4xl" />
                <p className="font-display text-2xl font-bold tracking-tight">Tiny habits. Real growth.</p>
                <p className="max-w-prose text-sm text-fg-muted">
                  Sprig is warm, encouraging and never guilt-trippy. We celebrate showing up, treat missed days as fresh starts and keep your data private. Copy is short, kind and
                  specific — like a friend who happens to love spreadsheets.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="primary">Warm</Badge>
                  <Badge tone="success">Encouraging</Badge>
                  <Badge tone="info">Private</Badge>
                  <Badge>Playful, not childish</Badge>
                </div>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Logomark sizes" subtitle="16 · 32 · 64 px — one SVG, crisp at every size." as="h3" />
              <CardBody className="flex flex-wrap items-end gap-6">
                {[16, 32, 64].map((s) => (
                  <div key={s} className="flex flex-col items-center gap-2">
                    <Logomark size={s} />
                    <code className="text-2xs text-fg-muted">{s}px</code>
                  </div>
                ))}
                <div className="flex flex-col items-center gap-2 rounded-lg bg-[#0f1714] p-3">
                  <Logo size={28} className="[&>span:last-child]:text-white" />
                  <code className="text-2xs text-white/70">On dark</code>
                </div>
              </CardBody>
            </Card>
          </div>
        </DSection>

        <DSection id="signature" title="Signature: the vine" note="Sunrise Garden's signature. A hand-drawn stem underlines every page title; on the dashboard it sprouts one leaf per sixth of today's habits completed, with a sun-gold bud when the day is done. Leaf-shaped cards, seed packets and doodles carry the same hand.">
          <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
            <Card>
              <CardHeader title="The vine grows with your day" subtitle="progress = 0, ⅓, ⅔, 1" as="h3" />
              <CardBody className="space-y-4">
                {[0, 1 / 3, 2 / 3, 1].map((p) => (
                  <div key={p} className="flex items-center gap-4">
                    <code className="w-10 text-2xs text-fg-muted">{Math.round(p * 100)}%</code>
                    <Vine progress={p} animate={false} className="h-[18px] w-[190px]" />
                  </div>
                ))}
              </CardBody>
            </Card>
            <SeedPacket doodle={<SproutDoodle />} tone="leaf" className="self-start" label="Seed packet" value="3/6" sub="Stat tile: tint, big Fraunces number, a doodle peeking in." subTone="success" />
          </div>
          <Card className="relative mt-4 overflow-hidden pb-10">
            <CardHeader title="Doodles" subtitle="Original SVG, drawn with theme tokens so they shift between sunrise and night." as="h3" />
            <CardBody>
              <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5">
                {DOODLES.map(([name, D]) => (
                  <li key={name} className="flex flex-col items-center gap-2">
                    <D className="size-16" />
                    <span className="text-xs font-medium text-fg-muted">{name}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
            <Hills className="absolute inset-x-0 bottom-0 h-10 w-full" />
          </Card>
        </DSection>

        <DSection id="colour" title="Colour tokens" note="Colours are RGB-channel CSS variables so Tailwind can apply opacity (bg-primary/15). Use semantic names, never raw hex. Every text/background pairing meets WCAG AA. Values below are read live from computed styles.">
          <TokenPanels />
        </DSection>

        <DSection id="accents" title="Accent options" note="Users can re-tint the primary colour. Accents swap --primary, --primary-strong and --primary-soft for both light and dark themes; everything else stays put.">
          <div role="radiogroup" aria-label="Try an accent" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ACCENTS.map((a) => {
              const on = settings.accent === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => updateSettings({ accent: a.id })}
                  className={cn('card overflow-hidden text-left transition-all hover:-translate-y-0.5 hover:shadow-lift', on && 'ring-2 ring-primary')}
                >
                  <span className="flex h-14" aria-hidden>
                    <span className="flex-1" style={{ background: a.swatch }} />
                    <span className="flex-1" style={{ background: a.dark }} />
                  </span>
                  <span className="block px-3 py-2">
                    <span className="block text-sm font-semibold">
                      {a.label} {a.id === 'fern' && <span className="text-2xs font-medium text-fg-muted">(default)</span>}
                    </span>
                    <code className="text-2xs text-fg-muted">
                      {a.swatch} / {a.dark}
                    </code>
                  </span>
                </button>
              );
            })}
          </div>
        </DSection>

        <DSection id="palette" title="Habit palette" note="Ten colours for habits. fg tints icons and charts, text is the AA-safe tone for labels on light surfaces, darkFg is used in dark mode.">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {HABIT_COLOR_KEYS.map((k) => {
              const c = HABIT_COLORS[k];
              return (
                <li key={k} className="card p-3">
                  <div className="flex items-center gap-2">
                    <HabitIcon emoji="🌱" color={k} size="sm" />
                    <span className="text-sm font-semibold dark:hidden" style={{ color: c.text }}>
                      {c.label}
                    </span>
                    <span className="hidden text-sm font-semibold dark:inline" style={{ color: c.darkFg }}>
                      {c.label}
                    </span>
                  </div>
                  <div className="mt-3 flex gap-1" aria-hidden>
                    {[c.fg, c.text, c.darkFg].map((x, i) => (
                      <span key={i} className="h-6 flex-1 rounded" style={{ background: x }} />
                    ))}
                  </div>
                  <code className="mt-1.5 block text-2xs text-fg-muted">
                    {c.fg} · {c.text} · {c.darkFg}
                  </code>
                </li>
              );
            })}
          </ul>
        </DSection>

        <DSection id="type" title="Typography" note="Fraunces (display, SOFT axis up) gives headings and big numbers a warm, hand-set character; Plus Jakarta Sans (UI) keeps body copy friendly and readable. Use tabular numerals for stats.">
          <Card>
            <CardBody className="divide-y divide-border p-0">
              {TYPE_SCALE.map((t) => (
                <div key={t.label} className="grid gap-1 px-5 py-4 md:grid-cols-[200px_1fr] md:items-baseline">
                  <code className="text-2xs text-fg-muted">
                    {t.label}
                    <span className="block">{t.display ? 'Fraunces' : 'Plus Jakarta Sans'}</span>
                  </code>
                  <p className={cn(t.cls, t.display ? 'font-display tracking-tight' : 'font-sans', 'min-w-0 break-words')}>{t.sample}</p>
                </div>
              ))}
              <div className="grid gap-1 px-5 py-4 md:grid-cols-[200px_1fr] md:items-baseline">
                <code className="text-2xs text-fg-muted">Numerals · tabular</code>
                <p className="tabular font-display text-3xl font-bold">0123456789 · 87%</p>
              </div>
            </CardBody>
          </Card>
        </DSection>

        <DSection id="buttons" title="Buttons" note="One primary action per view. Secondary for alternatives, soft for low-emphasis brand actions, ghost for toolbars, danger only for destructive actions. Icons are 16px.">
          <Card>
            <CardBody className="space-y-4 overflow-x-auto">
              <table className="w-full min-w-[560px] border-separate border-spacing-y-2 text-left">
                <thead>
                  <tr className="text-2xs uppercase tracking-wider text-fg-subtle">
                    <th scope="col" className="w-24 font-semibold">Variant</th>
                    {BUTTON_SIZES.map((s) => (
                      <th key={s} scope="col" className="font-semibold">
                        {s}
                      </th>
                    ))}
                    <th scope="col" className="font-semibold">Disabled</th>
                  </tr>
                </thead>
                <tbody>
                  {BUTTON_VARIANTS.map((v) => (
                    <tr key={v}>
                      <th scope="row" className="text-xs font-medium text-fg-muted">
                        <code>{v}</code>
                      </th>
                      {BUTTON_SIZES.map((s) => (
                        <td key={s}>
                          <Button variant={v} size={s}>
                            {v === 'danger' ? <Trash2 aria-hidden /> : <Plus aria-hidden />} {v === 'danger' ? 'Delete' : 'Add habit'}
                          </Button>
                        </td>
                      ))}
                      <td>
                        <Button variant={v} disabled>
                          Disabled
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-fg-muted">Icon buttons:</span>
                <Button size="icon" aria-label="Add">
                  <Plus aria-hidden />
                </Button>
                <Button size="icon" variant="secondary" aria-label="Search">
                  <Search aria-hidden />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label="Settings">
                  <Settings2 aria-hidden />
                </Button>
                <Button size="icon-sm" variant="soft" aria-label="Favourite">
                  <Heart aria-hidden />
                </Button>
                <span className="ml-2 text-xs text-fg-muted">
                  Keyboard hint: <Kbd>N</Kbd>
                </span>
              </div>
            </CardBody>
          </Card>
        </DSection>

        <DSection id="forms" title="Form controls" note="Every control has a visible label (via Field), a hint or error wired with aria-describedby, and a 4px focus ring in the primary colour.">
          <FormsDemo />
        </DSection>

        <DSection id="surfaces" title="Cards & badges" note="Cards are the main container: a leaf-shaped radius (26 10 26 10), a 1px border and a warm, soft shadow. Interactive cards lift on hover. Badges label status — keep them to one or two words.">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader title="Basic card" subtitle="CardHeader + CardBody" as="h3" />
              <CardBody className="text-sm text-fg-muted">The default container for grouped content.</CardBody>
            </Card>
            <Card interactive>
              <CardHeader title="Interactive card" subtitle="Hover me" as="h3" action={<Badge tone="success">New</Badge>} />
              <CardBody className="text-sm text-fg-muted">Lifts 2px with a deeper shadow to signal it’s clickable.</CardBody>
            </Card>
            <Card className="bg-gradient-to-br from-primary-soft to-surface">
              <CardHeader title="Highlight card" subtitle="Soft brand gradient" as="h3" />
              <CardBody className="text-sm text-fg-muted">For celebrations and featured insights — use sparingly.</CardBody>
            </Card>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {BADGE_TONES.map((t) => (
              <Badge key={t} tone={t}>
                {t}
              </Badge>
            ))}
            <Badge tone="warning">🔥 12-day streak</Badge>
            <Badge tone="info">🧊 2 freezes</Badge>
          </div>
        </DSection>

        <DSection id="progress" title="Progress" note="Bars for linear progress (week, challenge), rings for daily completion. Both expose role=progressbar or an aria-label.">
          <Card>
            <CardBody className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                {[25, 60, 100].map((v) => (
                  <div key={v}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{v === 100 ? 'Complete' : 'In progress'}</span>
                      <span className="tabular text-fg-muted">{v}%</span>
                    </div>
                    <ProgressBar value={v} label={`Example ${v}%`} color={v === 100 ? 'rgb(var(--success))' : undefined} />
                  </div>
                ))}
                <ProgressBar value={45} size="sm" label="Small 45%" color={HABIT_COLORS.orange.fg} />
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <ProgressRing value={30} label="30% done" />
                <ProgressRing value={72} size={64} stroke={7} label="72% done">
                  <span className="tabular text-sm font-bold">72%</span>
                </ProgressRing>
                <ProgressRing value={100} size={88} stroke={9} color="rgb(var(--success))" label="All done">
                  <span className="text-2xl" aria-hidden>
                    🎉
                  </span>
                </ProgressRing>
              </div>
            </CardBody>
          </Card>
        </DSection>

        <DSection id="gamification" title="Badges & check-offs" note="Hex badges represent achievements (locked ones show progress). The check toggle is the most-used control in the app — it’s big, round and satisfying, with a drawn checkmark and a leaf that sprouts when it’s done.">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader title="HexBadge" as="h3" />
              <CardBody className="flex flex-wrap items-end gap-4">
                <HexBadge emoji="🔥" color="#f97316" />
                <HexBadge emoji="🌱" color="#5aa565" />
                <HexBadge emoji="🏆" color="#f59e0b" size={80} />
                <HexBadge emoji="📚" color="#7c6cf2" size={48} />
                <HexBadge emoji="🧘" color="#14b8a6" locked progress={0.6} />
                <HexBadge emoji="💎" color="#0ea5e9" locked />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="CheckToggle" subtitle="Try the first two" as="h3" />
              <CardBody>
                <CheckDemo />
              </CardBody>
            </Card>
          </div>
        </DSection>

        <DSection id="illustrations" title="Empty-state illustrations" note="Original inline SVGs built from theme tokens, so they adapt to dark mode and accent colours. Pair with one sentence of encouragement and one clear action.">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ILLUSTRATIONS.map(([name, Ill]) => (
              <li key={name} className="card flex flex-col items-center gap-2 p-4">
                <Ill className="w-full max-w-[140px]" />
                <span className="text-xs font-medium text-fg-muted">{name}</span>
              </li>
            ))}
          </ul>
        </DSection>

        <DSection id="shape" title="Radius & shadow" note="Rounded, soft and layered. Cards use the leaf radius; controls stay symmetrical so they read as controls. Shadows are subtle in light mode and deeper in dark mode so cards still separate.">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title="Radius" as="h3" />
              <CardBody className="flex flex-wrap gap-4">
                {RADII.map((r) => (
                  <div key={r} className="flex flex-col items-center gap-1.5">
                    <span className="size-16 border-2 border-primary bg-primary-soft" style={{ borderRadius: `var(--radius-${r})` }} aria-hidden />
                    <code className="text-2xs text-fg-muted">--radius-{r}</code>
                  </div>
                ))}
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Shadow" as="h3" />
              <CardBody className="flex flex-wrap gap-5 bg-bg">
                {SHADOWS.map((s) => (
                  <div key={s} className="flex flex-col items-center gap-2">
                    <span className="size-16 rounded-lg bg-surface" style={{ boxShadow: `var(--shadow-${s})` }} aria-hidden />
                    <code className="text-2xs text-fg-muted">--shadow-{s}</code>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>
        </DSection>

        <DSection id="motion" title="Motion & feedback" note="Motion explains what changed — it never decorates. Three durations, two easings. Toasts confirm actions and offer undo.">
          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <MotionDemo />
            <Card>
              <CardHeader title="Toasts" subtitle="Bottom of the screen, auto-dismiss, max 4." as="h3" />
              <CardBody className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => toast({ title: 'Habit checked off', emoji: '✅', tone: 'success' })}>
                  <Bell aria-hidden /> Success
                </Button>
                <Button variant="secondary" size="sm" onClick={() => toast({ title: '7-day streak!', emoji: '🔥', description: 'A whole week of showing up. Proud of you.', tone: 'celebrate' })}>
                  Celebrate
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toast({ title: 'Habit deleted', emoji: '🗑️', action: { label: 'Undo', onClick: () => toast({ title: 'Restored', emoji: '🌱' }) } })}
                >
                  With undo
                </Button>
                <Button variant="secondary" size="sm" onClick={() => toast({ title: 'Something went wrong', description: 'Nothing was lost — please try again.', tone: 'danger' })}>
                  Error
                </Button>
              </CardBody>
            </Card>
          </div>
        </DSection>
      </div>
    </div>
  );
}
