export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

declare global {
  var rateLimitStore: Map<string, BucketEntry> | undefined;
}

const store: Map<string, BucketEntry> =
  globalThis.rateLimitStore ?? new Map<string, BucketEntry>();

if (!globalThis.rateLimitStore) {
  globalThis.rateLimitStore = store;
}

/**
 * Basic sliding-window in-memory rate limiter for single-instance/dev use.
 *
 * TODO: Replace with a distributed store (e.g., Upstash Redis via
 * `@upstash/ratelimit` + `@upstash/redis` using `UPSTASH_REDIS_REST_URL` and
 * `UPSTASH_REDIS_REST_TOKEN`) before scaling across multiple serverless instances.
 */
export function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000,
  now = Date.now()
): RateLimitResult {
  const cutoff = now - windowMs;
  const entry = store.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => ts > cutoff);

  if (recent.length >= limit) {
    const oldestInWindow = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + windowMs - now) / 1000)
    );
    store.set(key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });

  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSeconds: 0,
  };
}
