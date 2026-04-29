export async function saveShare(env, payload) {
  if (env && env.KV) {
    const id = randomId(10);
    try {
      await env.KV.put(`share:${id}`, JSON.stringify(payload), { expirationTtl: 60 * 60 * 24 * 30 });
      return id;
    } catch {}
  }
  const minimal = {
    o: payload.output,
    i: { a: payload.input.age, c: payload.input.choice, alt: payload.input.alternative },
  };
  return 't_' + b64url(JSON.stringify(minimal));
}

export async function getShare(env, id) {
  if (id?.startsWith('t_')) {
    try {
      const json = JSON.parse(b64urlDecode(id.slice(2)));
      return {
        input: { age: json.i?.a, choice: json.i?.c, alternative: json.i?.alt },
        output: json.o,
      };
    } catch { return null; }
  }
  if (env && env.KV) {
    const raw = await env.KV.get(`share:${id}`);
    if (raw) return JSON.parse(raw);
  }
  return null;
}

function randomId(len) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
function b64url(str) {
  const b = btoa(unescape(encodeURIComponent(str)));
  return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return decodeURIComponent(escape(atob(str)));
}
