import type { User } from '../migrations/00000-createTableUsers';
import type { Journey } from '../migrations/00002-createTableJourneys';

export type Activity = {
  type: string | null;
  createdAt: Date | null;
  // Title of the diary, or text of the comment
  detail: string | null;
  // Number of liked photos
  amount: number | null;
  // Who did it
  userId: User['id'];
  givenName: User['givenName'];
  imageUrl: User['imageUrl'];
  // Where it happened
  journeyId: Journey['id'];
  journeyUserId: Journey['userId'];
  journeyTitle: Journey['title'];
  countryAdm0A3: Journey['countryAdm0A3'];
};

// What somebody did, to be followed by the title of the journey
export function describeActivity(
  { type, detail, amount }: Pick<Activity, 'type' | 'detail' | 'amount'>,
  countryName: string,
) {
  switch (type) {
    case 'journey':
      return `added a journey in ${countryName}:`;
    case 'diary':
      return `wrote the diary "${detail}" in`;
    case 'comment':
      return 'commented on';
    case 'like':
      return `liked ${amount === 1 ? 'a photo' : `${amount} photos`} of`;
    default:
      return 'updated';
  }
}

const units = [
  { unit: 'year', seconds: 365 * 24 * 60 * 60 },
  { unit: 'month', seconds: 30 * 24 * 60 * 60 },
  { unit: 'week', seconds: 7 * 24 * 60 * 60 },
  { unit: 'day', seconds: 24 * 60 * 60 },
  { unit: 'hour', seconds: 60 * 60 },
  { unit: 'minute', seconds: 60 },
] as const;

const relativeTimeFormat = new Intl.RelativeTimeFormat('en', {
  numeric: 'auto',
});

// For example "5 minutes ago" or "yesterday"
export function formatTimeAgo(date: Date, now: Date) {
  const seconds = (now.getTime() - date.getTime()) / 1000;
  for (const { unit, seconds: unitSeconds } of units) {
    if (seconds >= unitSeconds) {
      return relativeTimeFormat.format(
        -Math.floor(seconds / unitSeconds),
        unit,
      );
    }
  }
  return 'just now';
}
