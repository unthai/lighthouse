/**
 * Tracks daily Gemini API usage to stay within free tier limits.
 * In-memory for now — resets on server restart.
 * For production, persist to database.
 */

const DAILY_LIMIT = 1500; // Gemini Flash free tier: 1,500 requests/day
const CALLS_PER_PRODUCT = 2; // 1 analysis + 1 SimGym

interface DailyUsage {
  date: string; // YYYY-MM-DD
  calls: number;
}

let usage: DailyUsage = {
  date: new Date().toISOString().split("T")[0],
  calls: 0,
};

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function ensureCurrentDay(): void {
  const today = getToday();
  if (usage.date !== today) {
    usage = { date: today, calls: 0 };
  }
}

export function getUsageStats(): {
  used: number;
  limit: number;
  remaining: number;
  productsRemaining: number;
  percentUsed: number;
  resetsAt: string;
} {
  ensureCurrentDay();
  const remaining = Math.max(0, DAILY_LIMIT - usage.calls);
  return {
    used: usage.calls,
    limit: DAILY_LIMIT,
    remaining,
    productsRemaining: Math.floor(remaining / CALLS_PER_PRODUCT),
    percentUsed: Math.round((usage.calls / DAILY_LIMIT) * 100),
    resetsAt: `${getToday()}T00:00:00Z (midnight UTC)`,
  };
}

export function recordUsage(calls: number = 1): void {
  ensureCurrentDay();
  usage.calls += calls;
}

export function canAuditProducts(count: number): {
  allowed: boolean;
  maxProducts: number;
  reason?: string;
} {
  ensureCurrentDay();
  const remaining = Math.max(0, DAILY_LIMIT - usage.calls);
  const maxProducts = Math.floor(remaining / CALLS_PER_PRODUCT);

  if (maxProducts >= count) {
    return { allowed: true, maxProducts };
  }

  return {
    allowed: false,
    maxProducts,
    reason: `Daily API limit allows ${maxProducts} more products today (${remaining} of ${DAILY_LIMIT} calls remaining). Resets at midnight UTC.`,
  };
}
