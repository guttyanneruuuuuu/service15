import { rateLimit } from '../_lib/rateLimit.js';
import { sanitize, validateInput } from '../_lib/validate.js';
import { generateScenario } from '../_lib/ai.js';
import { saveShare } from '../_lib/store.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  const rl = await rateLimit(context, { limit: 10, windowSec: 300 });
  if (!rl.allowed) return json({ error: 'リクエストが多すぎます。少し時間を空けて再度お試しください。' }, 429);

  let body;
  try { body = await request.json(); }
  catch { return json({ error: 'リクエスト形式が不正です。' }, 400); }

  const errors = validateInput(body);
  if (errors.length) return json({ error: errors.join(' / ') }, 400);

  const safe = {
    age: parseInt(body.age, 10),
    gender: sanitize(body.gender, 16),
    currentLife: sanitize(body.currentLife, 280),
    choice: sanitize(body.choice, 200),
    alternative: sanitize(body.alternative, 200),
    depth: ['light', 'normal', 'deep'].includes(body.depth) ? body.depth : 'normal',
  };

  let result;
  try { result = await generateScenario(env, safe); }
  catch (e) {
    console.error('AI error', e);
    return json({ error: 'AIの応答取得に失敗しました。少し待ってから再度お試しください。' }, 502);
  }

  const share_id = await saveShare(env, { input: safe, output: result });
  return json({ ok: true, share_id, ...result });
}

function json(d, s = 200) {
  return new Response(JSON.stringify(d), {
    status: s,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
