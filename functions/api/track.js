// POST /api/track — first-party analytics
import { rateLimit } from '../_lib/rateLimit.js';
import { sanitize } from '../_lib/validate.js';

const ALLOWED = new Set([
  'page_view', 'start_form', 'submit_simulate', 'view_result',
  'click_share_x', 'click_share_copy', 'click_share_line',
  'click_retry', 'click_deep_unlock', 'click_affiliate',
  'scroll_50', 'scroll_90', 'time_on_result_30s',
]);

export async function onRequestPost(context) {
  const { request, env } = context;
  const rl = await rateLimit(context, { limit: 60, windowSec: 60 });
  if (!rl.allowed) return new Response('', { status: 204 });

  let body;
  try { body = await request.json(); } catch { return new Response('', { status: 204 }); }
  const event = sanitize(body?.event, 40);
  if (!ALLOWED.has(event)) return new Response('', { status: 204 });

  const country = request.cf?.country || request.headers.get('CF-IPCountry') || 'XX';
  const ts = Date.now();
  const record = {
    e: event,
    p: body.props && typeof body.props === 'object' ? truncProps(body.props) : {},
    c: country,
    ts,
  };

  if (env && env.KV) {
    try {
      const day = new Date().toISOString().slice(0, 10);
      const cnt = parseInt((await env.KV.get(`evt:${day}:${event}`)) || '0', 10);
      await env.KV.put(`evt:${day}:${event}`, String(cnt + 1), { expirationTtl: 60 * 60 * 24 * 90 });
    } catch (e) {}
  } else {
    // Fallback log
    try { console.log('TRACK', JSON.stringify(record)); } catch {}
  }
  return new Response('', { status: 204 });
}

// Some browsers may send beacon as text/plain; accept any method that sends body
export const onRequest = async (context) => {
  if (context.request.method === 'POST') return onRequestPost(context);
  return new Response('', { status: 204 });
};

function truncProps(p) {
  const out = {};
  let i = 0;
  for (const k of Object.keys(p)) {
    if (i++ >= 8) break;
    const v = p[k];
    if (typeof v === 'string') out[k.slice(0, 24)] = v.slice(0, 80);
    else if (typeof v === 'number' || typeof v === 'boolean') out[k.slice(0, 24)] = v;
  }
  return out;
}
