// lib/rateLimit.js
// SERVER ONLY. Simple in-memory fixed-window rate limiter.
// Per server instance; resets when the server restarts. Good enough for a demo.
// Keys are client IPs; they are kept in memory only and never logged or stored.

export function createRateLimiter({ limit, windowMs }) {
  const hits = new Map(); // key -> { start, count }

  return function allow(key, now = Date.now()) {
    // Drop expired windows so the map does not grow without bound.
    if (hits.size > 1000) {
      for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k);
    }
    const entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  };
}

/** Best-effort client IP from proxy headers. */
export function clientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}
