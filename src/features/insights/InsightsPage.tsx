import { motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck, CheckCircle2, Download, Flame, Link2, Plus, Sparkles, Target, TrendingDown, TrendingUp, Trophy } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { HabitIcon } from '@/components/HabitIcon';
import { ChartIllustration } from '@/components/Illustrations';
import { InsightCard } from '@/components/InsightCard';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { CountUp, IconChip } from '@/components/ui/misc';
import { Segmented } from '@/components/ui/segmented';
import { useToday } from '@/hooks/useToday';
import { generateInsights } from '@/lib/insights/engine';
import type { Insight } from '@/lib/insights/types';
import { toast } from '@/lib/toast';
import { downloadFile, plural } from '@/lib/utils';
import { useData } from '@/store/store';
import { useUI } from '@/store/ui';
import { computeInsightsView, habitTrends, RANGES, trackedDays, type InsightsView, type RangeKey } from './compute';
import { CategoryDonut, ChartFigure, CompletionChart, HabitBarsChart, TimeOfDayChart, WeekdayChart } from './InsightCharts';
import { buildWeeklyReport } from './report';

const RANGE_OPTIONS = (Object.keys(RANGES) as RangeKey[]).map((k) => ({ value: k, label: RANGES[k].label, title: `Show ${RANGES[k].long}` }));
const ATTENTION_RULES = new Set(['slipping', 'streak-at-risk', 'overloaded']);
const CORRELATION_RULES = new Set(['habit-pair', 'mood-correlation']);
const INITIAL_GRID = 9;

export default function InsightsPage() {
  const data = useData();
  const today = useToday();
  const [range, setRange] = useState<RangeKey>('30d');
  const [showAll, setShowAll] = useState(false);

  const hasData = data.habits.length > 0 && trackedDays(data) >= 3;
  const view = useMemo(() => (hasData ? computeInsightsView(data, today, range) : null), [data, today, range, hasData]);
  const insights = useMemo(() => (hasData ? generateInsights({ data, today }) : []), [data, today, hasData]);
  const trends = useMemo(() => (hasData ? habitTrends(data, today) : []), [data, today, hasData]);

  const downloadReport = () => {
    const r = buildWeeklyReport(data, today, { insights });
    downloadFile(r.filename, r.html, 'text/html');
    toast({ title: 'Weekly report downloaded', description: `${r.rate}% completion this week — nice work!`, emoji: '📄', tone: 'success' });
  };

  const header = (
    <PageHeader
      title="Insights"
      subtitle="Patterns, trends and gentle nudges from your check-ins — all calculated on your device."
      actions={
        <>
          {hasData && <Segmented label="Date range" value={range} onChange={setRange} options={RANGE_OPTIONS} size="sm" />}
          <Button variant="soft" size="sm" onClick={() => useUI.getState().set({ coach: true })}>
            <Sparkles aria-hidden /> Ask your coach
          </Button>
          {hasData && (
            <Button variant="secondary" size="sm" onClick={downloadReport}>
              <Download aria-hidden /> Weekly report
            </Button>
          )}
        </>
      }
    />
  );

  if (!view) {
    return (
      <div className="mx-auto w-full max-w-[1600px]">
        {header}
        <Card>
          <EmptyState
            illustration={<ChartIllustration />}
            title={data.habits.length ? 'Your insights are sprouting 🌱' : 'No insights… yet!'}
            body={
              data.habits.length
                ? 'Check in for at least three days and Sprig will start spotting your patterns, best days and streaks.'
                : 'Add your first habit and check in for a few days. Sprig will turn your progress into charts, streaks and friendly tips.'
            }
            action={
              <Button onClick={() => useUI.getState().openEditor()}>
                <Plus aria-hidden /> Add a habit
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const attention = insights.filter((i) => ATTENTION_RULES.has(i.rule));
  const improved = insights.find((i) => i.rule === 'most-improved');
  const correlations = insights.filter((i) => CORRELATION_RULES.has(i.rule));
  const grid = showAll ? insights : insights.slice(0, INITIAL_GRID);
  const rangeLong = RANGES[range].long;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      {header}

      <Kpis view={view} rangeLong={rangeLong} />

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartFigure
          className="lg:col-span-2"
          title="Completion over time"
          subtitle={`${view.bucket === 'week' ? 'Weekly' : 'Daily'} completion rate for ${rangeLong}`}
          summary={summarizeSeries(view)}
        >
          <CompletionChart data={view.series} bucket={view.bucket} />
        </ChartFigure>
        <ChartFigure
          title="By category"
          subtitle="Where your check-ins went"
          summary={view.byCategory.length ? `Check-ins by category: ${view.byCategory.map((c) => `${c.label} ${c.share}%`).join(', ')}.` : 'No check-ins in this range yet.'}
        >
          <CategoryDonut data={view.byCategory} total={view.checkIns} />
        </ChartFigure>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartFigure
          title="By habit"
          subtitle="Completion rate, strongest first"
          summary={view.byHabit.length ? `Completion by habit: ${view.byHabit.map((h) => `${h.habit.name} ${h.rate}%`).join(', ')}.` : 'No scheduled habits in this range.'}
        >
          <HabitBarsChart data={view.byHabit} />
        </ChartFigure>
        <ChartFigure
          title="By weekday"
          subtitle={view.bestWeekday ? `${view.bestWeekday.long} is your power day` : 'How each day of the week stacks up'}
          summary={`Completion by weekday: ${view.byWeekday.map((d) => `${d.long} ${d.due ? `${d.rate}%` : 'no data'}`).join(', ')}.`}
        >
          <WeekdayChart data={view.byWeekday} bestDay={view.bestWeekday?.day ?? null} />
        </ChartFigure>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartFigure
          title="By time of day"
          subtitle="When your habits stick best"
          summary={view.byTime.length ? `Completion by time of day: ${view.byTime.map((t) => `${t.label} ${t.rate}%`).join(', ')}.` : 'No active habits.'}
        >
          <TimeOfDayChart data={view.byTime} />
        </ChartFigure>
        <StreakLeaderboard view={view} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <MostImproved insight={improved} trends={trends} />
        <NeedsAttention insights={attention} view={view} />
        <Correlations insights={correlations} />
      </div>

      <section aria-labelledby="all-insights" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="all-insights" className="font-display text-lg font-semibold text-fg">All insights</h2>
            <p className="text-sm text-fg-muted">Ranked by how useful they are right now.</p>
          </div>
          <Badge tone="primary">{plural(insights.length, 'insight')}</Badge>
        </div>
        {insights.length ? (
          <>
            <InsightGrid items={grid} />
            {insights.length > INITIAL_GRID && (
              <div className="flex justify-center">
                <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
                  {showAll ? 'Show fewer' : `Show all ${insights.length} insights`}
                </Button>
              </div>
            )}
          </>
        ) : (
          <Card>
            <EmptyState compact title="Nothing to flag right now" body="Keep checking in — new patterns will appear here as your history grows." />
          </Card>
        )}
      </section>
    </div>
  );
}

function summarizeSeries(v: InsightsView): string {
  if (!v.series.length) return 'No data.';
  const best = v.series.reduce((a, b) => (b.rate > a.rate ? b : a));
  const worst = v.series.reduce((a, b) => (b.rate < a.rate ? b : a));
  return `Overall completion ${v.rate}%. Highest ${v.bucket === 'week' ? 'week' : 'day'}: ${best.full} at ${best.rate}%. Lowest: ${worst.full} at ${worst.rate}%.`;
}

function InsightGrid({ items }: { items: Insight[] }) {
  const reduce = useReducedMotion();
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((i, idx) => (
        <motion.li
          key={i.id}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: reduce ? 0 : Math.min(idx, 8) * 0.03 }}
        >
          <InsightCard insight={i} />
        </motion.li>
      ))}
    </ul>
  );
}

/* ---------------- KPIs ---------------- */
function Kpi({ icon, color, label, value, sub }: { icon: ReactNode; color: string; label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <Card className="flex flex-col items-start gap-2 p-4 sm:flex-row sm:items-center sm:gap-3">
      <IconChip color={color} className="hidden sm:inline-grid">{icon}</IconChip>
      <IconChip color={color} size="sm" className="sm:hidden">{icon}</IconChip>
      <div className="min-w-0">
        <div className="text-xs font-medium leading-tight text-fg-muted sm:truncate">{label}</div>
        <div className="font-display text-xl font-bold leading-tight text-fg sm:text-2xl">{value}</div>
        {sub && <div className="text-xs leading-snug text-fg-subtle sm:truncate">{sub}</div>}
      </div>
    </Card>
  );
}

function Kpis({ view, rangeLong }: { view: InsightsView; rangeLong: string }) {
  return (
    <section aria-label="Key stats" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <Kpi icon={<Target />} color="rgb(var(--primary))" label="Completion rate" value={<CountUp value={view.rate} suffix="%" />} sub={`${view.done}/${view.due} in ${rangeLong}`} />
      <Kpi icon={<CheckCircle2 />} color="rgb(var(--success))" label="Total check-ins" value={<CountUp value={view.checkIns} />} sub={rangeLong} />
      <Kpi icon={<Flame />} color="rgb(var(--warning))" label="Show-up streak" value={plural(view.showUp.current, 'day')} sub={`Best: ${plural(view.showUp.best, 'day')}`} />
      <Kpi icon={<CalendarCheck />} color="rgb(var(--info))" label="Best weekday" value={view.bestWeekday?.long ?? '—'} sub={view.bestWeekday ? `${view.bestWeekday.rate}% completion` : 'Not enough data yet'} />
    </section>
  );
}

/* ---------------- Streak leaderboard ---------------- */
function StreakLeaderboard({ view }: { view: InsightsView }) {
  const top = view.streaks.slice(0, 8);
  const max = Math.max(1, ...top.map((s) => s.streak.best));
  return (
    <Card className="flex flex-col">
      <CardHeader title="Streak leaderboard" subtitle="Current and best streaks per habit" icon={<IconChip color="rgb(var(--warning))" size="sm"><Trophy /></IconChip>} />
      <CardBody className="pt-3">
        {top.length ? (
          <ol className="space-y-2.5">
            {top.map(({ habit, streak }, i) => (
              <li key={habit.id} className="flex items-center gap-3">
                <span className="w-5 text-right text-xs font-semibold tabular-nums text-fg-subtle" aria-hidden>{i + 1}</span>
                <HabitIcon emoji={habit.emoji} color={habit.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-fg">{habit.name}</span>
                    {streak.atRisk && <Badge tone="warning" className="px-1.5 py-0 text-[10px]">at risk</Badge>}
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                    <div className="h-full rounded-full bg-warning" style={{ width: `${(streak.current / max) * 100}%` }} />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-semibold tabular-nums text-fg">
                    <Flame className="mr-0.5 inline size-3.5 text-warning" aria-hidden />
                    {streak.current}
                    <span className="sr-only"> {streak.unit} current streak,</span>
                  </div>
                  <div className="text-[11px] tabular-nums text-fg-subtle">best {plural(streak.best, streak.unit)}</div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-fg-muted">Your streaks will show up here once you start checking in.</p>
        )}
      </CardBody>
    </Card>
  );
}

/* ---------------- Spotlight cards ---------------- */
function SpotlightCard({ title, icon, color, children }: { title: string; icon: ReactNode; color: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col">
      <CardHeader as="h3" title={title} icon={<IconChip color={color} size="sm">{icon}</IconChip>} />
      <CardBody className="flex flex-1 flex-col gap-3 pt-3">{children}</CardBody>
    </Card>
  );
}

function TrendRow({ t }: { t: { habit: InsightsView['streaks'][number]['habit']; before: number; recent: number; delta: number } }) {
  const up = t.delta >= 0;
  return (
    <li className="flex items-center gap-3">
      <HabitIcon emoji={t.habit.emoji} color={t.habit.color} size="xs" />
      <span className="min-w-0 flex-1 truncate text-sm text-fg">{t.habit.name}</span>
      <span className="text-xs tabular-nums text-fg-muted">{t.before}% → {t.recent}%</span>
      <Badge tone={up ? 'success' : 'warning'} className="tabular-nums">{up ? '+' : ''}{t.delta}</Badge>
    </li>
  );
}

function MostImproved({ insight, trends }: { insight?: Insight; trends: ReturnType<typeof habitTrends> }) {
  const risers = trends.filter((t) => t.delta > 0).slice(0, 3);
  return (
    <SpotlightCard title="Most improved" icon={<TrendingUp />} color="rgb(var(--success))">
      {insight && <InsightCard insight={insight} compact className="shadow-none" />}
      {risers.length ? (
        <>
          <p className="text-xs text-fg-muted">Last 2 weeks vs. the 2 weeks before</p>
          <ul className="space-y-2">{risers.map((t) => <TrendRow key={t.habit.id} t={t} />)}</ul>
        </>
      ) : (
        !insight && <p className="text-sm text-fg-muted">Holding steady! Keep going and your improvements will be celebrated here.</p>
      )}
    </SpotlightCard>
  );
}

function NeedsAttention({ insights, view }: { insights: Insight[]; view: InsightsView }) {
  const atRisk = view.streaks.filter((s) => s.streak.atRisk && s.streak.current > 0 && !insights.some((i) => i.habitId === s.habit.id));
  return (
    <SpotlightCard title="Needs attention" icon={<TrendingDown />} color="rgb(var(--warning))">
      {insights.length || atRisk.length ? (
        <>
          {insights.slice(0, 2).map((i) => <InsightCard key={i.id} insight={i} compact className="shadow-none" />)}
          {atRisk.length > 0 && (
            <ul className="space-y-2" aria-label="Streaks at risk today">
              {atRisk.slice(0, 3).map(({ habit, streak }) => (
                <li key={habit.id} className="flex items-center gap-3">
                  <HabitIcon emoji={habit.emoji} color={habit.color} size="xs" />
                  <span className="min-w-0 flex-1 truncate text-sm text-fg">{habit.name}</span>
                  <Badge tone="warning">{plural(streak.current, streak.unit)} at risk</Badge>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p className="text-sm text-fg-muted">All clear — nothing is slipping right now. You’re doing great! 🌿</p>
      )}
    </SpotlightCard>
  );
}

function Correlations({ insights }: { insights: Insight[] }) {
  return (
    <SpotlightCard title="Connections" icon={<Link2 />} color="rgb(var(--primary))">
      {insights.length ? (
        insights.map((i) => <InsightCard key={i.id} insight={i} compact className="shadow-none" />)
      ) : (
        <p className="text-sm text-fg-muted">
          No strong links yet. Log your mood and keep checking in — Sprig will spot habits that go together and how they lift your day.
        </p>
      )}
    </SpotlightCard>
  );
}
