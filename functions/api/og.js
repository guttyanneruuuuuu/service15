// GET /api/og?id=xxx — SVG OGP image
import { getShare } from '../_lib/store.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const id = url.searchParams.get('id');

  let now_title = 'もしもの自分';
  let if_title = 'あの時、別の選択をしていたら…';
  let regret = 50;

  if (id) {
    const d = await getShare(env, id);
    if (d?.output) {
      now_title = d.output.now_title || now_title;
      if_title = d.output.if_title || if_title;
      regret = d.output.regret_score ?? 50;
    }
  }

  const svg = renderSVG({ now_title, if_title, regret });
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

function renderSVG({ now_title, if_title, regret }) {
  const W = 1200, H = 630;
  const t1 = esc(clip(now_title, 22));
  const t2 = esc(clip(if_title, 22));
  const r = Math.max(0, Math.min(100, regret | 0));
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFB6D9"/>
      <stop offset="50%" stop-color="#C5B6FF"/>
      <stop offset="100%" stop-color="#A6DCFF"/>
    </linearGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="20"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <circle cx="160" cy="120" r="120" fill="#fff" opacity="0.35" filter="url(#soft)"/>
  <circle cx="1050" cy="520" r="160" fill="#fff" opacity="0.25" filter="url(#soft)"/>
  <g font-family="-apple-system, 'Hiragino Sans', 'Yu Gothic', sans-serif" fill="#3a2a55">
    <text x="60" y="110" font-size="34" font-weight="700" opacity="0.85">もしもの自分 / What-If Me</text>
    <text x="60" y="240" font-size="44" font-weight="700">いまのわたし</text>
    <text x="60" y="300" font-size="34" font-weight="500" fill="#5a4a85">${t1}</text>
    <text x="60" y="400" font-size="44" font-weight="700">もう一つの世界線</text>
    <text x="60" y="460" font-size="34" font-weight="500" fill="#5a4a85">${t2}</text>
    <text x="60" y="560" font-size="26" opacity="0.7">あなたの「もしも」を診断する → what-if-me.pages.dev</text>
    <g transform="translate(900, 230)">
      <circle cx="0" cy="0" r="120" fill="#fff" opacity="0.55"/>
      <text x="0" y="-10" text-anchor="middle" font-size="28" font-weight="600" fill="#5a4a85">後悔スコア</text>
      <text x="0" y="50" text-anchor="middle" font-size="78" font-weight="800" fill="#d44a8b">${r}</text>
    </g>
  </g>
</svg>`;
}
