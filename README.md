# DTTJP.com ポートフォリオサイト (dtt-top)

高校生 DTT のポートフォリオサイトです。
制作物・デバイス・SNS などの内容を `content/*.yml`（設定ファイル）に書くだけで、公開用の HTML 一式を `dist/` に自動生成します。

- ページ: **About（自己紹介・使える技術・SNS）／ Works（制作物）／ Devices ／ Partners（相互リンク）** + 404 ページ
- デザイン: 白黒ベースのモノクロ。ライト / ダークは OS の設定に従い、右上のボタンで切り替えもできます
- 外部サービスへの依存なし: Font Awesome も Google Fonts も使いません（文字は端末の標準フォント、アイコンは外部リンクの矢印だけ）
- 配信先: Cloudflare Pages（GitHub に push すると、Cloudflare 側でビルドして公開します）

## 1. 今回の変更（v3）

| 以前 | 今回 |
| --- | --- |
| 通常版 `/`・レトロ版 `/s/`・ヴィンテージ版 `/ss/` の 3 モード | **通常版のみ**。古いブラウザ向けのレトロ版・ヴィンテージ版と、モード切り替えを削除（Cloudflare 経由では古いブラウザで開けないため） |
| 生成された HTML がリポジトリ直下に 12 枚以上並ぶ | 生成物は **`dist/`**（Git 管理外）。リポジトリ直下はソースだけ |
| 手元でビルドして、生成物も一緒に push | **ソースだけ push。ビルドは Cloudflare Pages が実行** |
| `works.html` のように `.html` 付きの URL | `/works` のような `.html` 無しの URL |
| Font Awesome・Google Fonts を CDN から読み込み | 読み込まない（表示が速く、外部の障害や廃止の影響を受けない） |
| 旧 URL（`projects.html` など）は HTML の転送ページ | Cloudflare Pages の `_redirects` で転送（正式な 301 リダイレクト） |

> 前のバージョンでは `content/works.yml` の最後（SHIMEE-Bench）の字下げが 2 スペースずれており、ビルドが失敗する状態でした。今回修正しています。

## 2. ファイル構成

```
dtt-top/
├─ content/                ← ★普段編集するのはここだけ
│  ├─ site.yml             サイト名・自己紹介・メニュー・404 の文言・旧 URL の転送
│  ├─ skills.yml           使える技術スタック
│  ├─ works.yml            制作物
│  ├─ devices.yml          デバイス一覧
│  ├─ links.yml            SNS・アカウント一覧
│  └─ partners.yml         相互リンク
├─ public/                 ← そのまま公開されるファイル（dist/ にコピーされる）
│  └─ favicon.png          アイコン兼アバター画像
├─ src/                    ← 見た目や仕組みを変えたいときに編集
│  ├─ build.mjs            ビルド本体（content/ → dist/）
│  ├─ dev.mjs              手元確認用の簡易サーバー
│  ├─ lib.mjs              共通の小さな関数
│  ├─ templates/
│  │  ├─ layout.mjs        全ページ共通の枠（ヘッダー・フッター）
│  │  └─ pages.mjs         各ページの中身（About / Works / Devices / Partners / 404）
│  └─ assets/
│     ├─ style.css         デザイン（色・余白・レイアウト）
│     ├─ main.js           テーマ切り替えと ID のコピー
│     └─ theme.js          初回表示前にテーマを決める（ちらつき防止）
├─ package.json / package-lock.json   依存パッケージ（js-yaml のみ）
├─ .node-version           Cloudflare Pages が使う Node.js のバージョン
└─ dist/                   ★ビルドで自動生成（Git には入れない）
```

`dist/` の中身は次のとおりです。`dist/` は `npm run build` のたびに空にして作り直すので、直接編集しないでください。

```
dist/
├─ index.html  works.html  devices.html  partners.html   各ページ
├─ 404.html                存在しない URL 用（Cloudflare Pages に必須）
├─ _redirects              旧 URL の転送ルール
├─ style.css  main.js  theme.js  favicon.png
```

## 3. 必要な環境とインストール

手元で内容を確認・ビルドするために必要です（公開用のビルドは Cloudflare 側で行われます）。

- Node.js 22 以上を推奨（`package.json` の `engines` は 20 以上。Cloudflare Pages では `.node-version` の 22 を使います）
- Git

```bash
# Node.js のバージョン確認
node -v

# リポジトリを取得（初回のみ）
git clone https://github.com/DTT-JP/DTT-Top.git
cd DTT-Top

# 依存パッケージのインストール
npm install
```

Node.js が入っていない場合は、公式サイト <https://nodejs.org/> から LTS 版をインストールしてください（画面の表示は変わることがあるため、最新の案内に従ってください）。

## 4. 設定ファイルの書き方

このプロジェクトには `.env` や API キーは **ありません**。外部サービスの登録も不要です。
編集するのは `content/` の YAML ファイルだけです。

### YAML の注意点（初めての人向け）

- 字下げは **半角スペース**（タブ不可）。同じ階層は同じ数のスペースに揃えます。
- `項目名: 値` の **コロンの後ろに半角スペース** が必要です。
- 値の中に `: `（コロン+スペース）や ` #`（スペース+シャープ）が入る場合は、全体を `"..."` で囲みます。
  例: `desc: "AQUOS wish 3 (通称: Gomios)"`
- 間違えるとビルドが「何行目付近が悪いか」を表示して止まります。

### 制作物を 1 つ追加する（`content/works.yml`）

`works:` の下に、**行頭を 2 スペースそろえて**追記します。

```yaml
  - title: 新しい作品名
    desc: 一言の説明文
    tech: [HTML, CSS, JavaScript]
    background: 作りや背景の説明（任意）
    links:
      - label: Open
        url: https://example.dttjp.com/
        kind: primary
      - label: GitHub
        url: https://github.com/DTT-JP/example
        kind: secondary
```

- `kind: primary` は黒の塗りつぶしボタン、`secondary` は薄い背景のボタンです。
- `tech` と `background` は省略できます。
- 一覧の最後に出る「More coming soon」カードが不要なら、`coming_soon:` を丸ごと消します。

### 技術を追加する（`content/skills.yml`）

該当カテゴリの `items:` の `[ ]` の中に、`, ` 区切りで追記します。

### デバイスを追加・変更する（`content/devices.yml`）

- `kind: specs` のカテゴリ: 各デバイスに `name` / `role`（一言の用途）/ `desc`（説明）/ `specs`（`項目名: 値`）を書きます。項目は自由に増減できます。
- `kind: simple` のカテゴリ: `name` と `desc` だけの 1 行表示です。

### SNS・アカウントを追加する（`content/links.yml`）

`label` と `handle`（表示する ID）は必須です。`url` を書くと外部リンクに、書かないと「クリックで ID をコピー」になります。

### 相互リンクを 1 つ追加する（`content/partners.yml`）

```yaml
partners:
  - name: 相手のサイト名
    url: https://example.com/
    desc: 一言の説明（省略できます）
```

- `name` と `url` は必須です。`url` は `https://` か `http://` で始めてください（違うとビルドが止まります）。
- 相互リンク先は外部サイトなので、新しいタブで開きます。
- 一覧は書いた順に表示されます。
- `partners_note` に文章を書くと一覧の下に表示されます（空なら非表示）。`partners_empty` は 0 件のときの文章です。

### サイト全体の設定（`content/site.yml`）

| 項目 | 説明 |
| --- | --- |
| `site` | サイト名・ロゴ（`name` + `tld`）・説明文・コピーライトの年・favicon |
| `profile` | 名前・肩書き（`subtitle`）・一言（`intro`）・自己紹介の段落（`about`） |
| `sections` | About ページ内の見出し（About / Tech Stack / Links） |
| `nav` | メニュー（`id` `path` `label` `title` `lead`）。`path` は `/works` のように `.html` を付けない |
| `not_found` | 404 ページの文言 |
| `redirects` | 旧 URL から新しいページへの転送（`_redirects` として出力） |

## 5. ローカルでの使い方

```bash
npm run dev     # 確認用サーバーを起動 → ブラウザで http://localhost:8080 を開く（止めるときは Ctrl + C）
npm run build   # dist/ を作り直す（公開用ファイルの生成）
```

- `npm run dev` は、ページを開くたびに自動で作り直します。`content/` や `src/` を編集したら、ブラウザを再読み込みするだけで反映されます。
- `/works.html` が `/works` に転送されるなど、URL の扱いは Cloudflare Pages と同じにしてあります。存在しない URL では 404 ページが出ます。
- 旧 URL の転送（`_redirects`）は手元では再現されません。公開後に確認してください。
- `dist/` の `.html` を直接ダブルクリックして開くことは **できません**（ページ内のリンクが `/works` のような形式のため）。`npm run dev` を使ってください。

## 6. GitHub へのアップロード

公開用のファイル（`dist/`）は Git に入れません。**ソースだけを push すれば、Cloudflare Pages がビルドして公開します。**

```bash
# 1. content/ や src/ を編集

# 2. 手元で確認（任意だが推奨）
npm run dev       # 見た目の確認
npm run build     # エラーが出ないことの確認

# 3. commit と push
git add -A
git commit -m "サービスを追加"
git push origin main
```

- `git status` に `dist/` が出てこなければ正常です（`.gitignore` で除外済み）。
- push の数分後に Cloudflare Pages のビルドが走り、サイトが更新されます。

## 7. 外部サービス側（Cloudflare Pages）で必要な設定

GitHub のリポジトリを Cloudflare Pages に接続して公開している前提です。画面の表示名は変わることがあるため、迷ったら公式ドキュメント（<https://developers.cloudflare.com/pages/configuration/build-configuration/>）を確認してください。

### 7-1. ビルド設定（今回の変更で必須）

以前は「ビルドコマンドなし／出力ディレクトリ = リポジトリ直下」でしたが、今回から次の値に変更します。

| 項目（画面の表示名は **要確認**） | 値 |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | 変更しない（空のまま） |

設定場所の目安: Cloudflare ダッシュボード → **Workers & Pages** → 対象の Pages プロジェクト → **Settings** → ビルド設定の項目（公式ドキュメントでは、この Settings で build command や build directory を変更できると案内されています。具体的な項目名は **要確認**）。

Node.js のバージョンは、リポジトリ直下の `.node-version`（中身は `22`）で指定しています。Cloudflare Pages は `.node-version` / `.nvmrc` または環境変数 `NODE_VERSION` で指定できます（公式ドキュメントで確認済み）。依存パッケージ（`js-yaml`）は、ビルドの前に Cloudflare 側が `package.json` から自動で入れます。

### 7-2. 404 ページ

`404.html` は **必須** です。Cloudflare Pages は、出力の一番上に `404.html` が無いとシングルページアプリ（SPA）とみなし、存在しない URL にも `index.html` を返してしまいます（公式ドキュメント: <https://developers.cloudflare.com/pages/configuration/serving-pages/>）。`npm run build` が自動で `dist/404.html` を作るので、何もしなくて構いません。文言は `content/site.yml` の `not_found`、見た目は `src/templates/pages.mjs` の `notFound` と `src/assets/style.css` です。

### 7-3. 旧 URL の転送（`_redirects`）

`content/site.yml` の `redirects` から `dist/_redirects` を生成します。現在の内容は次のとおりです。

| 旧 URL | 転送先 |
| --- | --- |
| `/projects.html` `/services.html` | `/works` |
| `/links.html` | `/#links`（About ページの SNS セクション） |
| `/s` `/s/*` `/ss` `/ss/*` | `/`（削除したレトロ版・ヴィンテージ版の URL） |

- 形式は「元の URL 転送先 ステータスコード」を 1 行ずつ（公式ドキュメント: <https://developers.cloudflare.com/pages/configuration/redirects/>）。
- 古いリンクが不要なら、`site.yml` の該当行を消すだけです。
- 公開後に、`/s/`・`/ss/`・`/projects.html` が意図どおり転送されるか、ブラウザで確認してください（**要確認**: 手元では再現できないため）。

### 7-4. 今回の変更を安全に反映する手順（初回のみ）

ビルド設定を変えるだけでは何も起きませんが、`main` に新しい構成を push する瞬間から新しい設定が必要になります。**本番に影響させずに先に動作確認できる**よう、いったん別ブランチで確認する手順を推奨します（Cloudflare Pages は、本番ブランチ以外へ push すると自動でプレビュー用の URL を作ります。公式ドキュメントで確認済み）。

1. **フォルダの中身を入れ替える**
   - `git clone` 済みの `DTT-Top` フォルダを開き、`.git` フォルダ **以外** をすべて削除します（`node_modules` も消して構いません）。
   - 受け取った新しい一式（このファイルを含むフォルダの中身。`.gitignore` と `.node-version` も忘れずに）を、同じフォルダにコピーします。
   - Windows のエクスプローラーでは「隠しファイル」を表示しないと `.git` `.gitignore` `.node-version` が見えません。表示タブの「隠しファイル」にチェックを入れてください。
2. **別ブランチで push する**
   ```bash
   cd DTT-Top
   npm install
   npm run build        # エラーが出ないことを確認
   git switch -c redesign
   git add -A
   git commit -m "デザインを刷新し、レガシー対応と生成物のルート配置を廃止"
   git push -u origin redesign
   ```
3. **Cloudflare 側のビルド設定を 7-1 のとおりに変更する**（まだなら）
4. `redesign` ブランチ用のプレビューがビルドされるのを待つ（**Workers & Pages** → 対象プロジェクト → **Deployments** に Preview が出ます）。プレビュー URL を開き、各ページ・ダーク/ライト・スマホ表示・存在しない URL（404）を確認します。
   - プレビュー URL の形は `redesign.<プロジェクト名>.pages.dev`（ブランチ名のエイリアス）です。
   - 7-1 の設定変更前にプレビューが走って失敗した場合は、設定変更後にもう一度 push（`git commit --allow-empty -m "rebuild"` → `git push`）するか、Deployments から再デプロイしてください。
5. 問題なければ `main` に反映します。
   ```bash
   git switch main
   git merge redesign
   git push origin main
   ```
6. 数分後、本番の URL で確認します。不要になった `redesign` ブランチは削除して構いません。

## 8. トラブルシュート

| 症状 | 原因と対処 |
| --- | --- |
| `[build error] content/xxx.yml を読み込めませんでした` | YAML の字下げやコロンの書き方のミス。表示された行番号付近を確認 |
| 編集したのにサイトが変わらない | push したか確認。Cloudflare の **Deployments** でビルドが成功しているか確認。ブラウザのキャッシュも疑う |
| Cloudflare のビルドが失敗する | Deployments のログを確認。`npm run build` が手元で通るか、ビルド設定（7-1）が合っているか確認 |
| 公開サイトが真っ白、または 404 になる | Build output directory が `dist` になっていない可能性が高い（7-1） |
| 存在しない URL でもトップページが出る | `dist/404.html` が出力されていない。ビルド設定を確認（7-2） |
| `npm: command not found` / `node: command not found` | Node.js が未インストール。3 を参照 |
| `.html` を直接開くとリンクが切れる | 仕様です。`npm run dev` を使ってください（5 を参照） |

## 9. デザインの方針

- 白黒ベース（背景 `#FAFAFA`・文字 `#1A1B1D`。ダークは `#161718` / `#E4E5E6`）。純白・純黒は使いません。
- 領域は色の差で区切り、囲み線は使いません（キーボード操作時のフォーカス表示だけ例外）。
- アクセント色はフォーカス表示だけに使います。
- 角丸は押せるボタンだけ 3px。カードや面は直角です。
- 飾りのアニメーションはありません（待たせる演出・読み込み画面なし）。
- 色は `src/assets/style.css` の先頭の変数（`--bg` `--surface` `--text` など）を変えるだけで調整できます。`theme-color`（スマホのブラウザ上部の色）は `--surface` と同じ値を `src/assets/theme.js` と `main.js` にも書いてあります。
- 動作の前提は新しいブラウザです（CSS 変数・CSS Grid・`dvh` 単位などを使用。古いブラウザ向けの代替表示は用意していません）。

## 10. AI ネイティブ / エージェント対応（自動生成）

`npm run build` を実行すると、`content/*.yml` を元に以下のファイルが `dist/` に自動生成されます（支払い系は「支払いなし・無料公開」の宣言として ACP / AP2 / MPP（`amount: "0"`）/ UCP を出力します。x402 は実際に HTTP 402 を返す有料ルートとウォレットが必要なため含めていません）。

| 出力ファイル | 役割 |
| --- | --- |
| `sitemap.xml` / `robots.txt` | 公開ページ一覧（XML）とクローラー案内 |
| `index.md`, `works.md`, `devices.md`, `partners.md` | 各ページのクリーンな Markdown 版 |
| `llms.txt` | AI エージェント向けサイト概要 |
| `site-data.json` | 構造化ポートフォリオデータ（WebMCP も参照） |
| `openapi.json` | OpenAPI 3.1.0 仕様書（読み取り専用） |
| `.well-known/api-catalog` | RFC 9727 API Catalog（`application/linkset+json`） |
| `auth.md` | 公開・読み取り専用サイト向けの認証案内 |
| `.well-known/oauth-protected-resource` | RFC 9728 OAuth Protected Resource Metadata |
| `.well-known/oauth-authorization-server` / `openid-configuration` | RFC 8414 / OIDC Discovery メタデータ（`agent_auth` 付き） |
| `.well-known/agent-card.json` | A2A Agent Card |
| `.well-known/agent-skills/index.json` + `dttjp-portfolio/SKILL.md` | Agent Skills Discovery v0.2.0（ビルド時に SHA-256 `digest` を自動計算） |
| `.well-known/mcp/server-card.json` | SEP-1649 MCP Server Card |
| `.well-known/http-message-signatures-directory` | Web Bot Auth 用 JWKS（`content/bot-auth-public-jwk.json` の公開鍵を読み込み） |
| `_headers` | Cloudflare Pages 用 `Link` ヘッダーと `Content-Type` 設定 |

- **Markdown コンテンツネゴシエーション**: `functions/_middleware.js` が Cloudflare Pages Functions として動作し、`Accept: text/markdown` のリクエストに `.md` 版を返します。`/` の `Link` ヘッダーも自動で付与します。ローカルの `npm run dev` でも同じ挙動を確認できます。
- **WebMCP**: `src/assets/webmcp.js` が全ページで読み込まれ、対応環境で `navigator.modelContext.registerTool()` に `get_profile` / `list_works` / `list_devices` / `navigate_page` を登録します。
- **Web Bot Auth の鍵差し替え**: 同梱の `content/bot-auth-public-jwk.json` は公開鍵のみのサンプルです。実際に自分の Bot / エージェントから署名付きリクエストを送る場合は、手元で生成した Ed25519 鍵ペアの公開 JWK に置き換えてください（秘密鍵はリポジトリに入れないこと）。
- **DNS-AID（任意・Cloudflare DNS 側で設定）**: 静的ファイルではなく DNS レコードです。有効化する場合は DNSSEC を有効にしたうえで、Cloudflare DNS に以下のような `SVCB` レコードを追加してください。
  ```dns
  _a2a._agents.dttjp.com. 3600 IN SVCB 1 dttjp.com. alpn="a2a" port=443 mandatory=alpn,port
  ```
