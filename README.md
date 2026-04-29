# もしもの自分 / What-If Me

> あの時、別の選択をしていたら？AIがあなたの「もう一つの人生」を描き出す、思わずシェアしたくなるWeb診断サービス。

🔗 **Live**: https://what-if-me.pages.dev (deploy後に有効化)
📦 **Repo**: https://github.com/guttyanneruuuuuu/service15

## 🎯 サービスコンセプト

30〜50代の大人をターゲットに、「もしあの時、別の選択をしていたら今のあなたはどうだったか？」をAIが描き出す。
結果は**比較カード**として自動生成され、X / LINE で共有しやすい設計。

### 既存競合との差別化
- 性格診断・AIロースト・Death Clock などは飽和市場
- 「**過去の選択を分岐させて並列の今**を描く」アングルは未開拓ニッチ
- 単発診断で終わらず、後悔スコア＋現在のあなたへの応援メッセージで離脱率を低減

## 💰 マネタイズ

| チャネル | 想定単価 / 月間 |
|---|---|
| ディープ診断（v2予定）｜10年後5パターン | ¥480 / 件 |
| アフィリエイト（転職・婚活・引越） | ¥30,000 / 成約 |
| ディスプレイ広告 | CPM ¥300 |
| API / 法人ライセンス | 個別見積 |

MAU 100万、決済率 0.1% → 月商 ¥4.8M、アフィリ ¥3M → ARR 約 ¥10億規模を想定。

## 🛠 技術スタック

- **Hosting / Functions**: Cloudflare Pages + Pages Functions（無料枠で運用可）
- **AI**: Gemini 1.5 Flash（優先）→ Workers AI（フォールバック）→ ローカル決定的生成（最終フォールバック）
- **Storage**: KV（共有ID・レート制限・解析カウンタ）／ KV未設定時はトークン埋込URLで動作
- **Analytics**: GA4 + 1st-partyイベント収集（`/api/track`）
- **Security**: CSP / HSTS / X-Content-Type-Options / レートリミット / 入力サニタイズ

## 📁 ディレクトリ

```
public/                # 静的アセット (HTML/CSS/JS, OG画像, robots, sitemap)
functions/
  _middleware.js       # 全レスポンスにセキュリティヘッダ付与
  _lib/
    ai.js              # Gemini → Workers AI → ローカル のフォールバック
    rateLimit.js       # KV対応レートリミッタ
    store.js           # 共有ID保存（KVまたはトークン埋込）
    validate.js        # 入力検証 / XSSパターンブロック
  api/
    health.js          # ヘルスチェック
    simulate.js        # POST: 診断生成
    share.js           # GET:  共有データ取得
    track.js           # POST: 1stパーティ解析
    og.js              # GET:  動的SVG OGP画像
  r/[id].js            # SSR共有ページ（OGメタを動的注入）
build.mjs              # public → dist コピー
wrangler.toml          # Cloudflare Pages設定
```

## 🚀 ローカル開発

```bash
npm install
npm run build && npm run dev   # http://localhost:3000
```

## 🌐 デプロイ

```bash
npx wrangler pages deploy dist --project-name=what-if-me
```

### 環境変数 / バインディング（Cloudflare ダッシュボードで設定）

| 名前 | 用途 | 必須 |
|---|---|---|
| `GEMINI_API_KEY` | Gemini API（Vars / Secrets） | 推奨（無くても動作） |
| `KV` | KV namespace バインディング | 任意 |
| `AI` | Workers AI バインディング | 任意 |

## 🔒 セキュリティ
- すべての入力は `validateInput()` でサニタイズ／スクリプトタグ・on*ハンドラを拒否
- グローバル CSP（self / fonts.googleapis / GA4 のみ許可）
- IP単位レートリミット（10req/5min）
- 共有データは30日で自動失効（KV TTL）

## 📈 アナリティクス
GA4 設置（IP匿名化）に加え、`page_view / start_form / submit_simulate / view_result / click_share_x / scroll_50 / time_on_result_30s` 等を `/api/track` で1stパーティ収集。
