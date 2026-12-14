import { addDays, diffDays, fromKey, rangeKeys, weekday } from '@/lib/date';
import { createProfile, emptyProfileData } from '@/lib/defaults';
import { buildContext } from '@/lib/gamification/context';
import { evaluateAchievements } from '@/lib/gamification/achievements';
import { ciKey, isScheduled } from '@/lib/habits/schedule';
import type { CheckIn, Habit, Mood, ProfileData } from '@/lib/types';
import { seededRandom } from '@/lib/utils';

interface DemoHabit extends Omit<Habit, 'createdAt' | 'updatedAt' | 'startDate' | 'order' | 'reminders'> {
  p: number;
  /** Probability multipliers by weekday (0=Sun). */
  wd?: Partial<Record<number, number>>;
  startOffset: number;
  hour: number;
  /** Force completions in the last N days (to show off streaks). */
  hotStreak?: number;
  todayDone?: number | boolean;
}

const HABITS: DemoHabit[] = [
  { id: 'demo-water', name: 'Drink water', emoji: '💧', color: 'sky', category: 'health', type: 'count', target: 8, unit: 'glasses', step: 1, schedule: { kind: 'daily' }, timeOfDay: 'anytime', why: 'Hydration keeps my energy and focus up during long study days.', cue: 'Whenever I sit down at my desk', status: 'active', p: 0.82, startOffset: 92, hour: 9, hotStreak: 9, todayDone: 8 },
  { id: 'demo-exercise', tinyVersion: 'Ten squats by the kettle', name: 'Exercise', emoji: '🏋️', color: 'orange', category: 'fitness', type: 'duration', target: 20, unit: 'min', step: 5, schedule: { kind: 'daily' }, timeOfDay: 'morning', why: 'Strong body, clear mind — and better sleep.', status: 'active', p: 0.7, wd: { 0: 0.6, 6: 0.7, 1: 1.2 }, startOffset: 92, hour: 7, hotStreak: 7, todayDone: 22 },
  { id: 'demo-read', tinyVersion: 'Read one page', name: 'Read', emoji: '📚', color: 'violet', category: 'learning', type: 'boolean', schedule: { kind: 'daily' }, timeOfDay: 'evening', why: 'Books make me a sharper, calmer thinker.', cue: 'When I get into bed', status: 'active', p: 0.8, startOffset: 92, hour: 21, hotStreak: 12, todayDone: true },
  { id: 'demo-meditate', tinyVersion: 'Three slow breaths', name: 'Meditate', emoji: '🧘', color: 'teal', category: 'mindfulness', type: 'duration', target: 10, unit: 'min', step: 5, schedule: { kind: 'daily' }, timeOfDay: 'morning', why: 'Ten quiet minutes make the whole day kinder.', cue: 'After I pour my morning coffee', status: 'active', p: 0.6, wd: { 1: 1.1, 5: 0.8 }, startOffset: 75, hour: 7, hotStreak: 5, todayDone: 0 },
  { id: 'demo-journal', tinyVersion: 'Write one sentence', name: 'Journal', emoji: '📓', color: 'pink', category: 'mindfulness', type: 'boolean', schedule: { kind: 'daily' }, timeOfDay: 'evening', why: 'Writing untangles my thoughts.', status: 'active', p: 0.55, wd: { 5: 0.6, 6: 0.7 }, startOffset: 60, hour: 22, hotStreak: 4, todayDone: false },
  { id: 'demo-spanish', name: 'Practise Spanish', emoji: '🗣️', color: 'blue', category: 'learning', type: 'duration', target: 15, unit: 'min', step: 5, schedule: { kind: 'timesPerWeek', n: 4 }, timeOfDay: 'afternoon', why: 'Order tapas in Spanish on my grad trip.', status: 'active', p: 0.55, wd: { 0: 0.5 }, startOffset: 70, hour: 20 },
  { id: 'demo-nophone', name: 'No phone in bed', emoji: '📵', color: 'red', category: 'mindfulness', type: 'quit', schedule: { kind: 'daily' }, timeOfDay: 'evening', why: 'Better sleep, less doomscrolling.', status: 'paused', p: 0.5, startOffset: 50, hour: 23 },
];

const NOTES = [
  'Felt great after this one.', 'Hard to start, glad I did.', 'Did it with a friend!', 'Short session but it counts.',
  'New personal best 💪', 'Tired today, kept it light.', 'Really enjoyed this chapter.', 'Morning sunshine helped.',
  'Busy day — squeezed it in.', 'Calm and focused.',
];

/**
 * Rich, deterministic demo data: ~90 days of history with weekday effects, an upward
 * trend, hot streaks, moods, notes, journal entries, a routine and challenges.
 */
export function generateDemoData(today: string, name = 'Keisha', seed = 42): ProfileData {
  const rnd = seededRandom(seed);
  const profile = createProfile(name, { onboarded: true, freezeTokens: 2, companionName: 'Pip', avatar: 'initials' });
  const data = emptyProfileData(profile);
  const now = fromKey(today).getTime();

  data.habits = HABITS.map((d, i) => {
    const { p: _p, wd: _wd, startOffset, hour: _h, hotStreak: _hs, todayDone: _td, ...rest } = d;
    const start = addDays(today, -startOffset);
    return { ...rest, startDate: start, order: i, reminders: d.hour < 12 ? ['07:30'] : [], createdAt: fromKey(start).getTime(), updatedAt: now };
  });

  const checkIns: Record<string, CheckIn> = {};
  const put = (c: CheckIn) => (checkIns[ciKey(c.habitId, c.date)] = c);

  for (const [i, d] of HABITS.entries()) {
    const h = data.habits[i];
    const start = h.startDate;
    for (const date of rangeKeys(start, addDays(today, -1))) {
      if (!isScheduled(h, date)) continue;
      const ago = diffDays(date, today); // days ago
      const trend = 0.12 * (1 - ago / 92); // improving over time
      // Journal leans on Meditate (a mindful evening tends to follow a mindful morning), so the
      // "Often done with" link and the habit-pair insight show up whatever weekday it is.
      const pair = h.id === 'demo-journal' ? (checkIns[ciKey('demo-meditate', date)]?.completed ? 1.6 : 0.3) : 1;
      const p = Math.min(0.97, d.p * (d.wd?.[weekday(date)] ?? 1) * pair + trend);
      const hot = !!d.hotStreak && ago <= d.hotStreak;
      const roll = rnd();
      const ts = fromKey(date).getTime() - 12 * 3600_000 + (d.hour + rnd() * 1.5) * 3600_000;
      if (h.status === 'paused' && ago < 12) continue;
      // A couple of genuinely off days (travel, illness) keep the demo honest.
      if (ago === 27 || ago === 58) continue;
      if (hot || roll < p) {
        const value = h.type === 'count' ? Math.max(h.target!, Math.round(h.target! * (0.9 + rnd() * 0.3))) : h.type === 'duration' ? Math.round(h.target! * (1 + rnd() * 0.6)) : 1;
        const mood = rnd() < 0.35 ? ((3 + Math.floor(rnd() * 3)) as Mood) : undefined;
        const note = rnd() < 0.08 ? NOTES[Math.floor(rnd() * NOTES.length)] : undefined;
        put({ id: `ci-${h.id}-${date}`, habitId: h.id, date, value, completed: true, mood, note, createdAt: ts });
      } else if (roll > 0.97 && h.schedule.kind === 'daily') {
        put({ id: `ci-${h.id}-${date}`, habitId: h.id, date, value: 0, completed: false, skipped: true, createdAt: ts });
      } else if ((h.type === 'count' || h.type === 'duration') && roll < p + 0.15) {
        put({ id: `ci-${h.id}-${date}`, habitId: h.id, date, value: Math.round(h.target! * (0.3 + rnd() * 0.4)), completed: false, createdAt: ts });
      }
    }
    // Today
    if (d.todayDone !== undefined && d.todayDone !== false && d.todayDone !== 0) {
      const value = typeof d.todayDone === 'number' ? d.todayDone : 1;
      put({ id: `ci-${h.id}-${today}`, habitId: h.id, date: today, value, completed: h.target ? value >= h.target : true, createdAt: now - 3 * 3600_000 });
    }
  }
  // A freeze that once saved the Read streak.
  const frozenDay = addDays(today, -40);
  // A few low-energy days where the tiny version kept the streak alive (already-completed
  // days only, so streaks and rates are unchanged).
  for (const [hid, ago] of [['demo-exercise', 4], ['demo-journal', 6], ['demo-exercise', 11]] as const) {
    const c = checkIns[ciKey(hid, addDays(today, -ago))];
    if (c?.completed) put({ ...c, tiny: true, value: hid === 'demo-exercise' ? 5 : c.value });
  }
  put({ id: `ci-demo-read-${frozenDay}`, habitId: 'demo-read', date: frozenDay, value: 0, completed: false, frozen: true, createdAt: now });
  data.checkIns = checkIns;

  // Day moods, correlated with completion.
  for (const date of rangeKeys(addDays(today, -85), today)) {
    if (rnd() > 0.7) continue;
    const done = data.habits.filter((h) => checkIns[ciKey(h.id, date)]?.completed).length;
    const base = 1.6 + done * 0.55 + (rnd() - 0.5) * 1.2;
    const mood = Math.max(1, Math.min(5, Math.round(base))) as Mood;
    data.dayLogs[date] = { date, mood };
  }
  data.dayLogs[addDays(today, -2)] = { date: addDays(today, -2), mood: 4, note: 'Presentation went well — celebrated with a long walk.' };

  // Journal: weekly reviews on recent Sundays + a few daily entries.
  let sunday = addDays(today, -((weekday(today) + 7) % 7 || 7));
  const wins = ['Kept my reading streak going every night.', 'Hit the gym 5 times!', 'Meditated even on a stressful exam day.', 'Drank enough water all week.', 'Finally finished my book.', 'Got back on track after a slow Monday.'];
  const obstacles = ['Late nights before deadlines.', 'Weekend plans threw off my routine.', 'Felt under the weather midweek.', 'Too much screen time in bed.', 'Skipped meditation when rushing.', 'Travel day on Friday.'];
  const plans = ['Meditate right after brushing teeth.', 'Lay out gym clothes the night before.', 'Phone charges outside the bedroom.', 'Read 10 pages at lunch too.', 'Schedule Spanish on the bus ride.', 'Plan a rest day on Saturday.'];
  for (let i = 0; i < 6; i++) {
    data.journal.push({ id: `j-wr-${i}`, date: sunday, type: 'weekly-review', content: '', wins: wins[i], obstacles: obstacles[i], plan: plans[i], mood: (3 + (i % 3)) as Mood, createdAt: fromKey(sunday).getTime() + 7 * 3600_000 });
    sunday = addDays(sunday, -7);
  }
  const daily = ['Grateful for a slow breakfast and good coffee.', 'Studied for 3 hours straight — the focus timer really helps.', 'Tried a new running route by the river.', 'Called mum, felt really good to catch up.'];
  daily.forEach((content, i) => {
    const date = addDays(today, -(3 + i * 5));
    data.journal.push({ id: `j-d-${i}`, date, type: 'daily', content, mood: 4, createdAt: fromKey(date).getTime() + 9 * 3600_000 });
  });
  data.journal.sort((a, b) => (a.date < b.date ? 1 : -1));

  data.routines = [
    { id: 'r-morning', name: 'Morning routine', emoji: '🌅', habitIds: ['demo-water', 'demo-meditate', 'demo-exercise'], timeOfDay: 'morning' },
    { id: 'r-evening', name: 'Wind-down', emoji: '🌙', habitIds: ['demo-read', 'demo-journal'], timeOfDay: 'evening' },
  ];
  data.challenges = [
    { id: 'c-read30', habitId: 'demo-read', length: 30, startDate: addDays(today, -17), status: 'active' },
    { id: 'c-med7', habitId: 'demo-meditate', length: 7, startDate: addDays(today, -60), status: 'completed', completedAt: fromKey(addDays(today, -53)).getTime() },
  ];
  data.focusSessions = Array.from({ length: 24 }, (_, i) => {
    const habitId = ['demo-exercise', 'demo-meditate', 'demo-spanish'][i % 3];
    const date = addDays(today, -(i * 3 + 1));
    return { id: `f-${i}`, habitId, date, minutes: [25, 10, 15][i % 3], endedAt: fromKey(date).getTime() };
  });
  profile.freezeAwards = ['demo-read|' + addDays(today, -5) + '|7', 'demo-water|' + addDays(today, -2) + '|7'];

  // Backdate achievement unlocks by replaying history weekly.
  const all = data.checkIns;
  for (let back = 84; back >= 0; back -= 7) {
    const cutoff = addDays(today, -back);
    const partial: ProfileData = { ...data, checkIns: Object.fromEntries(Object.entries(all).filter(([, c]) => c.date <= cutoff)), journal: data.journal.filter((j) => j.date <= cutoff), focusSessions: data.focusSessions.filter((f) => f.date <= cutoff), challenges: data.challenges.filter((c) => c.status !== 'completed' || (c.completedAt ?? 0) <= fromKey(cutoff).getTime()) };
    for (const s of evaluateAchievements(buildContext(partial, cutoff))) {
      if (s.unlocked && !data.achievements[s.def.id]) data.achievements[s.def.id] = { id: s.def.id, unlockedAt: fromKey(cutoff).getTime() - Math.floor(rnd() * 5) * 86_400_000 };
    }
  }
  return data;
}
