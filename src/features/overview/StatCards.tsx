import { CountUp } from '@/components/ui/misc';
import { FlameBloomDoodle, SeedlingsDoodle, SproutDoodle, SunDoodle } from '@/components/Doodles';
import { SeedPacket } from '@/components/SeedPacket';
import { t } from '@/lib/i18n/en';

const Unit = ({ children }: { children: string }) => <span className="ml-1 font-sans text-sm font-semibold tracking-normal text-fg-muted">{children}</span>;

export function StatCards({ done, due, streak, best, rate, total, active }: { done: number; due: number; streak: number; best: number; rate: number; total: number; active: number }) {
  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <SeedPacket
        doodle={<SproutDoodle />}
        tone="leaf"
        label={t.stats.completed}
        value={<><CountUp value={done} /><span className="text-xl font-medium text-fg-muted sm:text-2xl">/{due}</span></>}
        sub={due === 0 ? t.stats.nothingDue : done === due ? t.stats.allDone : t.stats.keepItUp}
        subTone="success"
      />
      <SeedPacket doodle={<FlameBloomDoodle />} tone="flame" label={t.stats.streak} value={<><CountUp value={streak} /><Unit>{streak === 1 ? 'day' : 'days'}</Unit></>} sub={t.stats.best(best)} tilt="rotate-6" />
      <SeedPacket doodle={<SunDoodle />} tone="sun" label={t.stats.successRate} value={<><CountUp value={rate} /><Unit>%</Unit></>} sub={t.stats.thisMonth} />
      <SeedPacket doodle={<SeedlingsDoodle />} tone="pond" label={t.stats.total} value={<CountUp value={total} />} sub={t.stats.active(active)} tilt="-rotate-3" />
    </section>
  );
}
