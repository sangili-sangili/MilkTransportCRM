const ApiError = require('../utils/ApiError');

/**
 * Lightweight in-memory sliding-window rate limiter per client IP + route group.
 */
function createRateLimiter({ windowMs = 60 * 1000, max = 300, message = 'Too many requests, please try again later.' } = {}) {
  const hits = new Map();

  // Periodic cleanup of expired IP buckets
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, Math.max(windowMs, 60000));
  if (typeof timer.unref === 'function') timer.unref();

  return function rateLimitMiddleware(req, res, next) {
    if (process.env.NODE_ENV === 'test') return next();

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let bucket = hits.get(ip);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      hits.set(ip, bucket);
    }

    bucket.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - bucket.count)));

    if (bucket.count > max) {
      return next(new ApiError(429, message));
    }
    return next();
  };
}

const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 300,
  message: 'Too many API requests from this IP. Please slow down.',
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

module.exports = { createRateLimiter, apiLimiter, authLimiter };
