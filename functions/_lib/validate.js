const BLOCK_PATTERNS = [/<script\b/i, /javascript:/i, /on\w+\s*=/i, /data:text\/html/i];

export function sanitize(str, maxLen = 200) {
  if (typeof str !== 'string') return '';
  let s = str.trim().slice(0, maxLen);
  s = s.replace(/<[^>]*>/g, '');
  s = s.replace(/[\u0000-\u001F\u007F]/g, '');
  return s;
}

export function validateInput(body) {
  const errors = [];
  if (!body || typeof body !== 'object') {
    errors.push('入力が無効です。');
    return errors;
  }
  const age = parseInt(body.age, 10);
  if (!Number.isFinite(age) || age < 18 || age > 99) {
    errors.push('年齢は18〜99の範囲で入力してください。');
  }
  if (typeof body.currentLife !== 'string' || body.currentLife.trim().length < 5) {
    errors.push('今のあなたの状況を5文字以上で教えてください。');
  }
  if (typeof body.choice !== 'string' || body.choice.trim().length < 3) {
    errors.push('過去の選択を入力してください。');
  }
  if (typeof body.alternative !== 'string' || body.alternative.trim().length < 3) {
    errors.push('もう一つの選択肢を入力してください。');
  }
  for (const f of ['currentLife', 'choice', 'alternative', 'gender']) {
    const v = body[f];
    if (typeof v === 'string') {
      for (const p of BLOCK_PATTERNS) {
        if (p.test(v)) { errors.push('使用できない文字列が含まれています。'); break; }
      }
    }
  }
  return errors;
}
