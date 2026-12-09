import { doneOn, makeHabit, mapOf, ci } from '@/test/factories';
import { rangeKeys } from '../date';
import { autoApplyFreezes, freezeAwardFor } from './freeze';
import { tuningSuggestion } from './tuning';

describe('streak freezes', () => {
  const h = makeHabit({ startDate: '2024-06-01' });
  it('awards a token on every 7th consecutive day, once', () => {
    const m = mapOf(...doneOn('h1', rangeKeys('2024-06-01', '2024-06-07')));
    expect(freezeAwardFor(h, m, '2024-06-07', [], 0)).toBe('h1|2024-06-07|7');
    expect(freezeAwardFor(h, m, '2024-06-07', ['h1|2024-06-07|7'], 0)).toBeNull();
    expect(freezeAwardFor(h, m, '2024-06-07', [], 3)).toBeNull();
    expect(freezeAwardFor(h, m, '2024-06-06', [], 0)).toBeNull();
  });
  it('protects the longest at-risk streaks first, limited by tokens', () => {
    const a = makeHabit({ id: 'a', startDate: '2024-06-01' });
    const b = makeHabit({ id: 'b', startDate: '2024-06-01' });
    const c = makeHabit({ id: 'c', startDate: '2024-06-01' });
    const m = mapOf(
      ...doneOn('a', rangeKeys('2024-06-01', '2024-06-08')), // 8 days, missed 9th
      ...doneOn('b', rangeKeys('2024-06-04', '2024-06-08')), // 5 days
      ...doneOn('c', rangeKeys('2024-06-07', '2024-06-08')), // 2 days (below min)
    );
    const res = autoApplyFreezes([a, b, c], m, '2024-06-10', 1);
    expect(res.saved.map((x) => x.habit.id)).toEqual(['a']);
    expect(res.checkIns[0]).toMatchObject({ habitId: 'a', date: '2024-06-09', frozen: true });
    expect(autoApplyFreezes([a, b, c], m, '2024-06-10', 3).saved).toHaveLength(2);
    expect(autoApplyFreezes([a], m, '2024-06-10', 0).saved).toHaveLength(0);
  });
  it('does nothing when yesterday was done or skipped', () => {
    const m = mapOf(...doneOn('h1', rangeKeys('2024-06-01', '2024-06-08')), ci('h1', '2024-06-09', { skipped: true, completed: false }));
    expect(autoApplyFreezes([h], m, '2024-06-10', 3).saved).toHaveLength(0);
  });
});

describe('difficulty tuning', () => {
  it('suggests raising a target that is always hit', () => {
    const h = makeHabit({ type: 'count', target: 8, step: 1, unit: 'glasses', startDate: '2024-05-01' });
    const m = mapOf(...doneOn('h1', rangeKeys('2024-05-20', '2024-06-09'), { value: 8 }));
    expect(tuningSuggestion(h, m, '2024-06-10')).toMatchObject({ direction: 'raise', from: 8, to: 10 });
  });
  it('suggests lowering a target that is rarely reached', () => {
    const h = makeHabit({ type: 'duration', target: 30, step: 5, startDate: '2024-05-01' });
    const m = mapOf(...doneOn('h1', rangeKeys('2024-05-20', '2024-06-09'), { value: 5, completed: false }));
    const t = tuningSuggestion(h, m, '2024-06-10');
    expect(t?.direction).toBe('lower');
    expect(t!.to).toBeLessThan(30);
    expect(t!.to).toBeGreaterThan(0);
  });
  it('needs two weeks of data and ignores boolean habits', () => {
    expect(tuningSuggestion(makeHabit({ type: 'count', target: 8, startDate: '2024-06-05' }), {}, '2024-06-10')).toBeNull();
    expect(tuningSuggestion(makeHabit(), {}, '2024-06-10')).toBeNull();
  });
});
