import {
  BellRing,
  Bot,
  CalendarDays,
  Database,
  Info,
  Palette,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { cn } from '@/lib/utils';
import { AiSection } from './AiSection';
import { DataSection } from './DataSection';
import { ProfilesSection } from './ProfilesSection';
import {
  AboutSection,
  AppearanceSection,
  DaysSection,
  ProfileSection,
  RemindersSection,
} from './sections';
import { t } from '@/lib/i18n/en';

const c = t.settings.nav;

const NAV: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'profile', label: c.items.profile, icon: UserRound },
  { id: 'appearance', label: c.items.appearance, icon: Palette },
  { id: 'days', label: c.items.days, icon: CalendarDays },
  { id: 'reminders', label: c.items.reminders, icon: BellRing },
  { id: 'ai', label: c.items.ai, icon: Bot },
  { id: 'data', label: c.items.data, icon: Database },
  { id: 'profiles', label: c.items.profiles, icon: Users },
  { id: 'about', label: c.items.about, icon: Info },
];

function scrollToSection(id: string, smooth = true) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' });
}

/** Tracks which section is currently in view for the mini-nav highlight. */
function useActiveSection(initial: string) {
  const [active, setActive] = useState(initial);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = NAV.find((n) => seen.get(n.id));
        if (first) setActive(first.id);
      },
      { rootMargin: '-15% 0px -65% 0px' },
    );
    for (const n of NAV) {
      const el = document.getElementById(n.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  return [active, setActive] as const;
}

export default function SettingsPage() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const target = hash.replace(/^#/, '');
  const [active, setActive] = useActiveSection(
    NAV.some((n) => n.id === target) ? target : 'profile',
  );

  // Deep links: HashRouter URLs look like `#/settings#ai`; react-router exposes `#ai` as location.hash.
  useEffect(() => {
    if (!target || !NAV.some((n) => n.id === target)) return;
    const id = window.setTimeout(() => {
      scrollToSection(target);
      setActive(target);
    }, 50);
    return () => window.clearTimeout(id);
  }, [target, setActive]);

  const go = (e: MouseEvent, id: string) => {
    e.preventDefault();
    setActive(id);
    if (target === id) scrollToSection(id);
    else navigate({ hash: id }, { replace: true });
    // Move focus to the section heading for keyboard and screen-reader users.
    window.setTimeout(
      () => document.getElementById(`${id}-heading`)?.focus({ preventScroll: true }),
      350,
    );
  };

  const link = (n: (typeof NAV)[number], compact: boolean) => (
    <a
      key={n.id}
      href={`#/settings#${n.id}`}
      onClick={(e) => go(e, n.id)}
      aria-current={active === n.id ? 'true' : undefined}
      className={cn(
        'flex items-center gap-2.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors',
        compact ? 'px-3 py-1.5' : 'px-3 py-2',
        active === n.id
          ? 'bg-primary-soft text-primary'
          : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
      )}
    >
      <n.icon className="size-4 shrink-0" aria-hidden />
      {n.label}
    </a>
  );

  return (
    <div>
      <PageHeader
        eyebrow={t.pages.settings.eyebrow}
        title={t.pages.settings.title}
        subtitle={t.pages.settings.subtitle}
      />
      <nav
        aria-label={c.mobileLabel}
        className="scrollbar-thin -mx-4 mb-4 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,black_82%,transparent)] lg:hidden"
      >
        {/* The fade on the right hints that the row scrolls; the end padding lets the last tab clear it. */}
        <div className="flex w-max gap-1 pr-12">{NAV.map((n) => link(n, true))}</div>
      </nav>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] xl:gap-8">
        <nav aria-label={c.label} className="hidden lg:block">
          <div className="sticky top-8 space-y-0.5">{NAV.map((n) => link(n, false))}</div>
        </nav>
        <div className="min-w-0 max-w-3xl space-y-6 [&_h2]:outline-none">
          <ProfileSection />
          <AppearanceSection />
          <DaysSection />
          <RemindersSection />
          <AiSection />
          <DataSection />
          <ProfilesSection />
          <AboutSection />
        </div>
      </div>
    </div>
  );
}
