import type { ReactNode } from 'react';
import { CountUp } from '@/components/ui/misc';
import { FlameBloomDoodle, SeedlingsDoodle, SproutDoodle, SunDoodle } from '@/components/Doodles';
import { t } from '@/lib/i18n/en';
import { cn } from '@/lib/utils';

const TONES = {
  leaf: 'bg-primary-soft',
  flame: 'bg-warning-soft',
  sun: 'bg-sun-soft',
  pond: 'bg-info-soft',
} as const;

/** A "seed packet": tinted leaf-shaped tile, big display number, and a hand-drawn doodle peeking in. */
function Packet({ doodle, tone, label, value, suffix, sub, subTone, children, tilt }: { doodle: ReactNode; tone: keyof typeof TONES; label: string; value: number; suffix?: string; sub: ReactNode; subTone?: 'success' | 'muted'; children?: ReactNode; tilt?: string }) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-leaf border border-border/70 p-4 shadow-card transition-all duration-base ease-spring hover:-translate-y-1 hover:shadow-lift sm:p-5',
        TONES[tone],
      )}
    >
      <div className={cn('absolute -right-2 -top-1 size-14 transition-transform duration-slow ease-spring group-hover:-rotate-6 group-hover:scale-110 sm:size-[72px]', tilt)}>{doodle}</div>
      <p className="relative pr-12 text-[11px] font-bold uppercase leading-tight tracking-[0.08em] text-fg-muted sm:text-xs">{label}</p>
      <p className="num relative mt-2 text-[2rem] font-semibold leading-none tracking-tight text-fg sm:text-[2.6rem]">
        <CountUp value={value} />
        {children}
        {suffix && <span className="ml-1 font-sans text-sm font-semibold tracking-normal text-fg-muted">{suffix}</span>}
      </p>
      <p className={cn('relative mt-2 truncate text-xs', subTone === 'success' ? 'font-semibold text-success-strong' : 'text-fg-muted')}>{sub}</p>
    </div>
  );
}

export function StatCards({ done, due, streak, best, rate, total, active }: { done: number; due: number; streak: number; best: number; rate: number; total: number; active: number }) {
  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Packet doodle={<SproutDoodle />} tone="leaf" label={t.stats.completed} value={done} sub={due === 0 ? t.stats.nothingDue : done === due ? t.stats.allDone : t.stats.keepItUp} subTone="success">
        <span className="text-xl font-medium text-fg-muted sm:text-2xl">/{due}</span>
      </Packet>
      <Packet doodle={<FlameBloomDoodle />} tone="flame" label={t.stats.streak} value={streak} suffix={streak === 1 ? 'day' : 'days'} sub={t.stats.best(best)} tilt="rotate-6" />
      <Packet doodle={<SunDoodle />} tone="sun" label={t.stats.successRate} value={rate} suffix="%" sub={t.stats.thisMonth} />
      <Packet doodle={<SeedlingsDoodle />} tone="pond" label={t.stats.total} value={total} sub={t.stats.active(active)} tilt="-rotate-3" />
    </section>
  );
}
