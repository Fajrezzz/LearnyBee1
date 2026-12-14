import { describe, expect, it } from 'vitest';
import { addLocalDays, countDaysInCurrentWeek, getStreakState, localDateKey } from './dates.js';

describe('local date and learning activity helpers', () => {
  it('uses the local calendar date rather than a UTC date slice', () => {
    const localDate = new Date(2026, 0, 3, 23, 45, 0);
    expect(localDateKey(localDate)).toBe('2026-01-03');
  });

  it('adds calendar days across month and leap-year boundaries', () => {
    expect(addLocalDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addLocalDays('2024-02-29', 1)).toBe('2024-03-01');
    expect(addLocalDays('2025-01-01', -1)).toBe('2024-12-31');
  });

  it('counts a streak that continued through yesterday, and resets a broken streak', () => {
    const current = getStreakState(['2026-05-01', '2026-05-02', '2026-05-03'], new Date(2026, 4, 4, 12));
    expect(current).toMatchObject({ current: 3, longest: 3, activeToday: false, today: '2026-05-04' });

    const broken = getStreakState(['2026-05-01', '2026-05-03'], new Date(2026, 4, 5, 12));
    expect(broken).toMatchObject({ current: 0, longest: 1, activeToday: false });
  });

  it('counts distinct active dates from Monday through the local current day', () => {
    const dates = ['2026-05-03', '2026-05-04', '2026-05-05', '2026-05-05', '2026-05-06', '2026-05-07'];
    expect(countDaysInCurrentWeek(dates, new Date(2026, 4, 6, 16))).toBe(3);
  });
});
