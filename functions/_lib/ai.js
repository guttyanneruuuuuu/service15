// AI: Gemini > Workers AI > deterministic fallback
export async function generateScenario(env, input) {
  const sys = buildSystemPrompt();
  const user = buildUserPrompt(input);

  if (env && env.GEMINI_API_KEY) {
    try {
      const out = await callGemini(env.GEMINI_API_KEY, sys, user);
      const parsed = safeParseJSON(out);
      if (parsed) return finalize(parsed, input);
    } catch (e) { console.warn('Gemini failed', e?.message); }
  }

  if (env && env.AI) {
    try {
      const resp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: sys },
          { role: 'user', content: user },
        ],
        max_tokens: 1024,
      });
      const text = resp?.response || '';
      const parsed = safeParseJSON(text);
      if (parsed) return finalize(parsed, input);
    } catch (e) { console.warn('Workers AI failed', e?.message); }
  }

  return finalize(localGenerate(input), input);
}

function buildSystemPrompt() {
  return `あなたは「もしもの自分」を描き出す共感的な人生シミュレーターです。
ユーザーが過去にした選択と、もう一つの選択肢を入力します。
その別の選択をしていた場合の「今のユーザー」を、現実的かつ感情豊かに描写してください。

必ず日本語で、以下のJSON形式のみで返答（前後の説明文は禁止）:
{
  "now_title": "今のあなたのキャッチコピー（30文字以内）",
  "now_body": "今のあなたへの共感的な要約（150〜200文字）",
  "if_title": "もしもの世界線のキャッチコピー（30文字以内）",
  "if_body": "もう一つの選択をしていたあなたの今の人生（200〜260文字、職業・人間関係・住む場所・心境を具体的に）",
  "if_pros": ["メリット1", "メリット2", "メリット3"],
  "if_cons": ["代償1", "代償2", "代償3"],
  "regret_score": 0から100の整数,
  "twist": "予想外の真実や逆説的な気づき（80〜120文字）",
  "advice": "現実の今のあなたへの一言（60〜100文字、押し付けない）"
}

ルール:
- 説教臭くしない、上から目線にしない
- 具体（職種名、地名、家族構成など）を入れる
- if_bodyは映画のワンシーンのように描写
- twistは「もう一つの世界線にも痛みがある」ことを示す
- 不適切な内容（差別・違法・性的）は避ける`;
}

function buildUserPrompt({ age, gender, currentLife, choice, alternative, depth }) {
  const depthHint = depth === 'deep' ? '深く具体的に。'
    : depth === 'light' ? '軽やかに、希望の余韻を残して。'
    : 'バランス良く現実的に。';
  return `# プロフィール
- 年齢: ${age}
- 性別: ${gender || '回答なし'}
- 今の状況: ${currentLife}

# 過去にした選択
${choice}

# もし別の選択をしていたら
${alternative}

# 描き方
${depthHint}

JSONのみで返答してください。`;
}

async function callGemini(apiKey, sys, user) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sys }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 1024,
        responseMimeType: 'application/json',
      },
    }),
  });
  if (!resp.ok) throw new Error('gemini http ' + resp.status);
  const data = await resp.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

function safeParseJSON(text) {
  if (!text) return null;
  try {
    const cleaned = text.replace(/^```json\s*|^```\s*|```$/gm, '').trim();
    const obj = JSON.parse(cleaned);
    if (obj && typeof obj === 'object') return obj;
  } catch {}
  const m = text.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

function finalize(obj, input) {
  return {
    now_title: clip(obj.now_title || '今のあなた', 40),
    now_body: clip(obj.now_body || input.currentLife, 280),
    if_title: clip(obj.if_title || 'もう一つの世界線', 40),
    if_body: clip(obj.if_body || '別の選択をしていたあなたの人生がここに描かれます。', 340),
    if_pros: arr(obj.if_pros, 4).map((s) => clip(s, 50)),
    if_cons: arr(obj.if_cons, 4).map((s) => clip(s, 50)),
    regret_score: clamp(parseInt(obj.regret_score, 10) || 50, 0, 100),
    twist: clip(obj.twist || '', 200),
    advice: clip(obj.advice || '', 160),
  };
}
function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
function arr(v, n) { if (!Array.isArray(v)) return []; return v.slice(0, n); }
function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }

function localGenerate({ age, currentLife, choice, alternative }) {
  const seed = hash(currentLife + choice + alternative + age);
  const rng = mulberry32(seed);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];

  const cities = [
    '東京・恵比寿の小さなマンション', '京都・烏丸の町家', '福岡・大濠公園のそば',
    '札幌・円山', 'シンガポールのリバーサイド', 'ベルリン・ミッテ',
    'ニューヨーク・ブルックリン', '沖縄・那覇国際通りの近く', '大阪・北浜のレトロビル',
    '神奈川・葉山の海辺', 'バンコクの高層階', 'パリ・マレ地区'
  ];
  const jobs = [
    '広告代理店のクリエイティブディレクター', 'スタートアップのプロダクトマネージャー',
    '小さなカフェのオーナー', 'フリーランスのデザイナー', '中学校の国語教師',
    '医療ソーシャルワーカー', '商社の海外駐在員', '兼業作家', 'NPOの代表',
    '料理研究家', '映像ディレクター', '不動産ベンチャーの共同創業者'
  ];
  const moods = [
    '静かに満たされている', '時々眠れない夜があるけれど前を向いている',
    '毎日を全力で走り抜けている', '少し疲れているけれど後悔はない',
    '新しい挑戦の途中で胸が高鳴っている', '愛する人と穏やかに歩いている'
  ];
  const families = [
    '独身でパートナーと同棲', '結婚して子どもが2人',
    'バツイチで子どもと月一会う', 'ずっと独り、でも友人が多い',
    '再婚したばかりで新しい家族', 'パートナーと二人暮らし、犬一匹'
  ];

  const ifJob = pick(jobs);
  const ifCity = pick(cities);
  const ifMood = pick(moods);
  const ifFam = pick(families);
  const score = 30 + Math.floor(rng() * 50);

  return {
    now_title: `${age}歳、地に足のついたあなた`,
    now_body: `あなたは今「${truncate(currentLife, 60)}」という日々を送っています。完璧ではないけれど、ここまで歩いてきた足跡が、たしかに今のあなたを形作っています。少しの迷いと、確かな自分軸とが、共存している。`,
    if_title: `もし「${truncate(alternative, 18)}」を選んでいたら`,
    if_body: `${ifCity}に住むあなたは、${ifJob}として働き、${ifFam}という生活を送っている。仕事帰りの夜、ふと「あの時もう一つの道を選んでいたら、自分はどうなっていただろう」と考える瞬間がある。${ifMood}毎日。鏡に映る顔は、今のあなたとは少し違う表情をしている。`,
    if_pros: [
      pick(['年収は今より上がっている', '都会的な刺激に満ちている', '海外を飛び回る生活', '時間の自由が手に入っている']),
      pick(['新しいスキルが武器になっている', '人脈の幅が広い', '健康管理が習慣化している', '副業からの収入も安定']),
      pick(['尊敬できる仲間に恵まれた', '誰かの人生に貢献している実感がある', '夢中になれる趣味がある', '自分のペースで働けている']),
    ],
    if_cons: [
      pick(['今の大切な人とは出会えていない', '失った友人がいる', '心の奥に小さな空虚感', '故郷の家族と疎遠になった']),
      pick(['プレッシャーで眠れない夜がある', '休日が消えた時期があった', '健康を損ねたことがある']),
      pick(['「自分らしさ」が分からなくなる時期があった', '安定への憧れが消えない', 'ふとした孤独を感じる']),
    ],
    regret_score: score,
    twist: `もう一つの世界線のあなたも、ふとした夜に「もし違う選択をしていたら…」と、いまのあなたの人生を夢想している。たぶん、人は誰でも、選ばなかった道を美しく見てしまう生き物。`,
    advice: `選ばなかった道は、選ばなかったから美しく見える。今のあなたが歩いてきた道にも、誰かが羨む瞬間が必ずある。`,
  };
}
function truncate(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h; }
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
