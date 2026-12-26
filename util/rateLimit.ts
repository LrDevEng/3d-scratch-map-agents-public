import 'server-only';
import { createHash } from 'node:crypto';
import {
  countAttemptsInsecure,
  createAttemptsInsecure,
  deleteAttemptsInsecure,
} from '../database/attempts';

type Limit = { name: string; max: number };

export const rateLimitWindowMinutes = 15;

// The first address is the client. Vercel sets this header itself, so clients
// can not fake it there. Behind other proxies they might, which is why log ins
// are also limited per email.
export function getClientIp(request: Request) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  return forwardedFor?.split(',')[0]?.trim() || 'unknown';
}

// Counts an attempt against all limits. The attempt is stored before counting,
// so many requests at the same time can not slip through together. Attempts
// over a limit are not kept, so retrying does not extend the waiting time.
export async function registerAttempt(limits: [Limit, ...Limit[]]) {
  const hashed = limits.map(({ name, max }) => ({
    key: createHash('sha256').update(name).digest('hex'),
    max,
  }));
  const keys = hashed.map(({ key }) => key);

  const attempts = await createAttemptsInsecure(keys, rateLimitWindowMinutes);
  const attemptIds = attempts.map(({ id }) => id);
  const counts = await countAttemptsInsecure(keys);

  const allowed = hashed.every(({ key, max }) => {
    const count = counts.find((row) => row.key === key)?.count ?? 0;
    return count <= max;
  });
  if (!allowed) {
    await deleteAttemptsInsecure(attemptIds);
  }

  return {
    allowed,
    // Call this after a success: the attempt does not count, and earlier ones
    // for the first limit are forgotten
    clear: async () => await deleteAttemptsInsecure(attemptIds, keys[0]),
  };
}
