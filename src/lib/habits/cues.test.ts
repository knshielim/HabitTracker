import { cueSuggestions, formatPlan } from './cues';

describe('cues', () => {
  it('offers suggestions for every time of day', () => {
    for (const t of ['morning', 'afternoon', 'evening', 'anytime'] as const)
      expect(cueSuggestions(t).length).toBeGreaterThan(0);
  });
  it('formats an if-then plan', () => {
    expect(formatPlan('after lunch.', 'Read')).toBe('After lunch, I’ll read.');
    expect(formatPlan('  When I get into bed ', 'Floss')).toBe('When I get into bed, I’ll floss.');
  });
  it('keeps acronyms readable apart from the first letter', () => {
    expect(formatPlan('After dinner', 'Walk 8k steps')).toBe('After dinner, I’ll walk 8k steps.');
  });
});
