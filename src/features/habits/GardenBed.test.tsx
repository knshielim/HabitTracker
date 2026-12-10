import { describe, expect, it } from 'vitest';
import { plantStage } from './GardenBed';

describe('plantStage', () => {
  it('grows from seed to bloom as a daily streak lengthens', () => {
    expect([0, 1, 3, 4, 9, 10, 20, 21, 100].map((d) => plantStage(d, 'day'))).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
  it('counts weekly and monthly streaks in days', () => {
    expect(plantStage(1, 'week')).toBe(2);
    expect(plantStage(3, 'week')).toBe(4);
    expect(plantStage(1, 'month')).toBe(4);
    expect(plantStage(0, 'month')).toBe(0);
  });
});
