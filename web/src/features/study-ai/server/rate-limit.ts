import "server-only";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;

const buckets = new Map<string, { count: number; resetAtMs: number }>();

export function checkStudyAiRateLimit(
  userId: string,
  nowMs = Date.now(),
): { allowed: boolean; retryAfterSeconds: number; remaining: number } {
  const existing = buckets.get(userId);
  if (!existing || nowMs >= existing.resetAtMs) {
    buckets.set(userId, { count: 1, resetAtMs: nowMs + WINDOW_MS });
    return {
      allowed: true,
      retryAfterSeconds: Math.ceil(WINDOW_MS / 1000),
      remaining: MAX_REQUESTS_PER_WINDOW - 1,
    };
  }

  if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000)),
      remaining: 0,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000)),
    remaining: MAX_REQUESTS_PER_WINDOW - existing.count,
  };
}
