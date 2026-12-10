// Fixed-window rate limiter kept in memory.
// Stops one IP from flooding the server (brute-force, scraping, basic DoS).
// NOTE: in-memory counters reset on restart and are per server instance. For
// real traffic, put Cloudflare/Vercel firewall in front AND use a shared store
// such as Upstash Redis. This shows the pattern; the production edge does the heavy lifting.
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export type LimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

export function rateLimit(key: string, limit: number, windowMs: number): LimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    cleanup(now);
    return { ok: true };
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { ok: true };
}

// Remove expired buckets so memory does not grow forever.
let lastCleanup = 0;
function cleanup(now: number) {
  if (now - lastCleanup < 60_000) return;
  lastCleanup = now;
  for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);
}
