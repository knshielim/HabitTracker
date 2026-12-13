import { generateDemoData } from '@/data/demo';
import { ci, makeHabit, mapOf } from '@/test/factories';
import { addDays, fromKey } from '../date';
import { emptyProfileData } from '../defaults';
import { askCoach, detectIntent } from './coach';
import { generateInsights } from './engine';
import { loggedSlot, slotForHour, timingSuggestion } from './timing';

const TODAY = '2024-06-10';
/** Local timestamp for `date` at `hour` (hour may exceed 23 to mean "after midnight"). */
const at = (date: string, hour: number) => fromKey(date).getTime() + (hour - 12) * 3_600_000;
const days = (n: number) => Array.from({ length: n }, (_, i) => addDays(TODAY, -i));

describe('slotForHour', () => {
  it.each([
    [4, 'morning'], [11, 'morning'], [12, 'afternoon'], [16, 'afternoon'], [17, 'evening'], [23, 'evening'], [0, 'evening'], [3, 'evening'],
  ] as const)('%i → %s', (h, slot) => expect(slotForHour(h)).toBe(slot));
});

describe('loggedSlot', () => {
  it('uses the hour of a same-day log', () => {
    expect(loggedSlot(TODAY, at(TODAY, 8))).toBe('morning');
    expect(loggedSlot(TODAY, at(TODAY, 21))).toBe('evening');
  });
  it('ignores backfills and missing timestamps', () => {
    expect(loggedSlot(TODAY, at(addDays(TODAY, 2), 9))).toBeNull();
    expect(loggedSlot(TODAY, 0)).toBeNull();
  });
  it('counts a small-hours log as the evening before when the day rolls over late', () => {
    const oneAm = at(TODAY, 25);
    expect(loggedSlot(TODAY, oneAm)).toBeNull();
    expect(loggedSlot(TODAY, oneAm, 3)).toBe('evening');
  });
});

describe('timingSuggestion', () => {
  const habit = makeHabit({ timeOfDay: 'morning' });
  const logs = (n: number, hour: number, from = 0) => days(n + from).slice(from).map((d) => ci('h1', d, { createdAt: at(d, hour) }));

  it('suggests the slot where the habit is reliably checked off', () => {
    const map = mapOf(...logs(9, 20), ...logs(1, 8, 9));
    expect(timingSuggestion(habit, map, TODAY)).toEqual({ from: 'morning', to: 'evening', samples: 10, hits: 9 });
  });

  it('needs enough same-day samples', () => {
    expect(timingSuggestion(habit, mapOf(...logs(7, 20)), TODAY)).toBeNull();
    const backfilled = days(12).map((d) => ci('h1', d, { createdAt: at(TODAY, 20) }));
    // Only today's own check-in was logged on its day.
    expect(timingSuggestion(habit, mapOf(...backfilled), TODAY)).toBeNull();
  });

  it('stays quiet when logs are mixed or already match', () => {
    expect(timingSuggestion(habit, mapOf(...logs(6, 20), ...logs(4, 14, 6)), TODAY)).toBeNull();
    expect(timingSuggestion(habit, mapOf(...logs(10, 8)), TODAY)).toBeNull();
  });

  it('skips anytime, quit and inactive habits, and ignores old or skipped days', () => {
    const map = mapOf(...logs(10, 20));
    expect(timingSuggestion(makeHabit({ timeOfDay: 'anytime' }), map, TODAY)).toBeNull();
    expect(timingSuggestion(makeHabit({ timeOfDay: 'morning', type: 'quit' }), map, TODAY)).toBeNull();
    expect(timingSuggestion(makeHabit({ timeOfDay: 'morning', status: 'paused' }), map, TODAY)).toBeNull();
    expect(timingSuggestion(habit, mapOf(...logs(10, 20, 30)), TODAY)).toBeNull();
    expect(timingSuggestion(habit, mapOf(...logs(10, 20).map((c) => ({ ...c, skipped: true }))), TODAY)).toBeNull();
  });
});

describe('timing insight rule', () => {
  it('offers a one-tap move with the target slot', () => {
    const data = { ...emptyProfileData(), habits: [makeHabit({ timeOfDay: 'morning', name: 'Stretch' })], checkIns: mapOf(...days(10).map((d) => ci('h1', d, { createdAt: at(d, 21) }))) };
    const card = generateInsights({ data, today: TODAY }).find((i) => i.rule === 'timing');
    expect(card?.title).toBe('Stretch seems to be an evening habit');
    expect(card?.action).toMatchObject({ command: 'set-time-of-day', payload: { habitId: 'h1', timeOfDay: 'evening' } });
  });

  it('shows up in the demo for Practise Spanish (afternoon, done in the evening)', () => {
    const data = generateDemoData(TODAY);
    const card = generateInsights({ data, today: TODAY }).find((i) => i.rule === 'timing');
    expect(card?.habitId).toBe('demo-spanish');
  });
});

describe('coach timing intent', () => {
  it('detects time-of-day questions without stealing skip questions', () => {
    expect(detectIntent('When do I usually do exercise?')).toBe('timing');
    expect(detectIntent('am I a morning person?')).toBe('timing');
    expect(detectIntent('when do I usually skip exercise?')).toBe('skip-pattern');
  });

  it('answers for one habit and points out a better slot', () => {
    const data = { ...emptyProfileData(), habits: [makeHabit({ timeOfDay: 'morning', name: 'Stretch' })], checkIns: mapOf(...days(10).map((d) => ci('h1', d, { createdAt: at(d, 21) }))) };
    const r = askCoach('what time do I do stretch?', data, TODAY);
    expect(r.intent).toBe('timing');
    expect(r.habitId).toBe('h1');
    expect(r.text).toMatch(/\*\*evening\*\* 100%/);
    expect(r.text).toMatch(/set for the morning/);
  });

  it('is honest when there is too little same-day data', () => {
    const data = { ...emptyProfileData(), habits: [makeHabit({ timeOfDay: 'morning' })], checkIns: {} };
    expect(askCoach('am I a night owl?', data, TODAY).text).toMatch(/don't have enough/);
  });
});
