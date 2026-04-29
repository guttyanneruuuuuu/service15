const memBuckets = new Map();

export async function rateLimit(context, { limit = 10, windowSec = 300 }) {
  const { request, env } = context;
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  const key = `rl:${ip}`;
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - windowSec;

  if (env && env.KV) {
    try {
      const raw = await env.KV.get(key);
      let arr = raw ? JSON.parse(raw) : [];
      arr = arr.filter((t) => t > windowStart);
      if (arr.length >= limit) return { allowed: false, remaining: 0, reset: arr[0] + windowSec };
      arr.push(now);
      await env.KV.put(key, JSON.stringify(arr), { expirationTtl: windowSec + 10 });
      return { allowed: true, remaining: limit - arr.length, reset: now + windowSec };
    } catch {}
  }

  let arr = memBuckets.get(key) || [];
  arr = arr.filter((t) => t > windowStart);
  if (arr.length >= limit) return { allowed: false, remaining: 0, reset: arr[0] + windowSec };
  arr.push(now);
  memBuckets.set(key, arr);
  return { allowed: true, remaining: limit - arr.length, reset: now + windowSec };
}
