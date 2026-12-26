import { expect, test } from '@jest/globals';
import { describeActivity, formatTimeAgo } from '../activityFeed';

test('describeActivity describes all kinds of activities', () => {
  const describe = (type: string, detail: string | null, amount = 1) =>
    describeActivity({ type, detail, amount }, 'Spain');

  expect(describe('journey', null)).toBe('added a journey in Spain:');
  expect(describe('diary', 'Day 1')).toBe('wrote the diary "Day 1" in');
  expect(describe('comment', 'Nice!')).toBe('commented on');
  expect(describe('like', null)).toBe('liked a photo of');
  expect(describe('like', null, 3)).toBe('liked 3 photos of');
});

test('formatTimeAgo uses the largest fitting unit', () => {
  const now = new Date('2026-06-15T12:00:00Z');

  for (const [date, expected] of [
    ['2026-06-15T11:59:30Z', 'just now'],
    // Clocks of the database and the server can differ slightly
    ['2026-06-15T12:00:02Z', 'just now'],
    ['2026-06-15T11:58:59Z', '1 minute ago'],
    ['2026-06-15T09:00:00Z', '3 hours ago'],
    ['2026-06-14T10:00:00Z', 'yesterday'],
    ['2026-06-10T12:00:00Z', '5 days ago'],
    ['2026-06-01T12:00:00Z', '2 weeks ago'],
    ['2026-04-01T12:00:00Z', '2 months ago'],
    ['2024-01-01T12:00:00Z', '2 years ago'],
  ] as const) {
    expect(formatTimeAgo(new Date(date), now)).toBe(expected);
  }
});
