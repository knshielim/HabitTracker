import { t } from '@/lib/i18n/en';
import { formatPlan } from '@/lib/habits/cues';
import { ArrowLeft, Flame, Palmtree, Pause, Pencil, Play, Timer, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, Cell, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { HabitIcon } from '@/components/HabitIcon';
import { EmptyState } from '@/components/EmptyState';
import { SearchIllustration } from '@/components/Illustrations';
import { YearHeatmap } from '@/components/YearHeatmap';
import { ChartTooltipBox, axisProps, gridProps } from '@/components/charts/ChartTooltip';
import { useHabitActions } from '@/hooks/useHabitActions';
import { useToday } from '@/hooks/useToday';
import { CATEGORIES, TIMES_OF_DAY } from '@/lib/categories';
import { HABIT_COLORS } from '@/lib/colors';
import { addDays, formatDate, startOfWeekKey, weekdayNames } from '@/lib/date';
import { getCheckIn, isSuccess, scheduleLabel } from '@/lib/habits/schedule';
import { averageValue, habitRatio, habitWeekdayRates } from '@/lib/habits/stats';
import { computeStreak } from '@/lib/habits/streaks';
import { tuningSuggestion } from '@/lib/habits/tuning';
import { endHabitRestSlots, habitRestRun } from '@/lib/habits/breaks';
import { undoToast } from '@/lib/toast';
import { bestPartner, pairRoutineDraft, sharedRoutine } from '@/lib/insights/pairs';
import { MOODS } from './MoodPicker';
import { LoggedTimeSplit, loggedTimeSummary } from './LoggedTimeSplit';
import { HabitMenu } from './HabitMenu';
import { useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { useFocus } from '@/features/focus/focusStore';
import { toast } from '@/lib/toast';

const DAY_LONG = weekdayNames(0, 'long');
const NOTES_PREVIEW = 6;

/** "Mostly great" style one-liner for the moods logged on a habit. */
function summariseMoods(moods: number[]): string {
  if (!moods.length) return 'no moods yet';
  const counts = [0, 0, 0, 0, 0];
  for (const m of moods) counts[m - 1]++;
  const top = counts.indexOf(Math.max(...counts));
  return `mostly ${MOODS[top].emoji} ${MOODS[top].label.toLowerCase()}`;
}

export default function HabitDetailPage() {
  const { id } = useParams();
  const data = useData();
  const today = useToday();
  const nav = useNavigate();
  const { toggle, setStatus } = useHabitActions();
  const startFocus = useFocus((s) => s.start);
  const [showAllNotes, setShowAllNotes] = useState(false);
  const animate = !useReducedMotion();
  const habit = data.habits.find((h) => h.id === id);
  const ws = data.profile.settings.weekStart;
  const roll = data.profile.settings.dayRolloverHour;

  const stats = useMemo(() => {
    if (!habit) return null;
    const m = data.checkIns;
    const rates = [7, 30, 90, 365].map((n) => ({ n, ...habitRatio(habit, m, addDays(today, -(n - 1)), today, ws) }));
    const wd = habitWeekdayRates(habit, m, addDays(today, -90), today);
    const valid = wd.filter((x) => x.due > 0);
    const best = valid.length ? valid.reduce((a, b) => (b.rate > a.rate ? b : a)) : null;
    const thisWeek = startOfWeekKey(today, ws);
    const trend = Array.from({ length: 12 }, (_, i) => {
      const s = addDays(thisWeek, -(11 - i) * 7);
      const r = habitRatio(habit, m, s, addDays(s, 6) > today ? today : addDays(s, 6), ws);
      return { label: formatDate(s), ...r };
    });
    const notes = Object.values(m).filter((c) => c.habitId === habit.id && (c.note || c.mood)).sort((a, b) => (a.date < b.date ? 1 : -1));
    return { streak: computeStreak(habit, m, today, ws), rates, wd, best, trend, avg: averageValue(habit, m, addDays(today, -29), today), notes, moodSummary: summariseMoods(notes.filter((x) => x.mood).map((x) => x.mood!)), tinyDays: Object.values(m).filter((x) => x.habitId === habit.id && x.tiny && x.completed).length, tuning: tuningSuggestion(habit, m, today), rest: habitRestRun(habit, m, today), logged: habit.type === 'quit' ? null : loggedTimeSummary(habit, m, today, roll), partner: habit.status === 'active' && habit.type !== 'quit' ? bestPartner(habit, data.habits, m, today) : null };
  }, [habit, data.habits, data.checkIns, today, ws, roll]);

  if (!habit || !stats) {
    return <Card><EmptyState illustration={<SearchIllustration />} title={t.empty.habitMissingTitle} body={t.empty.habitMissingBody} action={<Button onClick={() => nav('/habits')}>Back to habits</Button>} /></Card>;
  }
  const c = HABIT_COLORS[habit.color];
  const done = isSuccess(habit, getCheckIn(data.checkIns, habit.id, today));
  const challenge = data.challenges.find((x) => x.habitId === habit.id && x.status === 'active');
  const measurable = habit.type === 'count' || habit.type === 'duration';
  const partnerRoutine = stats.partner ? sharedRoutine(habit, stats.partner.b, data.routines) : null;
  // Rotated to the week start; the bars and their cells must share this order or the highlight lands on the wrong day.
  const weekdayBars = [...stats.wd.slice(ws), ...stats.wd.slice(0, ws)].map((w) => ({ ...w, label: DAY_LONG[w.day].slice(0, 3) }));

  return (
    <div className="space-y-5">
      <Link to="/habits" className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg"><ArrowLeft className="size-4" /> All habits</Link>

      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(circle at 0% 0%, ${c.fg}2e, transparent 55%)` }} aria-hidden />
        <div className="relative flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center">
          <HabitIcon emoji={habit.emoji} color={habit.color} size="xl" className="bg-surface shadow-card" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold sm:text-3xl">{habit.name}</h1>
              {habit.status !== 'active' && <Badge tone={habit.status === 'paused' ? 'warning' : 'neutral'}>{habit.status}</Badge>}
              {challenge && <Badge tone="primary"><Trophy className="size-3" /> {challenge.length}-day challenge</Badge>}
            </div>
            <p className="mt-1 text-sm text-fg-muted">
              {CATEGORIES[habit.category].emoji} {CATEGORIES[habit.category].label} · {scheduleLabel(habit)} · {TIMES_OF_DAY[habit.timeOfDay].label}
              {measurable && ` · ${habit.target} ${habit.type === 'duration' ? 'min' : habit.unit} a day`}
              {habit.endDate && ` · until ${formatDate(habit.endDate, { month: 'short', day: 'numeric', year: 'numeric' })}`}
            </p>
            {habit.cue && <p className="mt-2 text-sm text-fg-muted"><span aria-hidden>↪ </span><span className="font-medium text-fg">Plan:</span> {formatPlan(habit.cue, habit.name)}</p>}
            {(habit.tinyVersion || stats.tinyDays > 0) && (
              <p className="mt-1 text-sm text-fg-muted">
                <span aria-hidden>🌱 </span>
                <span className="font-medium text-fg">Tiny version:</span> {habit.tinyVersion ?? 'any small step'}
                {stats.tinyDays > 0 && ` · saved the day ${stats.tinyDays} ${stats.tinyDays === 1 ? 'time' : 'times'}`}
              </p>
            )}
            {stats.partner && (
              <p className="mt-1 text-sm text-fg-muted">
                <span aria-hidden>🔗 </span>
                <span className="font-medium text-fg">{t.pairs.label}</span>{' '}
                <Link to={`/habits/${stats.partner.b.id}`} className="font-medium text-primary-strong underline decoration-dotted underline-offset-2 hover:decoration-solid">{stats.partner.b.emoji} {stats.partner.b.name}</Link>
                {' · '}{t.pairs.together(stats.partner.together, habit.name)}
                {' · '}
                {partnerRoutine ? (
                  <Link to="/habits?tab=routines" className="font-medium text-primary-strong underline decoration-dotted underline-offset-2 hover:decoration-solid">{t.pairs.inRoutine(partnerRoutine.name)}</Link>
                ) : (
                  <button
                    type="button"
                    className="rounded font-medium text-primary-strong underline decoration-dotted underline-offset-2 hover:decoration-solid"
                    onClick={() => {
                      const partner = stats.partner!.b;
                      const draft = pairRoutineDraft(habit, partner);
                      const rid = useStore.getState().saveRoutine(draft);
                      toast({
                        title: t.pairs.made(draft.name),
                        emoji: '🔗',
                        action: { label: 'Undo', onClick: () => useStore.getState().deleteRoutine(rid) },
                      });
                    }}
                  >
                    {t.pairs.makeRoutine}
                  </button>
                )}
              </p>
            )}
            {habit.why && <p className="mt-3 max-w-2xl border-l-2 pl-3 text-sm italic text-fg-muted" style={{ borderColor: c.fg }}>“{habit.why}”</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {habit.status === 'active' && <Button variant={done ? 'secondary' : 'primary'} onClick={() => toggle(habit, today)}>{done ? 'Done today ✓' : 'Check in today'}</Button>}
            {habit.type === 'duration' && habit.status === 'active' && <Button variant="secondary" onClick={() => startFocus(habit.id, habit.target ?? 25, today)}><Timer /> Focus</Button>}
            <Button variant="secondary" size="icon" onClick={() => useUI.getState().openEditor({ habitId: habit.id })} aria-label="Edit habit"><Pencil /></Button>
            <Button variant="secondary" size="icon" onClick={() => setStatus(habit, habit.status === 'active' ? 'paused' : 'active')} aria-label={habit.status === 'active' ? 'Pause habit' : 'Resume habit'}>{habit.status === 'active' ? <Pause /> : <Play />}</Button>
            <HabitMenu habit={habit} onDeleted={() => nav('/habits')} className="size-10 border border-border bg-surface" />
          </div>
        </div>
      </Card>

      {stats.rest && (
        <Card role="status" className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Palmtree className="size-5" aria-hidden /></span>
          <p className="flex-1 text-sm">
            <span className="font-semibold">{stats.rest.from > today ? `Resting from ${formatDate(stats.rest.from, { weekday: 'short', month: 'short', day: 'numeric' })}` : 'Resting'} until {formatDate(stats.rest.to, { weekday: 'short', month: 'short', day: 'numeric' })}.</span>{' '}
            <span className="text-fg-muted">The streak waits for you; your other habits carry on as usual.</span>
          </p>
          <Button size="sm" variant="secondary" onClick={() => {
            const undo = useStore.getState().setRestDays(endHabitRestSlots(habit, data.checkIns, stats.rest!.from, stats.rest!.to), false);
            undoToast(`${habit.name} is back on`, () => useStore.getState().restoreCheckIns(undo), '🌱');
          }}>{stats.rest.from > today ? 'Cancel rest' : 'Back early'}</Button>
        </Card>
      )}

      {stats.tuning && (
        <Card className="flex flex-col gap-3 border-primary/30 bg-primary-soft p-4 sm:flex-row sm:items-center">
          <span className="text-2xl" aria-hidden>{stats.tuning.direction === 'raise' ? '⬆️' : '🪜'}</span>
          <p className="flex-1 text-sm"><span className="font-semibold">{stats.tuning.direction === 'raise' ? 'Ready for more?' : 'Make it easier for now?'}</span> {stats.tuning.reason}</p>
          <Button size="sm" onClick={() => { const prev = habit.target; useStore.getState().updateHabit(habit.id, { target: stats.tuning!.to }); toast({ title: `Target set to ${stats.tuning!.to}`, action: { label: 'Undo', onClick: () => useStore.getState().updateHabit(habit.id, { target: prev }) } }); }}>Set target to {stats.tuning.to}</Button>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-4 p-5">
          <div className="relative grid size-20 shrink-0 place-items-center rounded-full" style={{ background: `${c.fg}1f` }}>
            <Flame className="size-10" style={{ color: c.fg }} aria-hidden />
            <span className="absolute -bottom-1 rounded-full bg-surface px-2 text-sm font-bold shadow-card tabular-nums">{stats.streak.current}</span>
          </div>
          <div>
            <p className="text-sm text-fg-muted">Current streak</p>
            <p className="font-display text-3xl font-bold">{stats.streak.current} <span className="text-base font-semibold text-fg-muted">{stats.streak.unit}{stats.streak.current === 1 ? '' : 's'}</span></p>
            <p className="text-xs text-fg-muted">Best: {stats.streak.best} {stats.streak.unit}s</p>
          </div>
        </Card>
        <Card className="grid grid-cols-4 gap-2 p-5 sm:order-last sm:col-span-2 xl:order-none">
          {stats.rates.map((r) => (
            <div key={r.n} className="text-center">
              <p className="font-display text-2xl font-bold">{r.rate}%</p>
              <p className="text-xs text-fg-muted">{r.n === 365 ? '1 year' : `${r.n} days`}</p>
              <p className="text-[11px] text-fg-subtle">{r.done}/{r.due}</p>
            </div>
          ))}
        </Card>
        <Card className="p-5">
          <p className="text-sm text-fg-muted">{measurable ? 'Average per day (30d)' : 'Best day of the week'}</p>
          <p className="mt-1 font-display text-2xl font-bold">
            {measurable ? `${stats.avg} ${habit.type === 'duration' ? 'min' : habit.unit}` : stats.best ? DAY_LONG[stats.best.day] : '—'}
          </p>
          <p className="text-xs text-fg-muted">{measurable ? `Target ${habit.target}` : stats.best ? `${stats.best.rate}% completion` : 'Needs a little more data'}</p>
        </Card>
      </div>

      <Card>
        <CardHeader title="Your year" subtitle="Every square is a day for this habit." />
        <div className="p-5"><YearHeatmap habits={data.habits} checkIns={data.checkIns} today={today} weekStart={ws} habit={habit} /></div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Trend" subtitle="Weekly completion over the last 12 weeks" />
          <figure className="h-[220px] px-2 pb-3 pt-4" aria-label={`Weekly completion trend: ${stats.trend.map((t) => `${t.label} ${t.rate}%`).join(', ')}`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.trend} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
                <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} width={40} />
                <Tooltip content={({ active, payload }) => { const p = payload?.[0]?.payload as (typeof stats.trend)[number] | undefined; return active && p ? <ChartTooltipBox title={`Week of ${p.label}`} rows={[{ label: 'Completed', value: `${p.done}/${p.due} · ${p.rate}%`, color: c.fg }]} /> : null; }} />
                <Line type="monotone" dataKey="rate" stroke={c.fg} strokeWidth={2.5} dot={{ r: 3, fill: c.fg }} isAnimationActive={animate} />
              </LineChart>
            </ResponsiveContainer>
          </figure>
        </Card>
        <Card>
          <CardHeader title="By weekday" subtitle="Last 90 days" />
          <figure className="h-[220px] px-2 pb-3 pt-4" aria-label={`Completion by weekday: ${stats.wd.map((w) => `${DAY_LONG[w.day]} ${w.rate}%`).join(', ')}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayBars} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} width={40} />
                <Tooltip cursor={{ fill: 'rgb(var(--surface-2))' }} content={({ active, payload }) => { const p = payload?.[0]?.payload as { day: number; done: number; due: number; rate: number } | undefined; return active && p ? <ChartTooltipBox title={DAY_LONG[p.day]} rows={[{ label: 'Completed', value: `${p.done}/${p.due} · ${p.rate}%`, color: c.fg }]} /> : null; }} />
                <Bar dataKey="rate" radius={[6, 6, 6, 6]} maxBarSize={32} isAnimationActive={animate}>
                  {weekdayBars.map((w) => <Cell key={w.day} fill={stats.best && w.day === stats.best.day ? c.fg : `${c.fg}80`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </figure>
        </Card>
      </div>

      <div className={stats.logged ? 'grid items-start gap-5 lg:grid-cols-3' : undefined}>
      {stats.logged && <LoggedTimeSplit summary={stats.logged} color={c.fg} />}
      <Card className={stats.logged ? 'lg:col-span-2' : undefined}>
        <CardHeader title="Notes & moods" subtitle={stats.notes.length ? `${stats.notes.length} reflections · ${stats.moodSummary}` : 'Your reflections on this habit'} />
        {stats.notes.length === 0 ? (
          <p className="p-5 text-sm text-fg-muted">No notes yet. Use the ⋯ menu on a check-in to add how it felt — future you will love reading them.</p>
        ) : (
          <ul className="divide-y divide-border">
            {stats.notes.slice(0, showAllNotes ? undefined : NOTES_PREVIEW).map((n) => (
              <li key={n.id} className="flex gap-3 px-5 py-3">
                <span className="text-xl" aria-label={n.mood ? MOODS[n.mood - 1].label : undefined}>{n.mood ? MOODS[n.mood - 1].emoji : '📝'}</span>
                <div>
                  <p className="text-xs font-medium text-fg-muted">{formatDate(n.date, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                  <p className="text-sm">{n.note ?? <span className="text-fg-muted">Felt {MOODS[(n.mood ?? 3) - 1].label.toLowerCase()}</span>}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {stats.notes.length > NOTES_PREVIEW && (
          <div className="border-t border-border px-5 py-3">
            <Button size="sm" variant="ghost" aria-expanded={showAllNotes} onClick={() => setShowAllNotes((v) => !v)}>
              {showAllNotes ? 'Show fewer' : `Show all ${stats.notes.length}`}
            </Button>
          </div>
        )}
      </Card>
      </div>
    </div>
  );
}
