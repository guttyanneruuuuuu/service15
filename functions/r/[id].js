// /r/:id — server-rendered share page with proper OG meta
import { getShare } from '../_lib/store.js';

export async function onRequestGet(context) {
  const { params, env, request } = context;
  const id = params.id;
  const url = new URL(request.url);

  let title = 'もしもの自分 — あの選択を変えていたら？';
  let desc = 'AIが描き出すもう一つの世界線。';
  let ogImage = `${url.origin}/api/og`;

  if (id) {
    const data = await getShare(env, id);
    if (data?.output) {
      const altSrc = data.input?.alternative || '別の選択';
      title = `もし「${String(altSrc).slice(0, 20)}」を選んでいたら…｜もしもの自分`;
      desc = (data.output.if_body || desc).slice(0, 110);
      ogImage = `${url.origin}/api/og?id=${encodeURIComponent(id)}`;
    }
  }

  const html = `<!doctype html>
<html lang="ja"><head>
<meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="theme-color" content="#FFB6D9" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta property="og:type" content="website" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:image" content="${esc(ogImage)}" />
<meta property="og:url" content="${esc(url.href)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<meta name="twitter:image" content="${esc(ogImage)}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@400;500;700;900&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="/styles.css" />
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E🫧%3C/text%3E%3C/svg%3E" />
</head>
<body>
<div class="bg-blobs" aria-hidden="true"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span><span class="blob b4"></span></div>
<header class="topbar"><a href="/" class="logo"><span class="logo-icon">🫧</span><span class="logo-text">もしもの自分</span></a><nav><a href="/" class="nav-link">自分も診断する →</a></nav></header>
<main>
<section id="result" class="result">
  <div class="result-inner">
    <div class="score-wrap"><div class="score-orb puni" id="scoreOrb"><div class="score-num" id="scoreNum">--</div><div class="score-lbl">後悔スコア</div></div></div>
    <div class="cards">
      <article class="rcard now"><header><span class="tag">いまのわたし</span></header><h2 id="nowTitle">読み込み中…</h2><p id="nowBody"></p></article>
      <div class="vs"><span>VS</span></div>
      <article class="rcard ifworld"><header><span class="tag tag-pink">もう一つの世界線</span></header><h2 id="ifTitle"></h2><p id="ifBody"></p>
        <div class="proscons">
          <div class="pros"><h4>💗 手にしたもの</h4><ul id="prosList"></ul></div>
          <div class="cons"><h4>🥀 失ったもの</h4><ul id="consList"></ul></div>
        </div>
      </article>
    </div>
    <article class="twist puni-card"><h3>🌀 でも、こんな真実も</h3><p id="twistBody"></p></article>
    <article class="advice puni-card"><h3>💌 今のあなたへ</h3><p id="adviceBody"></p></article>
    <div class="share">
      <p class="share-lead">あなたも自分の「もしも」を診断してみる？</p>
      <a class="puni-btn cta" href="/" style="display:inline-flex;text-decoration:none;color:#fff;padding:14px 28px;font-size:16px;width:auto;">▶ 自分も診断する</a>
    </div>
    <p id="shareUrl" style="display:none">${esc(url.href)}</p>
  </div>
</section>
</main>
<footer><p>© 2026 もしもの自分 / What-If Me</p><p class="foot-links"><a href="/privacy.html">プライバシー</a> ・ <a href="/terms.html">利用規約</a></p></footer>
<script src="/app.js" defer></script>
</body></html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
