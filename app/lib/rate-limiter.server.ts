/**
 * In-memory sliding window rate limiter.
 * Tracks request timestamps per key and enforces a max-requests-per-window limit.
 */

const DEFAULT_MAX_REQUESTS = 100;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const requestLog = new Map<string, number[]>();

/**
 * Check whether a request identified by `key` is within rate limits.
 *
 * @param key - Unique identifier for the rate limit bucket (e.g. shop domain).
 * @param maxRequests - Maximum allowed requests in the window (default 10).
 * @param windowMs - Window duration in milliseconds (default 15 minutes).
 * @returns An object with `allowed` (boolean) and `retryAfterSeconds` (seconds until the oldest entry expires, 0 if allowed).
 */
export function checkRateLimit(
  key: string,
  maxRequests: number = DEFAULT_MAX_REQUESTS,
  windowMs: number = DEFAULT_WINDOW_MS,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;

  // Get existing timestamps and prune expired ones
  const timestamps = (requestLog.get(key) ?? []).filter(
    (ts) => ts > windowStart,
  );

  if (timestamps.length >= maxRequests) {
    // Calculate when the oldest entry in the current window will expire
    const oldestInWindow = timestamps[0];
    const retryAfterMs = oldestInWindow + windowMs - now;
    const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);

    requestLog.set(key, timestamps);
    return { allowed: false, retryAfterSeconds: Math.max(1, retryAfterSeconds) };
  }

  // Record this request
  timestamps.push(now);
  requestLog.set(key, timestamps);

  return { allowed: true, retryAfterSeconds: 0 };
}
