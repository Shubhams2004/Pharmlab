import { RateLimitError } from '../errors/AppError';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetEpochSeconds: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  consume(key: string): RateLimitResult;
}

interface BucketEntry {
  timestamps: number[];
}

/**
 * Isolate-local sliding-window rate limiter.
 * Architecture note: Implements the RateLimiter contract so production deployments
 * can swap in a Cloudflare Rate Limiting binding or Durable Object store without
 * altering route handlers.
 */
export class MemorySlidingWindowRateLimiter implements RateLimiter {
  private readonly buckets = new Map<string, BucketEntry>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private lastPruneAt = 0;

  constructor(maxRequests: number, windowSeconds: number) {
    this.maxRequests = Math.max(1, maxRequests);
    this.windowMs = Math.max(1000, windowSeconds * 1000);
  }

  public consume(key: string): RateLimitResult {
    const now = Date.now();
    const cutoff = now - this.windowMs;

    if (now - this.lastPruneAt > this.windowMs) {
      this.prune(cutoff);
      this.lastPruneAt = now;
    }

    const entry = this.buckets.get(key) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

    if (entry.timestamps.length >= this.maxRequests) {
      const oldest = entry.timestamps[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);
      this.buckets.set(key, entry);
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        resetEpochSeconds: Math.ceil((oldest + this.windowMs) / 1000),
        retryAfterSeconds,
      };
    }

    entry.timestamps.push(now);
    this.buckets.set(key, entry);

    const oldest = entry.timestamps[0] ?? now;
    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - entry.timestamps.length),
      resetEpochSeconds: Math.ceil((oldest + this.windowMs) / 1000),
      retryAfterSeconds: 0,
    };
  }

  private prune(cutoff: number): void {
    for (const [key, entry] of this.buckets.entries()) {
      const active = entry.timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        this.buckets.delete(key);
      } else {
        entry.timestamps = active;
      }
    }
  }
}

export function enforceRateLimit(limiter: RateLimiter, clientKey: string): Record<string, string> {
  const result = limiter.consume(clientKey);
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(result.resetEpochSeconds),
  };

  if (!result.allowed) {
    throw new RateLimitError(result.retryAfterSeconds);
  }

  return headers;
}
