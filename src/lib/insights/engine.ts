import { TEMPLATES } from '@/data/templates';
import { CATEGORIES, TIMES_OF_DAY } from '../categories';
import { addDays, rangeKeys, startOfMonthKey, startOfWeekKey, weekdayNames, diffDays } from '../date';
import { buildContext, type GameContext } from '../gamification/context';
import { evaluateAchievements, nextAchievements } from '../gamification/achievements';
import { getCheckIn, isPeriodic, isScheduled, isSuccess } from '../habits/schedule';
import { dayRatio, habitRatio, habitWeekdayRates, rangeRatio, timeOfDayRates, weekdayRates } from '../habits/stats';
import { computeStreak, missedYesterday } from '../habits/streaks';
import { tuningSuggestion } from '../habits/tuning';
import type { DateKey, Habit, ProfileData } from '../types';
import { pearson, pctChange, phi } from './math';
import { timingSuggestion } from './timing';
import type { Insight } from './types';

export interface EngineInput {
  data: ProfileData;
  today: DateKey;
  ctx?: GameContext;
}

type Rule = (i: Required<EngineInput> & { active: Habit[]; ws: 0 | 1; days: string[] }) => Insight[];

const DAY_NAMES = weekdayNames(0, 'long', 'en-US');
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* 1. Month over month */
const monthOverMonth: Rule = ({ data, today, active, ws }) => {
  const thisStart = startOfMonthKey(today);
  const dayOfMonth = diffDays(thisStart, today);
  const lastStart = startOfMonthKey(addDays(thisStart, -1));
  const lastEnd = addDays(lastStart, dayOfMonth) < thisStart ? addDays(lastStart, dayOfMonth) : addDays(thisStart, -1);
  if (dayOfMonth < 2) return [];
  const a = rangeRatio(active, data.checkIns, lastStart, lastEnd, ws);
  const b = rangeRatio(active, data.checkIns, thisStart, today, ws);
  if (a.due < 5 || b.due < 5) return [];
  const change = pctChange(a.done, b.done);
  if (change === null || Math.abs(change) < 5) return [];
  const up = change > 0;
  return [{
    id: 'mom', rule: 'month-over-month', severity: up ? 'positive' : 'info', emoji: up ? '📈' : '🌤️',
    title: up ? 'Your consistency is improving!' : 'A slower month so far',
    message: up
      ? `You completed ${change}% more habits this month compared to the same point last month.`
      : `You've completed ${Math.abs(change)}% fewer habits than at this point last month. No stress — pick one habit to focus on today.`,
    metric: { label: 'Month to date', value: `${b.rate}%` },
    score: up ? 70 : 55,
    action: { label: 'View insights', to: '/insights' },
  }];
};

/* 2. Week over week */
const weekOverWeek: Rule = ({ data, today, active, ws }) => {
  const thisStart = startOfWeekKey(today, ws);
  const lastStart = addDays(thisStart, -7);
  const lastEnd = addDays(lastStart, 6);
  const prevStart = addDays(lastStart, -7);
  const a = rangeRatio(active, data.checkIns, prevStart, addDays(prevStart, 6), ws);
  const b = rangeRatio(active, data.checkIns, lastStart, lastEnd, ws);
  if (a.due < 5 || b.due < 5) return [];
  const diff = b.rate - a.rate;
  if (Math.abs(diff) < 8) return [];
  return [{
    id: 'wow', rule: 'week-over-week', severity: diff > 0 ? 'positive' : 'info', emoji: diff > 0 ? '🚀' : '🧭',
    title: diff > 0 ? 'Last week beat the week before' : 'Last week dipped a little',
    message: diff > 0
      ? `Your completion rate rose from ${a.rate}% to ${b.rate}%. Momentum is real — keep riding it.`
      : `Your completion rate went from ${a.rate}% to ${b.rate}%. A weekly review can help spot what got in the way.`,
    metric: { label: 'Last week', value: `${b.rate}%` },
    score: 50,
    action: diff > 0 ? undefined : { label: 'Start weekly review', command: 'weekly-review' },
  }];
};

/* 3 + 4. Best / worst weekday overall */
const weekdays: Rule = ({ data, today, active, ws }) => {
  const rates = weekdayRates(active, data.checkIns, addDays(today, -56), addDays(today, -1), ws).filter((r) => r.due >= 4);
  if (rates.length < 5) return [];
  const best = rates.reduce((x, y) => (y.rate > x.rate ? y : x));
  const worst = rates.reduce((x, y) => (y.rate < x.rate ? y : x));
  const out: Insight[] = [{
    id: 'best-weekday', rule: 'best-weekday', severity: 'positive', emoji: '🏅',
    title: `${DAY_NAMES[best.day]}s are your power day`,
    message: `You complete ${best.rate}% of your habits on ${DAY_NAMES[best.day]}s — your best day of the week over the last 8 weeks.`,
    metric: { label: DAY_NAMES[best.day], value: `${best.rate}%` }, score: 35,
  }];
  if (best.rate - worst.rate >= 15) {
    out.push({
      id: 'worst-weekday', rule: 'worst-weekday', severity: 'tip', emoji: '🗓️',
      title: `${DAY_NAMES[worst.day]}s are trickier`,
      message: `Only ${worst.rate}% of habits get done on ${DAY_NAMES[worst.day]}s. Try a lighter plan or a rest day for one habit on that day.`,
      metric: { label: DAY_NAMES[worst.day], value: `${worst.rate}%` }, score: 40,
    });
  }
  return out;
};

/* 5. Streak at risk */
const streakAtRisk: Rule = ({ data, today, active, ws }) =>
  active.flatMap((h) => {
    const s = computeStreak(h, data.checkIns, today, ws);
    if (!s.atRisk || s.current < 3) return [];
    return [{
      id: `risk-${h.id}`, rule: 'streak-at-risk', severity: 'warning', emoji: '⏳', habitId: h.id,
      title: `Keep your ${h.name} streak alive`,
      message: h.why
        ? `${s.current} ${s.unit}s and counting. Remember why: “${h.why}”`
        : `You're on a ${s.current}-${s.unit} streak. A quick check-in today keeps it going.`,
      metric: { label: 'Streak', value: `${s.current} ${s.unit}s` },
      score: 80 + Math.min(15, s.current / 2),
      action: { label: 'Check in', command: 'check-in', payload: { habitId: h.id } },
    } satisfies Insight];
  });

/* 6. Habit pairs (co-occurrence) */
const habitPairs: Rule = ({ data, today, active }) => {
  const days = rangeKeys(addDays(today, -60), addDays(today, -1));
  const daily = active.filter((h) => !isPeriodic(h));
  let best: { a: Habit; b: Habit; r: number; n: number } | null = null;
  for (let i = 0; i < daily.length; i++) {
    for (let j = i + 1; j < daily.length; j++) {
      const a = daily[i], b = daily[j];
      const both = days.filter((d) => isScheduled(a, d) && isScheduled(b, d));
      if (both.length < 20) continue;
      const sa = both.map((d) => isSuccess(a, getCheckIn(data.checkIns, a.id, d)));
      const sb = both.map((d) => isSuccess(b, getCheckIn(data.checkIns, b.id, d)));
      const r = phi(sa, sb);
      if (r >= 0.3 && (!best || r > best.r)) best = { a, b, r, n: both.length };
    }
  }
  if (!best) return [];
  return [{
    id: `pair-${best.a.id}-${best.b.id}`, rule: 'habit-pair', severity: 'tip', emoji: '🔗',
    title: `${best.a.name} + ${best.b.name} go together`,
    message: `When you do one, you usually do the other (correlation ${best.r.toFixed(2)}). Stack them into a routine so one cues the next.`,
    metric: { label: 'Link strength', value: best.r >= 0.6 ? 'Strong' : 'Moderate' },
    score: 45,
    action: { label: 'Create routine', to: '/habits?tab=routines' },
  }];
};

/* 7. Mood vs completion */
const moodCorrelation: Rule = ({ data, today, active, ws }) => {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const d of rangeKeys(addDays(today, -90), today)) {
    let mood = data.dayLogs[d]?.mood as number | undefined;
    if (!mood) {
      const ms = active.map((h) => getCheckIn(data.checkIns, h.id, d)?.mood).filter(Boolean) as number[];
      if (ms.length) mood = ms.reduce((a, b) => a + b, 0) / ms.length;
    }
    if (!mood) continue;
    const r = dayRatio(active, data.checkIns, d, ws);
    if (r.due === 0) continue;
    xs.push(r.rate);
    ys.push(mood);
  }
  if (xs.length < 10) return [];
  const r = pearson(xs, ys);
  if (r < 0.25) return [];
  return [{
    id: 'mood', rule: 'mood-correlation', severity: 'positive', emoji: '😊',
    title: 'Your habits lift your mood',
    message: `On days you complete more habits, you tend to log a better mood (correlation ${r.toFixed(2)} across ${xs.length} days). That's your brain saying thank you.`,
    metric: { label: 'Mood link', value: r >= 0.5 ? 'Strong' : 'Noticeable' }, score: 48,
  }];
};

/* 8. Time-of-day patterns */
const timeOfDay: Rule = ({ data, today, active, ws }) => {
  const rates = timeOfDayRates(active, data.checkIns, addDays(today, -30), addDays(today, -1), ws).filter((r) => r.slot !== 'anytime' && r.count > 0 && r.due >= 7);
  if (rates.length < 2) return [];
  const best = rates.reduce((x, y) => (y.rate > x.rate ? y : x));
  const worst = rates.reduce((x, y) => (y.rate < x.rate ? y : x));
  if (best.rate - worst.rate < 15) return [];
  return [{
    id: 'tod', rule: 'time-of-day', severity: 'tip', emoji: TIMES_OF_DAY[best.slot].emoji,
    title: `You shine in the ${TIMES_OF_DAY[best.slot].label.toLowerCase()}`,
    message: `${TIMES_OF_DAY[best.slot].label} habits hit ${best.rate}% vs ${worst.rate}% for ${TIMES_OF_DAY[worst.slot].label.toLowerCase()} ones. Consider moving a struggling habit earlier.`,
    metric: { label: TIMES_OF_DAY[best.slot].label, value: `${best.rate}%` }, score: 38,
  }];
};

/* 9. Overloaded schedule */
const overloaded: Rule = ({ data, today, active, ws }) => {
  if (active.length < 6) return [];
  const r = rangeRatio(active, data.checkIns, addDays(today, -14), addDays(today, -1), ws);
  if (r.due < 20 || r.rate >= 50) return [];
  const worst = active
    .map((h) => ({ h, r: habitRatio(h, data.checkIns, addDays(today, -14), addDays(today, -1), ws) }))
    .filter((x) => x.r.due > 0)
    .sort((a, b) => a.r.rate - b.r.rate)[0];
  return [{
    id: 'overload', rule: 'overloaded', severity: 'warning', emoji: '🎒', habitId: worst?.h.id,
    title: 'Your plate looks full',
    message: `You're juggling ${active.length} habits at ${r.rate}% completion. Pausing ${worst ? `“${worst.h.name}”` : 'one habit'} for a couple of weeks could help the rest stick.`,
    metric: { label: 'Last 2 weeks', value: `${r.rate}%` }, score: 65,
    action: worst ? { label: 'Pause it', command: 'pause-habit', payload: { habitId: worst.h.id } } : undefined,
  }];
};

/* 10. Milestone approaching (achievements) */
const milestone: Rule = ({ ctx }) => {
  const next = nextAchievements(evaluateAchievements(ctx), 1)[0];
  if (!next || next.ratio < 0.6) return [];
  const left = next.target - next.current;
  return [{
    id: `ach-${next.def.id}`, rule: 'milestone', severity: 'info', emoji: next.def.emoji,
    title: `Almost there: ${next.def.name}`,
    message: `${left} more to unlock ${next.def.name} — ${next.def.description.charAt(0).toLowerCase()}${next.def.description.slice(1)}`,
    metric: { label: 'Progress', value: `${next.current}/${next.target}` }, score: 42 + next.ratio * 10,
    action: { label: 'See achievements', to: '/achievements' },
  }];
};

/* 11. Template suggestions based on gaps */
const suggestions: Rule = ({ data, active }) => {
  if (!active.length) return [];
  const used = new Set(active.map((h) => h.category));
  const names = new Set(data.habits.map((h) => h.name.toLowerCase()));
  const gaps = (['mindfulness', 'fitness', 'health', 'learning', 'social'] as const).filter((c) => !used.has(c));
  const cat = gaps[0];
  if (!cat) return [];
  const tpl = TEMPLATES.find((t) => t.category === cat && t.popular && !names.has(t.name.toLowerCase())) ?? TEMPLATES.find((t) => t.category === cat);
  if (!tpl) return [];
  return [{
    id: `suggest-${tpl.id}`, rule: 'suggestion', severity: 'tip', emoji: tpl.emoji,
    title: `Try a ${CATEGORIES[cat].label.toLowerCase()} habit`,
    message: `You don't have any ${CATEGORIES[cat].label.toLowerCase()} habits yet. “${tpl.name}” is a popular, low-effort place to start.`,
    score: 25,
    action: { label: `Add “${tpl.name}”`, command: 'add-template', payload: { templateId: tpl.id } },
  }];
};

/* 12 + 13. Most improved / slipping habit */
const trend: Rule = ({ data, today, active, ws }) => {
  const rows = active
    .map((h) => {
      const recent = habitRatio(h, data.checkIns, addDays(today, -14), addDays(today, -1), ws);
      const before = habitRatio(h, data.checkIns, addDays(today, -28), addDays(today, -15), ws);
      return { h, recent, before, delta: recent.rate - before.rate };
    })
    .filter((x) => x.recent.due >= 3 && x.before.due >= 3);
  if (!rows.length) return [];
  const out: Insight[] = [];
  const up = rows.reduce((a, b) => (b.delta > a.delta ? b : a));
  if (up.delta >= 15) {
    out.push({
      id: `improved-${up.h.id}`, rule: 'most-improved', severity: 'positive', emoji: '🌟', habitId: up.h.id,
      title: `Most improved: ${up.h.name}`,
      message: `${up.h.name} went from ${up.before.rate}% to ${up.recent.rate}% over the last two weeks. Whatever you changed — it's working.`,
      metric: { label: 'Change', value: `+${up.delta} pts` }, score: 60,
      action: { label: 'Open habit', to: `/habits/${up.h.id}` },
    });
  }
  const down = rows.reduce((a, b) => (b.delta < a.delta ? b : a));
  if (down.delta <= -20 && down.h.id !== up.h.id) {
    out.push({
      id: `slipping-${down.h.id}`, rule: 'slipping', severity: 'warning', emoji: '🪫', habitId: down.h.id,
      title: `${down.h.name} needs a little love`,
      message: `It dropped from ${down.before.rate}% to ${down.recent.rate}%. Try making it smaller, anchor it to something you already do — or let it rest for a few days without losing the streak.`,
      metric: { label: 'Change', value: `${down.delta} pts` }, score: 58,
      action: { label: 'Rest it a while', command: 'rest-habit', payload: { habitId: down.h.id } },
    });
  }
  return out;
};

/* 14. Best habit */
const bestHabit: Rule = ({ data, today, active, ws }) => {
  const rows = active
    .map((h) => ({ h, r: habitRatio(h, data.checkIns, addDays(today, -30), addDays(today, -1), ws) }))
    .filter((x) => x.r.due >= 8);
  if (!rows.length) return [];
  const top = rows.reduce((a, b) => (b.r.rate > a.r.rate ? b : a));
  if (top.r.rate < 70) return [];
  return [{
    id: `best-${top.h.id}`, rule: 'best-habit', severity: 'positive', emoji: top.h.emoji, habitId: top.h.id,
    title: `${top.h.name} is your rock`,
    message: `${top.r.rate}% completion over the last 30 days. This one's officially part of who you are.`,
    metric: { label: '30-day rate', value: `${top.r.rate}%` }, score: 33,
  }];
};

/* 15. Upcoming habit streak milestone */
const STREAK_MILESTONES = [7, 14, 21, 30, 50, 66, 100, 200, 365];
const streakMilestone: Rule = ({ data, today, active, ws }) => {
  const out: Insight[] = [];
  for (const h of active) {
    const s = computeStreak(h, data.checkIns, today, ws);
    if (s.unit !== 'day' || s.current < 3) continue;
    const next = STREAK_MILESTONES.find((m) => m > s.current);
    if (!next || next - s.current > 3) continue;
    out.push({
      id: `ms-${h.id}`, rule: 'streak-milestone', severity: 'info', emoji: '🎯', habitId: h.id,
      title: `${next - s.current} ${next - s.current === 1 ? 'day' : 'days'} to a ${next}-day ${h.name} streak`,
      message: `You're at ${s.current} days. ${next === 7 ? 'Hitting 7 also earns you a streak freeze 🧊.' : 'Keep showing up — the finish line is close.'}`,
      metric: { label: 'Current', value: `${s.current} days` }, score: 52,
    });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 2);
};

/* 16. Difficulty tuning */
const tuning: Rule = ({ data, today, active }) =>
  active.flatMap((h) => {
    const t = tuningSuggestion(h, data.checkIns, today);
    if (!t) return [];
    return [{
      id: `tune-${h.id}`, rule: 'tuning', severity: t.direction === 'raise' ? 'positive' : 'tip',
      emoji: t.direction === 'raise' ? '⬆️' : '🪜', habitId: h.id,
      title: t.direction === 'raise' ? `Ready to level up ${h.name}?` : `Make ${h.name} easier for now`,
      message: `${t.reason} How about ${t.to} ${h.type === 'duration' ? 'min' : (h.unit ?? '')} instead of ${t.from}?`,
      metric: { label: 'Suggested target', value: String(t.to) }, score: 46,
      action: { label: `Set target to ${t.to}`, command: 'apply-tuning', payload: { habitId: h.id, target: t.to } },
    } satisfies Insight];
  });

/* 17. Weekend vs weekday gap */
const weekendGap: Rule = ({ data, today, active, ws }) => {
  const rates = weekdayRates(active, data.checkIns, addDays(today, -42), addDays(today, -1), ws);
  const we = rates.filter((r) => r.day === 0 || r.day === 6);
  const wd = rates.filter((r) => r.day > 0 && r.day < 6);
  const rate = (xs: typeof rates) => {
    const done = xs.reduce((s, x) => s + x.done, 0);
    const due = xs.reduce((s, x) => s + x.due, 0);
    return due ? Math.round((done / due) * 100) : 0;
  };
  const a = rate(wd), b = rate(we);
  if (we.reduce((s, x) => s + x.due, 0) < 6 || a - b < 15) return [];
  return [{
    id: 'weekend', rule: 'weekend-gap', severity: 'tip', emoji: '🏖️',
    title: 'Weekends knock you off rhythm',
    message: `${a}% on weekdays vs ${b}% on weekends. Try a lighter weekend version of your habits — or schedule planned rest days.`,
    metric: { label: 'Weekend', value: `${b}%` }, score: 37,
  }];
};

/* 18. Fresh start after time away */
const freshStart: Rule = ({ data, today }) => {
  const active = new Set(Object.values(data.checkIns).filter((c) => c.completed).map((c) => c.date));
  if (!active.size || active.has(today)) return [];
  let away = 0;
  for (let i = 1; i <= 30 && !active.has(addDays(today, -i)); i++) away = i;
  if (away < 2) return [];
  return [{
    id: 'fresh', rule: 'fresh-start', severity: 'info', emoji: '🌅',
    title: 'Welcome back — today is a fresh start',
    message: `It's been ${plural(away, 'day')}. No guilt, no catching up. Pick the easiest habit on your list and tick it off.`,
    score: 90,
  }];
};

/* 19. Freeze tokens */
const freezeInfo: Rule = ({ data }) => {
  const t = data.profile.freezeTokens;
  if (t <= 0) return [];
  return [{
    id: 'freeze', rule: 'freeze-tokens', severity: 'info', emoji: '🧊',
    title: `${plural(t, 'streak freeze')} in the bank`,
    message: 'If life gets in the way, a freeze will automatically protect your longest streak. Earn one for every 7-day streak.',
    metric: { label: 'Held', value: `${t}/3` }, score: 15,
  }];
};

/* 20. Consistency praise / today progress */
const todayProgress: Rule = ({ data, today, active, ws }) => {
  const r = dayRatio(active, data.checkIns, today, ws);
  if (r.due === 0) return [];
  if (r.done === r.due) {
    return [{ id: 'perfect-today', rule: 'today', severity: 'positive', emoji: '🎉', title: 'Perfect day!', message: `All ${r.due} habits done. Take a moment to enjoy it.`, score: 75 }];
  }
  return [];
};

/* 21. Never miss twice */
const neverMissTwice: Rule = ({ data, today, active }) => {
  const missed = active.filter((h) => missedYesterday(h, data.checkIns, today));
  if (!missed.length || missed.length === active.length) return [];
  const h = missed[0];
  return [{
    id: `nmt-${h.id}`, rule: 'never-miss-twice', severity: 'tip', emoji: '🔁', habitId: h.id,
    title: `Never miss twice: ${h.name}`,
    message: `Yesterday slipped by — that's human. Doing even a tiny version today${h.tinyVersion ? ` (${h.tinyVersion.replace(/[.!]+$/, '').toLowerCase()})` : ''} keeps one miss from becoming a habit of missing.${missed.length > 1 ? ` (${missed.length - 1} other habit${missed.length > 2 ? 's' : ''} too.)` : ''}`,
    score: 72,
    action: { label: 'Check in', command: 'check-in', payload: { habitId: h.id } },
  }];
};

/* 22. Tiny versions that kept streaks alive */
const tinySaves: Rule = ({ data, today, active }) => {
  const since = addDays(today, -13);
  const ids = new Set(active.map((h) => h.id));
  const tiny = Object.values(data.checkIns).filter((c) => c.tiny && c.completed && !c.skipped && c.date >= since && c.date <= today && ids.has(c.habitId));
  if (!tiny.length) return [];
  const counts = new Map<string, number>();
  for (const c of tiny) counts.set(c.habitId, (counts.get(c.habitId) ?? 0) + 1);
  const [topId, topN] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  const h = active.find((x) => x.id === topId);
  if (!h) return [];
  const many = topN >= 4;
  return [{
    id: `tiny-${h.id}`, rule: 'tiny-saves', severity: many ? 'tip' : 'positive', emoji: '🌱', habitId: h.id,
    title: many ? `${h.name} keeps shrinking to its tiny version` : `Tiny versions saved ${plural(tiny.length, 'day')}`,
    message: many
      ? `You've done the tiny version of ${h.name} ${topN} times in two weeks. That's still showing up! If it keeps happening, a smaller everyday target might feel better.`
      : `In the last two weeks, small steps kept your streaks going on ${plural(tiny.length, 'low-energy day')}. Showing up small is still showing up.`,
    metric: { label: 'Tiny days', value: String(tiny.length) },
    score: many ? 58 : 50,
    action: { label: 'Open habit', to: `/habits/${h.id}` },
  }];
};

/* 21. Habit set for one time of day but reliably done at another */
const timing: Rule = ({ data, today, active }) => {
  const out: Insight[] = [];
  for (const h of active) {
    const s = timingSuggestion(h, data.checkIns, today, data.profile.settings.dayRolloverHour);
    if (!s) continue;
    const to = TIMES_OF_DAY[s.to];
    out.push({
      id: `timing-${h.id}`, rule: 'timing', severity: 'tip', emoji: to.emoji, habitId: h.id,
      title: `${h.name} seems to be a${s.to === 'afternoon' || s.to === 'evening' ? 'n' : ''} ${to.label.toLowerCase()} habit`,
      message: `It's set for the ${TIMES_OF_DAY[s.from].label.toLowerCase()}, but you checked it off in the ${to.label.toLowerCase()} ${s.hits === s.samples ? `all ${s.samples} of the last ${s.samples} times` : `${s.hits} of the last ${s.samples} times`}. Moving it keeps today's list in the order your day really runs.`,
      metric: { label: 'Logged', value: `${s.hits}/${s.samples} ${to.label.toLowerCase()}` }, score: 47,
      action: { label: `Move to ${to.label}`, command: 'set-time-of-day', payload: { habitId: h.id, timeOfDay: s.to } },
    });
  }
  return out.slice(0, 2);
};

export const RULES: Record<string, Rule> = {
  neverMissTwice, tinySaves, timing,
  monthOverMonth, weekOverWeek, weekdays, streakAtRisk, habitPairs, moodCorrelation, timeOfDay, overloaded,
  milestone, suggestions, trend, bestHabit, streakMilestone, tuning, weekendGap, freshStart, freezeInfo, todayProgress,
};

/** Run every rule and return insights ranked by score (highest first). */
export function generateInsights({ data, today, ctx }: EngineInput): Insight[] {
  const active = data.habits.filter((h) => h.status === 'active');
  const input = { data, today, ctx: ctx ?? buildContext(data, today), active, ws: data.profile.settings.weekStart, days: [] };
  const out: Insight[] = [];
  for (const rule of Object.values(RULES)) {
    try {
      out.push(...rule(input));
    } catch {
      // A single misbehaving rule must never break the dashboard.
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

export { habitWeekdayRates };
