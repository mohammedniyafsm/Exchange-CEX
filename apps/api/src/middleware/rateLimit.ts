import type { NextFunction, Request, Response } from "express";

/**
 * Tracks request count and window expiration timestamp for a single client IP.
 */
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * Creates an in-memory fixed-window rate-limiting middleware keyed by client IP.
 *
 * @param options.windowMs Window duration in milliseconds (defaults to 60,000 ms).
 * @param options.maxRequests Maximum allowed requests per window (defaults to 120).
 */
export function createRateLimiter(options: { windowMs?: number; maxRequests?: number } = {}) {
  const windowMs = options.windowMs ?? 60_000;
  const maxRequests = options.maxRequests ?? 120;
  const store = new Map<string, RateLimitEntry>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const existing = store.get(key);

    if (!existing || now >= existing.resetAt) {
      store.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({
        success: false,
        message: "Too many requests, please try again later"
      });
      return;
    }

    existing.count += 1;
    next();
  };
}
