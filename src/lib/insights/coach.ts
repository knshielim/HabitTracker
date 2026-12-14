import { addDays, formatDate, startOfMonthKey, startOfWeekKey, weekdayNames } from '../date';
import { buildContext } from '../gamification/context';
import { evaluateAchievements, nextAchievements } from '../gamification/achievements';
import { computeXp, levelFromXp, levelTitle } from '../gamification/xp';
import { dayRatio, habitRatio, habitWeekdayRates, rangeRatio, globalStreak, averageValue, weekdayRates } from '../habits/stats';
import { currentBreak, habitRestRun } from '../habits/breaks';
import { awayStretch, restartHabit } from '../habits/comeback';
import { getCheckIn, isDue, isSuccess } from '../habits/schedule';
import { computeStreak } from '../habits/streaks';
import type { DateKey, Habit, ProfileData } from '../types';
import { generateInsights } from './engine';
import { backupStatus } from '../backup';
import { TIMES_OF_DAY } from '../categories';
import { slotCounts, timingSuggestion, TIMING_MIN_SAMPLES } from './timing';

export type CoachIntent =
  | 'greeting' | 'help' | 'best-habit' | 'worst-habit' | 'last-week' | 'this-week' | 'today' | 'month'
  | 'streak' | 'skip-pattern' | 'mood' | 'suggest' | 'level' | 'achievements' | 'habit-summary' | 'break' | 'tiny' | 'comeback' | 'backup' | 'timing' | 'overview' | 'yesterday' | 'best-day' | 'thanks' | 'unknown';

export interface CoachReply {
  intent: CoachIntent;
  text: string;
  habitId?: string;
  followUps: string[];
}

const DAYS = weekdayNames(0, 'long', 'en-US');

const PATTERNS: [CoachIntent, RegExp][] = [
  ['thanks', /\b(thanks|thank you|cheers|ty)\b/],
  ['help', /\b(help|what can you|how do you work|commands?)\b/],
  ['backup', /\b(back ?ups?|backed up|export\w*|(is )?my data (safe|saved)|lose my (data|progress|habits)|clear(ing)? (my )?(browser|cache|site data))\b/],
  ['timing', /\b(what time|time of day|when do i (usually |normally |tend to |actually )?(do|check|log|tick)|morning person|night owl|early bird)\b/],
  ['comeback', /\b(fell off|fallen off|been away|i'?m back|back again|restart\w*|start(ing)? (over|again)|(get|getting) back on track|lapsed|gave up|lost (my )?(streak|motivation))\b/],
  ['break', /\b(break|holiday|vacation|travel\w*|trip|going away|sick|unwell|ill|injur\w*|sore|rest (?:my|one|a|the|it|this))\b/],
  ['tiny', /\b(tiny|small(er)? version|too tired|tired|low[- ]energy|no energy|exhausted|bare minimum|minimum)\b/],
  ['yesterday', /\byesterday\b/],
  ['skip-pattern', /\b(skip|miss|forget|fail|struggle)\w*\b/],
  ['best-day', /\b(most productive|best (week)?day|power day|which day|what day)\b/],
  ['best-habit', /\b(best|strongest|top|most consistent|favou?rite)\b/],
  ['worst-habit', /\b(worst|weak(est| spots?)?|lowest|least|struggling|behind|bad at|neglect\w*)\b/],
  ['last-week', /\blast week\b/],
  ['this-week', /\b(this week|weekly|my week)\b/],
  ['month', /\b(this month|month|monthly)\b/],
  ['today', /\b(today|tonight|left to do|remaining|(habits? (are )?|what'?s |what is |anything |are )left|still to do|to do now)\b/],
  ['streak', /\b(streak|in a row|chain)\b/],
  ['mood', /\b(mood|feel|feeling|happy|happier)\b/],
  ['suggest', /\b(suggest\w*|recommend\w*|advice|tips?|ideas?|improve|should i|new habit|what next|insights?|motivat\w*|encourage\w*|at risk|build a habit)\b/],
  ['level', /\b(level|xp|points|experience)\b/],
  ['achievements', /\b(achievements?|badges?|unlock\w*|troph(y|ies))\b/],
  ['overview', /\b(summary|summari[sz]e|overview|recap|overall|big picture|how am i doing|how'?m i doing|how'?s it going|how are things|status|everything|consistent|improving|progress|success rate|completion rate|how many habits|(list|what are|what) (all )?(of )?my habits|what habits do i have)\b/],
  ['greeting', /^(hi|hey|hello|yo|good (morning|afternoon|evening))\b/],
];

export function detectIntent(q: string): CoachIntent {
  const s = q.toLowerCase().trim();
  for (const [intent, re] of PATTERNS) if (re.test(s)) return intent;
  return 'unknown';
}

/** Fuzzy-match a habit mentioned in free text (by name word overlap). */
export function findHabit(q: string, habits: Habit[]): Habit | undefined {
  const s = q.toLowerCase();
  let best: { h: Habit; score: number } | undefined;
  for (const h of habits) {
    const name = h.name.toLowerCase();
    let score = s.includes(name) ? 10 : 0;
    for (const w of name.split(/[^a-z0-9]+/).filter((x) => x.length > 2)) {
      if (s.includes(w)) score += 3;
      else if (w.length > 4 && s.includes(w.slice(0, -1))) score += 2; // "exercise" ~ "exercising"
    }
    if (score > 0 && (!best || score > best.score)) best = { h, score };
  }
  return best?.h;
}

const pctText = (n: number) => `${n}%`;

/** `backup` carries the device's last-backup time (kept in localStorage, so the caller reads it). */
export function askCoach(
  question: string,
  data: ProfileData,
  today: DateKey,
  backup: { lastBackup: number | null; now: number } = { lastBackup: null, now: Date.now() },
): CoachReply {
  const ws = data.profile.settings.weekStart;
  const active = data.habits.filter((h) => h.status === 'active');
  const habit = findHabit(question, data.habits);
  let intent = detectIntent(question);
  if (intent === 'unknown' && habit) intent = 'habit-summary';
  const name = data.profile.name || 'friend';
  const follow = ['What’s my best habit?', 'How did I do last week?', 'Any suggestions?'];

  if (!active.length && !['greeting', 'help', 'thanks', 'backup'].includes(intent)) {
    return { intent, text: `You don't have any active habits yet, ${name}. Add one from the templates library and I'll have plenty to say soon! 🌱`, followUps: ['What can you do?'] };
  }

  const last30 = (h: Habit) => habitRatio(h, data.checkIns, addDays(today, -30), addDays(today, -1), ws);

  switch (intent) {
    case 'greeting':
      return { intent, text: `Hey ${name}! 👋 I'm your Sprig coach. Ask me about your streaks, your best days, or what to focus on next.`, followUps: follow };
    case 'thanks':
      return { intent, text: 'Any time! Small steps, every day. 🌿', followUps: follow };
    case 'help':
      return {
        intent,
        text: 'I run entirely on your device and can answer things like:\n• “What’s my best habit?”\n• “How did I do last week?”\n• “What did I do yesterday?”\n• “Which day am I most productive?”\n• “When do I usually skip exercise?”\n• “What time of day do I usually read?”\n• “What’s my longest streak?”\n• “Does my mood relate to my habits?”\n• “What should I work on?”\n• “I’m too tired today, what’s the tiny version?”\n• “I’m going on holiday — what happens to my streaks?”\n• “I fell off, how do I restart?”\n• “Is my data backed up?”',
        followUps: follow,
      };
    case 'break': {
      const brk = currentBreak(data.habits, data.checkIns, today);
      if (brk) return { intent, text: `You're on a break until **${formatDate(brk.to, { weekday: 'long', month: 'short', day: 'numeric' })}** 🌴 Your streaks are paused, not lost. Back sooner? Tap “I'm back early” on the Overview.`, followUps: follow };
      const tokens = data.profile.freezeTokens;
      const resting = data.habits
        .map((h) => ({ h, run: habitRestRun(h, data.checkIns, today) }))
        .filter((x): x is { h: (typeof data.habits)[number]; run: NonNullable<ReturnType<typeof habitRestRun>> } => !!x.run);
      const restingLine = resting.length
        ? `\n\nResting right now: ${resting.map(({ h, run }) => `**${h.name}** until ${formatDate(run.to, { weekday: 'short', month: 'short', day: 'numeric' })}`).join(', ')} 🌴`
        : '';
      return {
        intent,
        text: `Life happens! Open **Calendar → Take a break** (or press Ctrl/⌘ K and type “break”) and pick your dates — every habit in that stretch becomes a rest day, so your streaks wait for you. Only one habit needs time off, like a run with a sore knee? Choose **Rest for a while…** in its ⋯ menu and the others carry on. For a single surprise miss you also hold ${tokens} streak freeze${tokens === 1 ? '' : 's'}, which I apply automatically.${restingLine}`,
        followUps: ['What’s my longest streak?', 'How did I do last week?'],
      };
    }
    case 'best-habit':
    case 'worst-habit': {
      const rows = active.map((h) => ({ h, r: last30(h) })).filter((x) => x.r.due > 0);
      if (!rows.length) return { intent, text: 'I need a few more days of data before I can rank your habits.', followUps: follow };
      rows.sort((a, b) => b.r.rate - a.r.rate);
      const pick = intent === 'best-habit' ? rows[0] : rows[rows.length - 1];
      const s = computeStreak(pick.h, data.checkIns, today, ws);
      return intent === 'best-habit'
        ? { intent, habitId: pick.h.id, text: `${pick.h.emoji} **${pick.h.name}** is your most consistent habit — ${pctText(pick.r.rate)} over the last 30 days, with a current streak of ${s.current} ${s.unit}${s.current === 1 ? '' : 's'}.`, followUps: ['What’s my worst habit?', `When do I skip ${pick.h.name.toLowerCase()}?`] }
        : { intent, habitId: pick.h.id, text: `${pick.h.emoji} **${pick.h.name}** has been the hardest lately at ${pctText(pick.r.rate)}. Try shrinking it — a 2-minute version still counts — or tie it to a habit you never miss.`, followUps: [`When do I skip ${pick.h.name.toLowerCase()}?`, 'Any suggestions?'] };
    }
    case 'last-week':
    case 'this-week': {
      const start = intent === 'this-week' ? startOfWeekKey(today, ws) : addDays(startOfWeekKey(today, ws), -7);
      const end = intent === 'this-week' ? today : addDays(start, 6);
      const r = rangeRatio(active, data.checkIns, start, end, ws);
      const prev = rangeRatio(active, data.checkIns, addDays(start, -7), addDays(start, -1), ws);
      const diff = r.rate - prev.rate;
      const trend = diff > 3 ? `up ${diff} points from the week before 📈` : diff < -3 ? `down ${-diff} points from the week before — totally normal, weeks vary` : 'about the same as the week before';
      const label = intent === 'this-week' ? 'So far this week' : 'Last week';
      return { intent, text: `${label} you completed ${r.done} of ${r.due} habits (${pctText(r.rate)}) — ${trend}.`, followUps: ['What’s my best habit?', 'When do I usually skip?'] };
    }
    case 'month': {
      const r = rangeRatio(active, data.checkIns, startOfMonthKey(today), today, ws);
      return { intent, text: `This month you're at ${pctText(r.rate)} — ${r.done} check-ins out of ${r.due}.`, followUps: follow };
    }
    case 'today': {
      const r = dayRatio(active, data.checkIns, today, ws);
      const left = r.due - r.done;
      if (r.due === 0) return { intent, text: 'Nothing is due today, so enjoy the breather. 🌿', followUps: follow };
      if (left === 0) return { intent, text: `All ${r.due} habits done today. Brilliant! 🎉`, followUps: follow };
      // Name what's left (up to three) so the answer is something to act on.
      const pending = active.filter((h) => {
        if (!isDue(h, data.checkIns, today, ws)) return false;
        const ci = getCheckIn(data.checkIns, h.id, today);
        return !ci?.skipped && !ci?.frozen && !isSuccess(h, ci);
      });
      const names = pending.slice(0, 3).map((h) => `${h.emoji} ${h.name}`);
      const more = pending.length > 3 ? ` and ${pending.length - 3} more` : '';
      return { intent, habitId: pending[0]?.id, text: `You've done ${r.done} of ${r.due} today — ${left} to go: ${names.join(', ')}${more}. You've got this.`, followUps: ['I’m too tired today', ...follow].slice(0, 3) };
    }
    case 'streak': {
      if (habit) {
        const s = computeStreak(habit, data.checkIns, today, ws);
        return { intent, habitId: habit.id, text: `${habit.emoji} ${habit.name}: current streak ${s.current} ${s.unit}${s.current === 1 ? '' : 's'}, best ${s.best}.${s.atRisk ? ' It’s waiting for today’s check-in!' : ''}`, followUps: follow };
      }
      const g = globalStreak(data.checkIns, today);
      const top = active.map((h) => ({ h, s: computeStreak(h, data.checkIns, today, ws) })).sort((a, b) => b.s.current - a.s.current)[0];
      return { intent, text: `You've shown up ${g.current} days in a row (best: ${g.best}). Your longest running habit streak is ${top.h.emoji} ${top.h.name} at ${top.s.current} ${top.s.unit}s.`, followUps: follow };
    }
    case 'yesterday': {
      const y = addDays(today, -1);
      const r = dayRatio(active, data.checkIns, y, ws);
      if (r.due === 0) return { intent, text: 'Nothing was due yesterday, so it was a free day. 🌿', followUps: follow };
      const done = active.filter((h) => isSuccess(h, getCheckIn(data.checkIns, h.id, y)));
      const names = done.slice(0, 4).map((h) => `${h.emoji} ${h.name}`);
      const more = done.length > 4 ? ` and ${done.length - 4} more` : '';
      const lead = done.length === 0 ? 'Yesterday was a quiet one, and that’s okay. Today is a fresh start.' : `Yesterday you did ${r.done} of ${r.due} (${pctText(r.rate)}): ${names.join(', ')}${more}.`;
      return { intent, text: r.done >= r.due ? `${lead} A perfect day! 🎉` : lead, followUps: ['What’s left today?', 'How did I do last week?'] };
    }
    case 'best-day': {
      const rates = weekdayRates(active, data.checkIns, addDays(today, -84), addDays(today, -1), ws).filter((r) => r.due >= 3);
      if (rates.length < 2) return { intent, text: 'I need a few more weeks of check-ins to spot your best day.', followUps: follow };
      const best = rates.reduce((a, b) => (b.rate > a.rate ? b : a));
      const worst = rates.reduce((a, b) => (b.rate < a.rate ? b : a));
      return { intent, text: `**${DAYS[best.day]}** is your power day: ${pctText(best.rate)} of habits done over the last 12 weeks. ${DAYS[worst.day]}s are the trickiest at ${pctText(worst.rate)}, so that’s a good day for tiny versions.`, followUps: ['When do I usually skip?', 'Any suggestions?'] };
    }
    case 'skip-pattern': {
      const target = habit ?? active.map((h) => ({ h, r: last30(h) })).sort((a, b) => a.r.rate - b.r.rate)[0]?.h;
      if (!target) return { intent, text: 'Tell me which habit and I’ll look for a pattern.', followUps: follow };
      const rates = habitWeekdayRates(target, data.checkIns, addDays(today, -84), addDays(today, -1)).filter((r) => r.due >= 3);
      if (rates.length < 2) return { intent, habitId: target.id, text: `I don’t have enough history for ${target.name} yet — check back in a couple of weeks.`, followUps: follow };
      const worst = rates.reduce((a, b) => (b.rate < a.rate ? b : a));
      const best = rates.reduce((a, b) => (b.rate > a.rate ? b : a));
      return { intent, habitId: target.id, text: `You most often skip ${target.emoji} **${target.name}** on **${DAYS[worst.day]}s** (${pctText(worst.rate)} done), and nail it on ${DAYS[best.day]}s (${pctText(best.rate)}). Maybe plan a lighter version — or a rest day — on ${DAYS[worst.day]}s.`, followUps: ['Any suggestions?', 'What’s my best habit?'] };
    }
    case 'mood': {
      const ins = generateInsights({ data, today }).find((i) => i.rule === 'mood-correlation');
      return { intent, text: ins ? ins.message : 'Log your mood alongside check-ins for a couple of weeks and I’ll tell you how your habits and mood relate.', followUps: follow };
    }
    case 'suggest': {
      const ins = generateInsights({ data, today }).filter((i) => i.severity !== 'positive').slice(0, 2);
      if (!ins.length) return { intent, text: 'Honestly? You’re doing great. Keep the rhythm and consider a 30-day challenge to lock in a favourite habit.', followUps: follow };
      return { intent, text: ins.map((i) => `${i.emoji} **${i.title}** — ${i.message}`).join('\n\n'), followUps: follow };
    }
    case 'level': {
      const ctx = buildContext(data, today);
      const unlocked = Object.keys(data.achievements);
      const lv = levelFromXp(computeXp(ctx, unlocked));
      return { intent, text: `You're level ${lv.level} (${levelTitle(lv.level)}) with ${lv.xp.toLocaleString()} XP. ${lv.needed - lv.into} XP to the next level.`, followUps: ['Which achievements are close?'] };
    }
    case 'achievements': {
      const ctx = buildContext(data, today);
      const st = evaluateAchievements(ctx);
      const next = nextAchievements(st, 2);
      const got = st.filter((s) => s.unlocked).length;
      return { intent, text: `You've unlocked ${got} of ${st.length} achievements.${next.length ? ' Closest next: ' + next.map((n) => `${n.def.emoji} ${n.def.name} (${n.current}/${n.target})`).join(', ') + '.' : ''}`, followUps: follow };
    }
    case 'overview': {
      if (habit) return askCoach(habit.name, data, today, backup);
      const day = dayRatio(active, data.checkIns, today, ws);
      const week = rangeRatio(active, data.checkIns, startOfWeekKey(today, ws), today, ws);
      const month = rangeRatio(active, data.checkIns, startOfMonthKey(today), today, ws);
      const g = globalStreak(data.checkIns, today);
      const rows = active.map((h) => ({ h, r: last30(h) })).filter((x) => x.r.due > 0).sort((a, b) => b.r.rate - a.r.rate);
      const lines = [
        `**Today:** ${day.due ? `${day.done} of ${day.due} done` : 'nothing due, enjoy the breather'}`,
        `**This week:** ${week.due ? pctText(week.rate) : '—'} · **This month:** ${month.due ? pctText(month.rate) : '—'}`,
        `**Showing up:** ${g.current} day${g.current === 1 ? '' : 's'} in a row (best ${g.best})`,
      ];
      if (rows.length > 1) lines.push(`**Strongest:** ${rows[0].h.emoji} ${rows[0].h.name} (${pctText(rows[0].r.rate)})`, `**Needs love:** ${rows[rows.length - 1].h.emoji} ${rows[rows.length - 1].h.name} (${pctText(rows[rows.length - 1].r.rate)})`);
      return { intent, text: `Here's your garden at a glance, ${name} 🌿\n\n${lines.join('\n')}`, followUps: ['What’s left today?', 'Any suggestions?', 'How did I do last week?'] };
    }
    case 'habit-summary': {
      const h = habit!;
      const r = last30(h);
      const s = computeStreak(h, data.checkIns, today, ws);
      const avgV = h.type === 'count' || h.type === 'duration' ? averageValue(h, data.checkIns, addDays(today, -30), today) : 0;
      return { intent, habitId: h.id, text: `${h.emoji} **${h.name}** — ${pctText(r.rate)} over 30 days, streak ${s.current} (best ${s.best})${avgV ? `, averaging ${avgV} ${h.type === 'duration' ? 'min' : h.unit ?? ''}` : ''}.`, followUps: [`When do I skip ${h.name.toLowerCase()}?`] };
    }
    case 'comeback': {
      const away = awayStretch(data.habits, data.checkIns, today, data.profile.settings.backfillDays);
      const pick = restartHabit(data.habits, data.checkIns, today, away?.from ?? today, ws);
      const start = pick ? ` Start with ${pick.emoji} **${pick.name}**${pick.tinyVersion ? `, even just “${pick.tinyVersion.replace(/[.!]+$/, '').toLowerCase()}”` : ''}. It's been your steadiest, so it's the easiest win.` : '';
      if (away) {
        const offer = away.slots.length
          ? ' On the Overview, “Count them as rest” turns those days into rest days, so your streaks carry on.'
          : '';
        return { intent, habitId: pick?.id, text: `Welcome back, ${name}! 🌱 You were away ${away.days} days, and that's fine. Gardens rest too.${offer}${start}`, followUps: ['What’s left today?', 'I’m too tired today'] };
      }
      return {
        intent,
        habitId: pick?.id,
        text: `Starting again is the habit that matters most. Don't try to make up for lost days; just do one thing today.${start} Remember: never miss twice, and a tiny version always counts.`,
        followUps: ['I’m too tired today', 'What should I work on?'],
      };
    }
    case 'backup': {
      const st = backupStatus(data.checkIns, backup.lastBackup, null, backup.now);
      const when = st.daysSince === null ? 'You haven’t saved a backup from this device yet' : st.daysSince === 0 ? 'Your last backup was today' : `Your last backup was ${st.daysSince} day${st.daysSince === 1 ? '' : 's'} ago`;
      const since = st.unsaved ? `, and ${st.unsaved} check-in${st.unsaved === 1 ? '' : 's'} since then live only in this browser` : '';
      return {
        intent,
        text: `Everything in Sprig stays on this device; nothing is uploaded. That keeps it private, but clearing your browser's site data would erase it. ${when}${since}. Settings → Your data → **Export JSON** saves one small file you can restore any time. 💾`,
        followUps: follow,
      };
    }
    case 'tiny': {
      const lower = (t: string) => t.replace(/[.!]+$/, '').toLowerCase();
      if (habit) {
        return habit.tinyVersion
          ? { intent, habitId: habit.id, text: `${habit.emoji} The tiny version of **${habit.name}** is “${lower(habit.tinyVersion)}”. Do just that and log it from the row's ⋯ menu. It still counts. 🌱`, followUps: follow }
          : { intent, habitId: habit.id, text: `${habit.emoji} **${habit.name}** doesn't have a tiny version yet. Pick something that takes under two minutes and add it in the habit's editor. You can also log "Did a tiny version" from the row's ⋯ menu today.`, followUps: follow };
      }
      const open = active.filter((h) => h.type !== 'quit' && isDue(h, data.checkIns, today, ws) && !isSuccess(h, getCheckIn(data.checkIns, h.id, today)));
      if (!open.length) return { intent, text: 'Everything due today is already done, so rest easy. 🌙', followUps: follow };
      const list = open.slice(0, 4).map((h) => `${h.emoji} ${h.name}: ${h.tinyVersion ? lower(h.tinyVersion) : 'any two-minute step'}`).join('\n');
      return { intent, text: `Low-energy day? Shrink it, don't skip it. Here's the tiny version of what's left:\n\n${list}\n\nLog one from its ⋯ menu and your streak stays safe.`, followUps: follow };
    }
    case 'timing': {
      const roll = data.profile.settings.dayRolloverHour;
      const ids = new Set((habit ? [habit] : active).map((h) => h.id));
      const sc = slotCounts(data.checkIns, today, roll, ids);
      const who = habit ? `${habit.emoji} **${habit.name}**` : 'your habits';
      if (sc.samples < (habit ? TIMING_MIN_SAMPLES : 5) || !sc.top) {
        return { intent, habitId: habit?.id, text: `I only look at check-ins logged on the day itself, and I don't have enough of those for ${who} yet. Check in as you go for a couple of weeks and I'll spot your rhythm.`, followUps: follow };
      }
      const slot = TIMES_OF_DAY[sc.top];
      const share = Math.round((sc.hits / sc.samples) * 100);
      const lead = `Over the last four weeks you checked off ${who} in the **${slot.label.toLowerCase()}** ${share}% of the time ${slot.emoji}`;
      const tip = habit ? timingSuggestion(habit, data.checkIns, today, roll) : null;
      const moves = habit ? [] : active.flatMap((h) => { const t = timingSuggestion(h, data.checkIns, today, roll); return t ? [`${h.emoji} ${h.name} → ${TIMES_OF_DAY[t.to].label.toLowerCase()}`] : []; });
      const extra = tip
        ? ` It's set for the ${TIMES_OF_DAY[tip.from].label.toLowerCase()}, though. Moving it to ${slot.label} keeps today's list in the order your day runs. You'll find a one-tap button on the Insights page.`
        : moves.length ? ` A few habits might sit better elsewhere: ${moves.join(', ')}. See Insights for one-tap moves.` : '';
      return { intent, habitId: habit?.id, text: `${lead}.${extra}`, followUps: follow };
    }
    default:
      return { intent: 'unknown', text: "I'm not sure about that one yet. I'm a small, offline coach — try asking about your best habit, last week, streaks or when you tend to skip.", followUps: follow };
  }
}

/** Compact, privacy-preserving stats summary sent to an optional LLM. Notes only if the user opts in. */
export function summarizeForLLM(data: ProfileData, today: DateKey, includeNotes = false) {
  const ws = data.profile.settings.weekStart;
  const habits = data.habits.filter((h) => h.status !== 'archived').map((h) => {
    const s = computeStreak(h, data.checkIns, today, ws);
    const wd = habitWeekdayRates(h, data.checkIns, addDays(today, -56), addDays(today, -1));
    return {
      name: h.name,
      type: h.type,
      category: h.category,
      status: h.status,
      timeOfDay: h.timeOfDay,
      target: h.target,
      unit: h.unit,
      streak: s.current,
      bestStreak: s.best,
      rate7: habitRatio(h, data.checkIns, addDays(today, -7), addDays(today, -1), ws).rate,
      rate30: habitRatio(h, data.checkIns, addDays(today, -30), addDays(today, -1), ws).rate,
      weekdayRates: Object.fromEntries(wd.map((r) => [DAYS[r.day].slice(0, 3), r.rate])),
    };
  });
  const notes = includeNotes
    ? Object.values(data.checkIns).filter((c) => c.note && c.date >= addDays(today, -14)).map((c) => ({ date: c.date, note: c.note }))
    : undefined;
  return {
    today,
    name: data.profile.name,
    habits,
    overall: {
      today: dayRatio(data.habits, data.checkIns, today, ws).rate,
      last7: rangeRatio(data.habits, data.checkIns, addDays(today, -7), addDays(today, -1), ws).rate,
      last30: rangeRatio(data.habits, data.checkIns, addDays(today, -30), addDays(today, -1), ws).rate,
      showUpStreak: globalStreak(data.checkIns, today).current,
    },
    topInsights: generateInsights({ data, today }).slice(0, 5).map((i) => i.message),
    notes,
  };
}
