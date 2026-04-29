// GET /api/share?id=xxx
import { getShare } from '../_lib/store.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id || !/^[A-Za-z0-9_\-]+$/.test(id) || id.length > 4000) {
    return json({ error: 'invalid id' }, 400);
  }
  const data = await getShare(env, id);
  if (!data) return json({ error: 'not found' }, 404);
  return json({ ok: true, ...data });
}

function json(d, s = 200) {
  return new Response(JSON.stringify(d), {
    status: s,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' },
  });
}
