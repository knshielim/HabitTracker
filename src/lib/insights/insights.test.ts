import { generateDemoData } from '@/data/demo';
import { emptyProfileData } from '@/lib/defaults';
import { ci, doneOn, makeHabit, mapOf } from '@/test/factories';
import { addDays, rangeKeys } from '../date';
import { askCoach, detectIntent, findHabit, summarizeForLLM } from './coach';
import { generateInsights, RULES } from './engine';
import { pctChange, pearson, phi } from './math';
import type { ProfileData } from '../types';

const TODAY = '2024-06-10';

function withHabits(habits: ProfileData['habits'], checkIns: ProfileData['checkIns'], over: Partial<ProfileData> = {}): ProfileData {
  return { ...emptyProfileData(), habits, checkIns, ...over };
}

describe('math', () => {
  it('pearson', () => {
    expect(pearson([1, 2, 3, 4], [2, 4, 6, 8])).toBeCloseTo(1);
    expect(pearson([1, 2, 3, 4], [8, 6, 4, 2])).toBeCloseTo(-1);
    expect(pearson([1, 1], [1, 2])).toBe(0);
    expect(pearson([1, 1, 1], [1, 2, 3])).toBe(0);
  });
  it('phi', () => {
    expect(phi([true, false, true, false], [true, false, true, false])).toBeCloseTo(1);
    expect(phi([true, true], [true, true])).toBe(0);
  });
  it('pctChange', () => {
    expect(pctChange(10, 12)).toBe(20);
    expect(pctChange(0, 5)).toBeNull();
  });
});

describe('insight engine', () => {
  it('has at least 15 rules', () => {
    expect(Object.keys(RULES).length).toBeGreaterThanOrEqual(15);
  });

  it('returns nothing alarming for an empty profile', () => {
    expect(generateInsights({ data: emptyProfileData(), today: TODAY })).toEqual([]);
  });

  it('produces ranked, well-formed insights for demo data', () => {
    const data = generateDemoData(TODAY);
    const out = generateInsights({ data, today: TODAY });
    expect(out.length).toBeGreaterThan(3);
    for (let i = 1; i < out.length; i++) expect(out[i - 1].score).toBeGreaterThanOrEqual(out[i].score);
    for (const i of out) {
      expect(i.title.length).toBeGreaterThan(3);
      expect(i.message.length).toBeGreaterThan(10);
      expect(['positive', 'info', 'warning', 'tip']).toContain(i.severity);
    }
    expect(new Set(out.map((i) => i.id)).size).toBe(out.length);
  });

  it('flags a streak at risk with the user\'s why', () => {
    const h = makeHabit({ startDate: '2024-06-01', why: 'Because books are magic' });
    const data = withHabits([h], mapOf(...doneOn('h1', rangeKeys('2024-06-05', '2024-06-09'))));
    const risk = generateInsights({ data, today: TODAY }).find((i) => i.rule === 'streak-at-risk');
    expect(risk?.message).toContain('Because books are magic');
    expect(risk?.action?.command).toBe('check-in');
  });

  it('detects month-over-month improvement', () => {
    const h = makeHabit({ startDate: '2024-04-01' });
    const may = rangeKeys('2024-05-01', '2024-05-10').filter((_, i) => i % 2 === 0);
    const june = rangeKeys('2024-06-01', '2024-06-10');
    const data = withHabits([h], mapOf(...doneOn('h1', [...may, ...june])));
    const mom = generateInsights({ data, today: TODAY }).find((i) => i.rule === 'month-over-month');
    expect(mom?.message).toMatch(/more habits this month/);
  });

  it('suggests stacking habits that co-occur', () => {
    const a = makeHabit({ id: 'a', name: 'Meditate', startDate: '2024-04-01' });
    const b = makeHabit({ id: 'b', name: 'Journal', startDate: '2024-04-01' });
    const days = rangeKeys('2024-04-12', '2024-06-09');
    const on = days.filter((_, i) => i % 3 !== 0);
    const data = withHabits([a, b], mapOf(...doneOn('a', on), ...doneOn('b', on)));
    expect(generateInsights({ data, today: TODAY }).some((i) => i.rule === 'habit-pair')).toBe(true);
  });

  it('detects an overloaded schedule', () => {
    const habits = Array.from({ length: 7 }, (_, i) => makeHabit({ id: `h${i}`, name: `H${i}`, startDate: '2024-05-01' }));
    const cis = habits.flatMap((h, i) => doneOn(h.id, rangeKeys('2024-05-27', '2024-06-09').filter((_, j) => (j + i) % 4 === 0)));
    const data = withHabits(habits, mapOf(...cis));
    const o = generateInsights({ data, today: TODAY }).find((i) => i.rule === 'overloaded');
    expect(o?.action?.command).toBe('pause-habit');
  });

  it('welcomes users back after time away', () => {
    const h = makeHabit({ startDate: '2024-05-01' });
    const data = withHabits([h], mapOf(ci('h1', '2024-06-04')));
    expect(generateInsights({ data, today: TODAY })[0].rule).toBe('fresh-start');
  });

  it('suggests templates for missing categories', () => {
    const h = makeHabit({ startDate: '2024-06-01', category: 'learning' });
    const data = withHabits([h], {});
    expect(generateInsights({ data, today: TODAY }).find((i) => i.rule === 'suggestion')?.action?.command).toBe('add-template');
  });
});

describe('coach', () => {
  const data = generateDemoData(TODAY);
  it('detects intents', () => {
    expect(detectIntent("what's my best habit?")).toBe('best-habit');
    expect(detectIntent('how did I do last week')).toBe('last-week');
    expect(detectIntent('when do I usually skip exercise?')).toBe('skip-pattern');
    expect(detectIntent('hello')).toBe('greeting');
    expect(detectIntent('banana')).toBe('unknown');
    expect(detectIntent("I'm going on holiday next week")).toBe('break');
    expect(detectIntent('what if I skip while sick?')).toBe('break');
  });
  it('finds habits by fuzzy name', () => {
    expect(findHabit('when do I skip exercising', data.habits)?.name).toBe('Exercise');
    expect(findHabit('tell me about spanish', data.habits)?.name).toBe('Practise Spanish');
    expect(findHabit('nothing here', data.habits)).toBeUndefined();
  });
  it.each([
    "what's my best habit?",
    'worst habit?',
    'how did I do last week?',
    'this week',
    'this month',
    'what is left today',
    'my longest streak',
    'read streak',
    'when do I usually skip exercise?',
    'does my mood relate',
    'any suggestions?',
    'what level am I',
    'achievements',
    'meditate',
    'help',
    'thanks',
    'going on vacation',
    'hi',
    'qwerty',
    'give me a summary of everything',
  ])('answers “%s”', (q) => {
    const r = askCoach(q, data, TODAY);
    expect(r.text.length).toBeGreaterThan(10);
    expect(r.followUps.length).toBeGreaterThan(0);
  });
  it('gives an at-a-glance recap for summary questions', () => {
    expect(detectIntent('give me a summary')).toBe('overview');
    expect(detectIntent('how am I doing overall?')).toBe('overview');
    expect(detectIntent('how did I do last week')).toBe('last-week');
    const r = askCoach('how am I doing?', data, TODAY);
    expect(r.intent).toBe('overview');
    expect(r.text).toMatch(/Today:/);
    expect(r.text).toMatch(/This week:/);
    expect(r.text).toMatch(/in a row/);
  });
  it.each([
    ['how consistent am I?', 'overview'],
    ['show my progress', 'overview'],
    ['list my habits', 'overview'],
    ['what habits am I bad at?', 'worst-habit'],
    ['what are my weak spots?', 'worst-habit'],
    ['I need motivation', 'suggest'],
    ['which habit is at risk?', 'suggest'],
    ['how is my week going?', 'this-week'],
    ['what was my completion rate yesterday?', 'yesterday'],
    ['what are my most productive days?', 'best-day'],
    ['what is my most consistent habit?', 'best-habit'],
  ])('reads “%s” as %s', (q, intent) => {
    expect(detectIntent(q)).toBe(intent);
  });
  it('understands every follow-up chip it offers', () => {
    const chips = new Set<string>(["What's my best habit?", 'How did I do last week?', 'When do I usually skip?', 'Any suggestions?']);
    const seeds = ['hi', 'help', 'best habit', 'worst habit', 'last week', 'this week', 'month', 'today', 'streak', 'mood', 'suggest', 'level', 'badges', 'summary', 'skip', 'tired', 'vacation', 'fell off', 'backup', 'what time do I read', 'qwerty', 'thanks'];
    for (const q of seeds) for (const f of askCoach(q, data, TODAY).followUps) chips.add(f);
    for (const chip of chips) expect(detectIntent(chip), chip).not.toBe('unknown');
    expect(detectIntent('any recommendations?')).toBe('suggest');
    expect(detectIntent('which achievements are close?')).toBe('achievements');
  });
  it('answers about yesterday and the best weekday', () => {
    expect(detectIntent('what did I do yesterday?')).toBe('yesterday');
    expect(detectIntent('which day am I most productive?')).toBe('best-day');
    expect(detectIntent('which day do I skip most?')).toBe('skip-pattern');
    expect(askCoach('what did I do yesterday?', data, TODAY).text).toMatch(/Yesterday/);
    expect(askCoach('what is my best day?', data, TODAY).text).toMatch(/(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day\*\* is your power day/);
    expect(askCoach('what is my best day?', emptyProfileData(), TODAY).text).toMatch(/don't have any/);
  });
  it('names the weekday for skip patterns', () => {
    expect(askCoach('when do I skip exercise', data, TODAY).text).toMatch(/(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day/);
  });
  it('handles empty profiles kindly', () => {
    expect(askCoach('best habit', emptyProfileData(), TODAY).text).toMatch(/don't have any/);
  });
  it('summarises without notes unless opted in', () => {
    const s = summarizeForLLM(data, TODAY);
    expect(s.notes).toBeUndefined();
    expect(s.habits.length).toBeGreaterThan(0);
    expect(JSON.stringify(s)).not.toContain('apiKey');
    expect(summarizeForLLM(data, TODAY, true).notes).toBeDefined();
  });
  it('mentions recent date range sanity', () => {
    expect(addDays(TODAY, -1)).toBe('2024-06-09');
  });
});

describe('never miss twice rule', () => {
  it('nudges after a single miss but not when everything was missed', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-06-01' });
    const b = makeHabit({ id: 'b', name: 'Walk', startDate: '2024-06-01' });
    const data = withHabits([a, b], mapOf(ci('b', '2024-06-09'), ci('a', '2024-06-08')));
    expect(generateInsights({ data, today: TODAY }).find((i) => i.rule === 'never-miss-twice')?.habitId).toBe('a');
    const none = withHabits([a, b], {});
    expect(generateInsights({ data: none, today: TODAY }).some((i) => i.rule === 'never-miss-twice')).toBe(false);
  });
});

describe('tiny versions', () => {
  it('celebrates a few tiny days and suggests a smaller target when it becomes the norm', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-06-01', tinyVersion: 'Read one page.' });
    const few = withHabits([a], mapOf(ci('a', '2024-06-09', { tiny: true }), ci('a', '2024-06-10')));
    const one = generateInsights({ data: few, today: TODAY }).find((i) => i.rule === 'tiny-saves');
    expect(one?.severity).toBe('positive');
    expect(one?.metric?.value).toBe('1');
    const lots = withHabits([a], mapOf(...['2024-06-04', '2024-06-05', '2024-06-07', '2024-06-09'].map((d) => ci('a', d, { tiny: true }))));
    expect(generateInsights({ data: lots, today: TODAY }).find((i) => i.rule === 'tiny-saves')?.severity).toBe('tip');
  });
  it('ignores old, skipped or paused-habit tiny check-ins', () => {
    const a = makeHabit({ id: 'a', startDate: '2024-01-01' });
    const data = withHabits([a], mapOf(ci('a', '2024-05-01', { tiny: true }), ci('a', '2024-06-09', { tiny: true, skipped: true })));
    expect(generateInsights({ data, today: TODAY }).some((i) => i.rule === 'tiny-saves')).toBe(false);
  });
  it('mentions the tiny version in the never-miss-twice nudge', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-06-01', tinyVersion: 'Read one page.' });
    const b = makeHabit({ id: 'b', name: 'Walk', startDate: '2024-06-01' });
    const data = withHabits([a, b], mapOf(ci('a', '2024-06-08'), ci('b', '2024-06-09')));
    expect(generateInsights({ data, today: TODAY }).find((i) => i.rule === 'never-miss-twice')?.message).toContain('(read one page)');
  });
});

describe('coach: tiny versions', () => {
  it('detects low-energy questions', () => {
    expect(detectIntent("I'm too tired today")).toBe('tiny');
    expect(detectIntent("what's the tiny version of reading?")).toBe('tiny');
  });
  it('names a habit’s tiny version, or lists them for what is left today', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-06-01', tinyVersion: 'Read one page.' });
    const b = makeHabit({ id: 'b', name: 'Walk', startDate: '2024-06-01' });
    const data = withHabits([a, b], {});
    expect(askCoach('tiny version of read', data, TODAY).text).toContain('“read one page”');
    const list = askCoach('too tired today', data, TODAY).text;
    expect(list).toContain('Read: read one page');
    expect(list).toContain('Walk: any two-minute step');
    const done = withHabits([a, b], mapOf(ci('a', TODAY), ci('b', TODAY)));
    expect(askCoach('too tired', done, TODAY).text).toContain('already done');
  });
});

describe('coach: backups', () => {
  it('detects data-safety questions without stealing other intents', () => {
    expect(detectIntent('Is my data backed up?')).toBe('backup');
    expect(detectIntent('will I lose my progress if I clear my browser?')).toBe('backup');
    expect(detectIntent('how do I export?')).toBe('backup');
    expect(detectIntent('I fell off, how do I restart?')).toBe('comeback');
  });
  it('says when the last backup was and how much is unsaved', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-05-01' });
    const data = withHabits([a], mapOf(...doneOn('a', ['2024-06-08'])));
    const never = askCoach('is my data safe?', data, TODAY, { lastBackup: null, now: Date.now() }).text;
    expect(never).toContain('haven’t saved a backup');
    expect(never).toContain('Export JSON');
    const recent = askCoach('backup?', data, TODAY, { lastBackup: Date.now() - 3 * 86_400_000, now: Date.now() }).text;
    expect(recent).toContain('3 days ago');
  });
});

describe('coach: coming back', () => {
  it('detects restart questions', () => {
    expect(detectIntent('I fell off, how do I restart?')).toBe('comeback');
    expect(detectIntent("I've been away for a while")).toBe('comeback');
    expect(detectIntent('lost my streak')).toBe('comeback');
    expect(detectIntent('going away next week')).toBe('break');
  });
  it('welcomes you back after a quiet stretch and names an easy first habit', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-05-01', tinyVersion: 'Read one page.' });
    const data = withHabits([a], mapOf(...doneOn('a', rangeKeys('2024-05-20', '2024-06-05'))));
    const text = askCoach('I fell off', data, TODAY).text;
    expect(text).toContain('away 4 days');
    expect(text).toContain('Count them as rest');
    expect(text).toContain('“read one page”');
  });
  it('still encourages a restart without a long gap', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-05-01' });
    const data = withHabits([a], mapOf(...doneOn('a', ['2024-06-08'])));
    expect(askCoach('how do I start again?', data, TODAY).text).toContain('just do one thing today');
  });
});

describe('coach: what is left today', () => {
  it('understands "how many habits are left?"', () => {
    expect(detectIntent('how many habits are left?')).toBe('today');
    expect(detectIntent("what's left?")).toBe('today');
  });
  it('names the habits still to do and skips rested ones', () => {
    const a = makeHabit({ id: 'a', name: 'Read', emoji: '📚', startDate: '2024-05-01' });
    const b = makeHabit({ id: 'b', name: 'Stretch', emoji: '🤸', startDate: '2024-05-01' });
    const c = makeHabit({ id: 'c', name: 'Journal', emoji: '📓', startDate: '2024-05-01' });
    const data = withHabits([a, b, c], mapOf(...doneOn('a', [TODAY]), ci('c', TODAY, { value: 0, completed: false, skipped: true })));
    const res = askCoach('what is left today?', data, TODAY);
    expect(res.text).toContain('1 to go: 🤸 Stretch');
    expect(res.text).not.toContain('Journal');
    expect(res.habitId).toBe('b');
  });
  it('celebrates a finished day', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-05-01' });
    expect(askCoach('anything left?', withHabits([a], mapOf(...doneOn('a', [TODAY]))), TODAY).text).toContain('done today');
  });
});

describe('coach: resting one habit', () => {
  it('routes injury questions to the break answer and names resting habits', () => {
    expect(detectIntent('my knee is sore, can I rest my run?')).toBe('break');
    expect(detectIntent('I got injured')).toBe('break');
    const run = makeHabit({ id: 'r', name: 'Run', startDate: '2024-05-01' });
    const read = makeHabit({ id: 'b', name: 'Read', startDate: '2024-05-01' });
    const rest = mapOf(...[1, 2, 3].map((i) => ci('r', addDays(TODAY, i), { skipped: true, completed: false, value: 0 })));
    const text = askCoach('I hurt my knee, I am injured', withHabits([run, read], rest), TODAY).text;
    expect(text).toContain('Rest for a while');
    expect(text).toMatch(/Resting right now: \*\*Run\*\* until/);
    expect(text).not.toMatch(/\*\*Read\*\* until/);
  });
});

describe('slipping habit', () => {
  it('offers to rest the habit that dropped the most', () => {
    const a = makeHabit({ id: 'a', name: 'Read', startDate: '2024-05-01' });
    const b = makeHabit({ id: 'b', name: 'Walk', startDate: '2024-05-01' });
    const data = withHabits(
      [a, b],
      mapOf(
        ...doneOn('a', rangeKeys(addDays(TODAY, -28), addDays(TODAY, -15))),
        ...doneOn('b', rangeKeys(addDays(TODAY, -28), addDays(TODAY, -1))),
      ),
    );
    const slip = generateInsights({ data, today: TODAY }).find((i) => i.rule === 'slipping');
    expect(slip?.habitId).toBe('a');
    expect(slip?.action).toEqual({ label: 'Rest it a while', command: 'rest-habit', payload: { habitId: 'a' } });
    expect(slip?.message).toContain('rest');
  });
});
