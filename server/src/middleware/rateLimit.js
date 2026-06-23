const buckets = new Map();

function keyFor(req, keyPrefix = 'global') {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return `${keyPrefix}:${ip}`;
}

export function rateLimit({ windowMs = 60_000, max = 60, keyPrefix = 'global', message = 'Too many requests. Please try again later.' } = {}) {
  return (req, res, next) => {
    const now = Date.now();
    const key = keyFor(req, keyPrefix);
    const current = buckets.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > current.resetAt) {
      current.count = 0;
      current.resetAt = now + windowMs;
    }
    current.count += 1;
    buckets.set(key, current);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - current.count)));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(current.resetAt / 1000)));
    if (current.count > max) {
      return res.status(429).json({ error: message });
    }
    next();
  };
}
