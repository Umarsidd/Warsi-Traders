/**
 * Server-side sliding-window rate limiter for authentication attempts.
 * Protects against brute-force login & password-reset abuse.
 */

interface AttemptEntry {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number | null;
}

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

const globalForRateLimit = globalThis as unknown as {
  __warsiLoginAttempts?: Map<string, AttemptEntry>;
};

const attemptsStore =
  globalForRateLimit.__warsiLoginAttempts ?? new Map<string, AttemptEntry>();
globalForRateLimit.__warsiLoginAttempts = attemptsStore;

export function checkRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const entry = attemptsStore.get(key);
  if (!entry) return { allowed: true };

  if (entry.lockedUntil && now < entry.lockedUntil) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
    };
  }

  if (now - entry.firstAttemptAt > WINDOW_MS) {
    attemptsStore.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = attemptsStore.get(key);

  if (!entry || now - entry.firstAttemptAt > WINDOW_MS) {
    attemptsStore.set(key, {
      count: 1,
      firstAttemptAt: now,
      lockedUntil: null,
    });
    return;
  }

  const nextCount = entry.count + 1;
  attemptsStore.set(key, {
    count: nextCount,
    firstAttemptAt: entry.firstAttemptAt,
    lockedUntil: nextCount >= MAX_ATTEMPTS ? now + LOCKOUT_MS : null,
  });
}

export function clearRateLimit(key: string): void {
  attemptsStore.delete(key);
}
