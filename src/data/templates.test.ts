import { describe, expect, it } from 'vitest';
import { habitFromTemplate } from '@/lib/defaults';
import { TEMPLATES } from './templates';

describe('templates', () => {
  it('has 40+ unique templates', () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
  });
  it('gives every non-quit template a tiny version, and no quit template one', () => {
    for (const t of TEMPLATES) {
      if (t.type === 'quit') expect(t.tinyVersion).toBeUndefined();
      else expect(t.tinyVersion, t.id).toBeTruthy();
    }
  });
  it('carries the tiny version into a new habit', () => {
    const read = TEMPLATES.find((t) => t.id === 'read')!;
    expect(habitFromTemplate(read, 0, '2024-06-01').tinyVersion).toBe('Read one page');
  });
});
