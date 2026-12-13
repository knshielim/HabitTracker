import { Flame, Share2 } from 'lucide-react';
import { lazy, Suspense, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { Card, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/misc';
import { Tooltip } from '@/components/ui/tooltip';
import { YearHeatmap } from '@/components/YearHeatmap';
import { Vine } from '@/components/Vine';
import { tipForDate } from '@/data/quotes';
import { useToday } from '@/hooks/useToday';
import { addDays, formatDate, greeting, startOfMonthKey } from '@/lib/date';
import { dayRatio, globalStreak, rangeRatio } from '@/lib/habits/stats';
import { t } from '@/lib/i18n/en';
import { generateInsights } from '@/lib/insights/engine';
import type { DateKey } from '@/lib/types';
import { useData } from '@/store/store';
import { useUI } from '@/store/ui';
import { BreakBanner } from '@/features/breaks/BreakBanner';
import { WelcomeBack } from './WelcomeBack';
import { BackupNudge } from './BackupNudge';
import { AchievementsCard } from './AchievementsCard';
import { CompanionCard } from './CompanionCard';
import { DateNavigator } from './DateNavigator';
import { InsightBanner } from './InsightBanner';
import { StatCards } from './StatCards';
import { StreaksCard } from './StreaksCard';
import { TodayCard } from './TodayCard';

// The two chart cards pull in Recharts (~100 KB gzipped). Loading them separately lets the
// checklist, stats and Pip paint first; the charts slot in a moment later.
const WeeklyCard = lazy(() => import('./WeeklyCard').then((m) => ({ default: m.WeeklyCard })));
const MonthlyCard = lazy(() => import('./MonthlyCard').then((m) => ({ default: m.MonthlyCard })));

function ChartCardSkeleton({ title, height }: { title: string; height: number }) {
  return (
    <Card className="flex flex-col" aria-busy="true">
      <CardHeader title={title} />
      <div className="flex flex-1 items-end gap-3 px-5 pb-5" style={{ minHeight: height }} aria-hidden>
        {[52, 70, 44, 82, 64, 90, 58].map((h, i) => (
          <Skeleton key={i} className="flex-1 rounded-full" style={{ height: `${h}%` }} />
        ))}
      </div>
    </Card>
  );
}

const fade = (i: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] } });

export default function OverviewPage() {
  const data = useData();
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const backfill = data.profile.settings.backfillDays;
  const raw = params.get('date');
  const date: DateKey = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && raw <= today && raw >= addDays(today, -backfill) ? raw : today;
  const setDate = (d: DateKey) => setParams(d === today ? {} : { date: d }, { replace: true });
  const ws = data.profile.settings.weekStart;

  const stats = useMemo(() => {
    const day = dayRatio(data.habits, data.checkIns, date, ws);
    const streak = globalStreak(data.checkIns, today);
    const month = rangeRatio(data.habits, data.checkIns, startOfMonthKey(today), today, ws);
    return {
      day,
      streak,
      month,
      total: data.habits.filter((h) => h.status !== 'archived').length,
      active: data.habits.filter((h) => h.status === 'active').length,
    };
  }, [data.habits, data.checkIns, date, today, ws]);
  const topInsight = useMemo(() => generateInsights({ data, today })[0], [data, today]);
  const tip = tipForDate(today);
  const name = data.profile.name || 'friend';

  return (
    <div className="space-y-5 lg:space-y-6">
      <motion.header {...fade(0)} className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-fg-muted">{formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <div className="flex items-center gap-2">
          <Tooltip content={`Best: ${stats.streak.best} days. A day counts when you complete at least one habit.`}>
            <span className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-sm font-semibold shadow-xs" tabIndex={0}>
              <Flame className="size-4 text-warning" aria-hidden /> <span className="sm:hidden">{stats.streak.current}<span className="sr-only"> day streak</span></span><span className="hidden sm:inline">{t.header.streakPill(stats.streak.current)}</span>
            </span>
          </Tooltip>
          <DateNavigator date={date} today={today} backfillDays={backfill} onChange={setDate} />
          <button onClick={() => useUI.getState().set({ share: true })} className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-surface text-fg-muted shadow-xs transition-colors hover:text-primary" aria-label="Share your progress">
            <Share2 className="size-4" />
          </button>
        </div>
      </motion.header>

      <BreakBanner data={data} today={today} />
      {date === today && <WelcomeBack data={data} today={today} />}

      {/* Garden hero: greeting + seed packets on the left, Pip's window on the right (from tablet up; phones get Pip at the end) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_250px] lg:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <motion.div {...fade(1)}>
            <h1 className="font-display text-[1.75rem] font-semibold leading-[1.1] tracking-tight sm:text-[2.6rem]">
              {greeting()}, <span className="italic text-primary">{name}</span>! <span aria-hidden className="inline-block origin-[70%_70%] animate-[sway_2.5s_ease-in-out_2]">👋</span>
            </h1>
            <Vine progress={stats.day.due ? stats.day.done / stats.day.due : 0} className="mt-2 h-[18px] w-[190px]" />
            <p className="mt-2 text-sm text-fg-muted">{t.header.subtitle}</p>
            <p className="mt-3 inline-flex max-w-2xl items-start gap-2 rounded-2xl rounded-tl-sm border border-dashed border-sun/70 bg-sun-soft/60 px-3.5 py-2 text-xs text-fg-muted">
              <span aria-hidden>🌱</span>
              <span>
                <span className="font-semibold text-fg">Today’s focus:</span> {tip.text}
                {tip.author && <span className="text-fg-subtle"> — {tip.author}</span>}
              </span>
            </p>
          </motion.div>
          <motion.div {...fade(2)}>
            <StatCards done={stats.day.done} due={stats.day.due} streak={stats.streak.current} best={stats.streak.best} rate={stats.month.rate} total={stats.total} active={stats.active} />
          </motion.div>
        </div>
        <motion.div {...fade(3)} className="hidden md:block">
          <CompanionCard data={data} today={today} />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        <motion.div {...fade(2)} className="lg:col-span-2 xl:col-span-1 xl:row-span-2 2xl:row-span-1">
          <TodayCard data={data} date={date} today={today} />
        </motion.div>
        <motion.div {...fade(3)}>
          <Suspense fallback={<ChartCardSkeleton title={t.cards.weekly} height={300} />}>
            <WeeklyCard data={data} today={today} date={date} onSelectDay={setDate} />
          </Suspense>
        </motion.div>
        <motion.div {...fade(4)}>
          <StreaksCard data={data} today={today} />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <motion.div {...fade(5)} className="xl:col-span-2">
          <Suspense fallback={<ChartCardSkeleton title={t.cards.monthly} height={260} />}>
            <MonthlyCard data={data} today={today} onSelectDay={(d) => (d >= addDays(today, -backfill) ? setDate(d) : undefined)} />
          </Suspense>
        </motion.div>
        <motion.div {...fade(6)}>
          <AchievementsCard data={data} today={today} />
        </motion.div>
      </div>

      <motion.div {...fade(7)}>
        <InsightBanner insight={topInsight} />
      </motion.div>

      {date === today && <BackupNudge data={data} />}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <motion.div {...fade(8)} className="xl:col-span-3">
          <Card className="h-full">
            <CardHeader title={t.cards.year} subtitle={t.cards.yearSub} action={<Link to="/calendar" className="text-sm font-semibold text-primary hover:underline">{t.cards.openCalendar}</Link>} />
            <div className="p-5">
              <YearHeatmap habits={data.habits} checkIns={data.checkIns} today={today} weekStart={ws} onSelectDay={(d) => (d >= addDays(today, -backfill) ? setDate(d) : useUI.getState().set({ dayPanel: d }))} />
            </div>
          </Card>
        </motion.div>
        <motion.div {...fade(9)} className="md:hidden">
          <CompanionCard data={data} today={today} />
        </motion.div>
      </div>
    </div>
  );
}
