/**
 * Simple in-memory rate limiter.
 * For production, use Redis-based solution.
 */
const rateLimitStore = new Map();

const rateLimit = (options = {}) => {
  const {
    windowMs = 60 * 1000, // 1 minute
    max = 60,             // max requests per window
    message = 'Too many requests, please try again later.',
    keyGenerator = (req) => req.ip || req.connection.remoteAddress,
  } = options;

  // Cleanup expired entries periodically
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitStore) {
      if (now - entry.start > windowMs) {
        rateLimitStore.delete(key);
      }
    }
  }, windowMs);
  cleanupInterval.unref();

  return (req, res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();
    let entry = rateLimitStore.get(key);

    if (!entry || now - entry.start > windowMs) {
      entry = { count: 1, start: now };
      rateLimitStore.set(key, entry);
    } else {
      entry.count++;
    }

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - entry.count));

    if (entry.count > max) {
      return res.status(429).json({ message });
    }

    next();
  };
};

// Pre-configured limiters
const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 60 });

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10,
  message: 'Too many login attempts. Try again in 15 minutes.',
});

const tripLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: 'Too many trip generation requests. Please wait.',
  keyGenerator: (req) => `trip:${req.user?.userId || req.ip}`,
});

// A verification email is deliberately limited to one per minute per account.
// This prevents the endpoint being used to spam a user's mailbox.
const verificationEmailLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 1,
  message: 'Please wait before requesting another verification email.',
  keyGenerator: (req) => `verify-email:${req.user?.userId || req.ip}`,
});

const verificationTokenLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many verification attempts. Please request a new email.',
  keyGenerator: (req) => `verify-token:${req.ip || req.connection?.remoteAddress}`,
});

// Webhook endpoints are unauthenticated — tighter IP cap slows signature brute-force.
const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Too many webhook requests.',
  keyGenerator: (req) => `webhook:${req.ip || req.connection?.remoteAddress}`,
});

module.exports = {
  rateLimit, apiLimiter, authLimiter, tripLimiter, webhookLimiter,
  verificationEmailLimiter, verificationTokenLimiter,
};
