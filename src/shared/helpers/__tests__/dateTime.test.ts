import { describe, expect, test } from 'vitest';

import { formatDateTime } from '../formatDateTime';
import { formatDatetimeLocal } from '../formatDatetimeLocal';
import { parseDatetimeLocal } from '../parseDatetimeLocal';

const MAR_15_2026_14_30 = new Date(2026, 2, 15, 14, 30).getTime();
const JAN_05_2026_09_07 = new Date(2026, 0, 5, 9, 7).getTime();

describe('formatDateTime', () => {
  test('formats date and time for the user', () => {
    expect(formatDateTime(MAR_15_2026_14_30)).toBe('15 Mar 2026, 14:30');
  });

  test('pads time components', () => {
    expect(formatDateTime(JAN_05_2026_09_07)).toBe('5 Jan 2026, 09:07');
  });
});

describe('formatDatetimeLocal', () => {
  test('formats a value for a datetime-local input', () => {
    expect(formatDatetimeLocal(MAR_15_2026_14_30)).toBe('2026-03-15T14:30');
  });

  test('pads month, day, hours and minutes', () => {
    expect(formatDatetimeLocal(JAN_05_2026_09_07)).toBe('2026-01-05T09:07');
  });
});

describe('parseDatetimeLocal', () => {
  test('parses a datetime-local value back to epoch ms', () => {
    expect(parseDatetimeLocal('2026-03-15T14:30')).toBe(MAR_15_2026_14_30);
  });

  test('round-trips with formatDatetimeLocal', () => {
    expect(parseDatetimeLocal(formatDatetimeLocal(JAN_05_2026_09_07)))
      .toBe(JAN_05_2026_09_07);
  });

  test('returns NaN for a value without a time part', () => {
    expect(parseDatetimeLocal('2026-03-15')).toBeNaN();
  });

  test('returns NaN for a value without minutes', () => {
    expect(parseDatetimeLocal('2026-03-15T14')).toBeNaN();
  });

  test('returns NaN for arbitrary text', () => {
    expect(parseDatetimeLocal('tomorrow')).toBeNaN();
    expect(parseDatetimeLocal('')).toBeNaN();
  });
});
