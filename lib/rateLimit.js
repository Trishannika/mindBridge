// lib/rateLimit.js
// SERVER ONLY. Simple in-memory fixed-window rate limiter.
// Per server instance; resets when the server restarts. Good enough for a demo.
// Keys are client IPs; they are kept in memory only and never logged or stored.

// `limit` is a number or a function returning one (read per call, so the
// value from lib/geminiConfig.js follows env changes). allow.refund(key) gives
// back one count: failed requests do not use up the limit.
export function createRateLimiter({ limit, windowMs }) {
  const hits = new Map(); // key -> { start, count }
  const currentLimit = () => {
    const n = typeof limit === "function" ? limit() : limit;
    return Number.isFinite(n) && n > 0 ? n : Infinity; // unknown limit: allow
  };

  // Best effort. Serverless instances do not share memory, so a counter may be
  // missing or reset: a missing counter is a fresh window (allowed), and any
  // unexpected problem ALLOWS the request instead of blocking it.
  function allow(key, now = Date.now()) {
    try {
      // Drop expired windows so the map does not grow without bound.
      if (hits.size > 1000) {
        for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k);
      }
      const entry = hits.get(key);
      if (!entry || !Number.isFinite(entry.start) || now - entry.start >= windowMs || now < entry.start) {
        hits.set(key, { start: now, count: 1 });
        return true;
      }
      if (entry.count >= currentLimit()) return false; // a refused call is not counted
      entry.count += 1;
      return true;
    } catch {
      return true;
    }
  }

  allow.refund = function refund(key) {
    try {
      const entry = hits.get(key);
      if (entry && entry.count > 0) entry.count -= 1;
    } catch {
      // best effort
    }
  };
  return allow;
}

/** Best-effort client IP from proxy headers. */
export function clientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}
