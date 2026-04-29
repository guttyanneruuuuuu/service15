// もしもの自分 / What-If Me — frontend logic
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // analytics helper
  function track(event, props) {
    try { if (window.gtag) window.gtag('event', event, props || {}); } catch (e) {}
    try {
      const data = JSON.stringify({ event, props: props || {} });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/track', new Blob([data], { type: 'application/json' }));
      } else {
        fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data, keepalive: true }).catch(() => {});
      }
    } catch (e) {}
  }

  // page_view
  track('page_view', { path: location.pathname });

  // scroll depth
  let s50 = false, s90 = false;
  window.addEventListener('scroll', () => {
    const h = document.documentElement;
    const p = (h.scrollTop + window.innerHeight) / h.scrollHeight;
    if (!s50 && p >= 0.5) { s50 = true; track('scroll_50'); }
    if (!s90 && p >= 0.9) { s90 = true; track('scroll_90'); }
  }, { passive: true });

  // character counter
  $$('textarea[maxlength]').forEach((ta) => {
    const wrap = ta.closest('.field');
    const cnt = wrap && wrap.querySelector('.cnt-now');
    if (!cnt) return;
    const update = () => { cnt.textContent = String(ta.value.length); };
    ta.addEventListener('input', update); update();
  });

  // chips select → set hidden input value
  $$('.chips').forEach((group) => {
    const target = group.dataset.target;
    if (!target) return;
    const input = group.parentElement.querySelector(`input[name="${target}"]`);
    group.querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        group.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        if (input) { input.value = chip.dataset.v || chip.textContent.trim(); input.dispatchEvent(new Event('input')); }
      });
    });
  });

  // first-interaction tracking
  const form = $('#formA');
  let started = false;
  if (form) {
    form.addEventListener('input', () => {
      if (!started) { started = true; track('start_form'); }
    });
  }

  // submit
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const body = {
        age: fd.get('age'),
        gender: fd.get('gender') || '',
        currentLife: (fd.get('currentLife') || '').toString().trim(),
        choice: (fd.get('choice') || '').toString().trim(),
        alternative: (fd.get('alternative') || '').toString().trim(),
        depth: fd.get('depth') || 'normal',
      };

      if (!body.age || !body.currentLife || body.currentLife.length < 5 || !body.choice || body.choice.length < 3 || !body.alternative || body.alternative.length < 3) {
        alert('未入力の項目があります。年齢・今の状況（5文字以上）・あの時の選択・もう一つの選択を入力してください。');
        return;
      }

      track('submit_simulate', { depth: body.depth });
      const submitBtn = $('#submitBtn');
      const loading = $('#loading');
      const loaderText = $('#loaderText');
      const result = $('#result');

      if (submitBtn) submitBtn.disabled = true;
      if (loading) loading.hidden = false;
      const phrases = [
        'もう一つの世界線を描いています…',
        '選ばなかった道を辿っています…',
        'あの時のあなたを探しています…',
        'もうすぐ、見えてきます…',
      ];
      let pi = 0;
      const ti = setInterval(() => {
        pi = (pi + 1) % phrases.length;
        if (loaderText) loaderText.textContent = phrases[pi];
      }, 2200);

      try {
        const resp = await fetch('/api/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await resp.json();
        clearInterval(ti);
        if (loading) loading.hidden = true;
        if (submitBtn) submitBtn.disabled = false;

        if (!resp.ok || !data.ok) {
          alert(data.error || '処理に失敗しました。少し時間をおいて再度お試しください。');
          return;
        }

        renderResult(data);
        track('view_result', { regret: data.regret_score });

        // time on result 30s
        setTimeout(() => track('time_on_result_30s'), 30000);
      } catch (err) {
        clearInterval(ti);
        if (loading) loading.hidden = true;
        if (submitBtn) submitBtn.disabled = false;
        alert('通信エラーが発生しました。電波状況をご確認の上、再度お試しください。');
      }
    });
  }

  function setText(id, v) { const el = document.getElementById(id); if (el) el.textContent = v == null ? '' : String(v); }

  function renderResult(data) {
    const result = $('#result');
    if (!result) return;

    setText('scoreNum', data.regret_score ?? '--');
    setText('nowTitle', data.now_title);
    setText('nowBody', data.now_body);
    setText('ifTitle', data.if_title);
    setText('ifBody', data.if_body);
    setText('twistBody', data.twist);
    setText('adviceBody', data.advice);

    const pros = $('#prosList');
    if (pros) {
      pros.innerHTML = '';
      (data.if_pros || []).forEach((p) => {
        const li = document.createElement('li'); li.textContent = p; pros.appendChild(li);
      });
    }
    const cons = $('#consList');
    if (cons) {
      cons.innerHTML = '';
      (data.if_cons || []).forEach((p) => {
        const li = document.createElement('li'); li.textContent = p; cons.appendChild(li);
      });
    }

    const url = data.share_id ? `${location.origin}/r/${encodeURIComponent(data.share_id)}` : location.origin;
    setText('shareUrl', url);
    bindShare(url, data);

    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function bindShare(url, data) {
    const x = $('#shareX'), line = $('#shareLine'), copy = $('#shareCopy');
    const text = `あの時、別の選択をしていたら…\n後悔スコア:${data.regret_score} / 100\n「${(data.if_title || '').slice(0, 40)}」\n#もしもの自分`;
    if (x) x.onclick = () => {
      track('click_share_x');
      const u = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
      window.open(u, '_blank', 'noopener');
    };
    if (line) line.onclick = () => {
      track('click_share_line');
      const u = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
      window.open(u, '_blank', 'noopener');
    };
    if (copy) copy.onclick = async () => {
      track('click_share_copy');
      try {
        await navigator.clipboard.writeText(url);
        copy.textContent = '✓ コピーしました';
        setTimeout(() => { copy.textContent = 'URLをコピー'; }, 2200);
      } catch {
        prompt('コピーしてください:', url);
      }
    };

    const retry = $('#retryBtn');
    if (retry) retry.onclick = () => {
      track('click_retry');
      const result = $('#result'); if (result) result.hidden = true;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const deep = $('#deepBtn');
    if (deep) deep.onclick = () => {
      track('click_deep_unlock');
      alert('近日公開予定です！リリース時にお知らせします（メール登録機能はv2で実装予定）');
    };
  }

  // shared page (/r/:id) → fetch & render
  const m = location.pathname.match(/^\/r\/([A-Za-z0-9_\-]+)/);
  if (m) {
    fetch(`/api/share?id=${encodeURIComponent(m[1])}`)
      .then((r) => r.json())
      .then((d) => {
        if (d && d.ok && d.output) {
          renderResult({ ...d.output, share_id: m[1] });
        }
      })
      .catch(() => {});
  }
})();
