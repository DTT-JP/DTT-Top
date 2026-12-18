#!/usr/bin/env node
// content/*.yml と src/ から、公開用のファイル一式を dist/ に生成します。
//   npm run build … dist/ を作り直す
// （dist/ は Git に入れません。Cloudflare Pages がデプロイ時にこのコマンドを実行します）

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { layout } from './templates/layout.mjs';
import { pages } from './templates/pages.mjs';
import { buildAgentFiles } from './agent.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = join(ROOT, 'dist');

/** 設定ファイルの書き間違いなど、利用者が直せるエラー */
export class BuildError extends Error {}

const need = (cond, message) => {
  if (!cond) throw new BuildError(message);
};

// ---------- 読み込み ----------
function loadYaml(name) {
  try {
    return yaml.load(readFileSync(join(ROOT, 'content', name), 'utf8')) ?? {};
  } catch (err) {
    const where = err.mark ? `（${err.mark.line + 1} 行目付近）` : '';
    throw new BuildError(
      `content/${name} を読み込めませんでした${where}\n  ${err.reason ?? err.message}\n  → 字下げ（スペース）やコロン「:」の後ろのスペースを確認してください。`,
    );
  }
}

function loadData() {
  const data = {
    ...loadYaml('site.yml'),
    ...loadYaml('works.yml'),
    ...loadYaml('skills.yml'),
    ...loadYaml('devices.yml'),
    ...loadYaml('links.yml'),
    ...loadYaml('partners.yml'),
  };
  data.partners = data.partners ?? []; // 空の一覧（null）でも動くように
  data.redirects = data.redirects ?? [];
  return data;
}

// ---------- 最低限のチェック ----------
function validate(data) {
  for (const key of ['site', 'profile', 'sections', 'nav', 'not_found', 'works', 'skills', 'categories', 'links', 'partners']) {
    need(data[key] !== undefined, `設定ファイルに「${key}:」がありません。`);
  }
  for (const n of data.nav) {
    for (const k of ['id', 'path', 'label', 'title']) need(n[k], `nav「${n.id ?? '?'}」に「${k}」がありません。`);
    need(typeof pages[n.id] === 'function', `nav の id「${n.id}」に対応するページ定義がありません（src/templates/pages.mjs）。`);
    need(n.path.startsWith('/'), `nav「${n.id}」の path は「/」から始めてください（現在: ${n.path}）。`);
  }
  need(Array.isArray(data.partners), 'content/partners.yml の「partners:」は一覧（- name: ...）で書いてください。');
  data.partners.forEach((p, i) => {
    const label = `partners の ${i + 1} 件目${p?.name ? `（${p.name}）` : ''}`;
    need(p && p.name, `${label} に「name」がありません。`);
    need(p.url, `${label} に「url」がありません。`);
    // 外部サイトなので http(s) のみ許可（javascript: などの混入を防ぐ）
    need(/^https?:\/\//i.test(String(p.url)), `${label} の url は https:// か http:// で始めてください（現在: ${p.url}）。`);
  });
  data.redirects.forEach((r, i) => {
    need(r?.from?.startsWith('/') && r?.to, `redirects の ${i + 1} 件目は「from: /…」と「to: …」が必要です。`);
  });
}

// ---------- 生成 ----------
/** URL のパスから出力ファイル名を決める（/ → index.html、/works → works.html） */
const fileOf = (path) => (path === '/' ? 'index.html' : `${path.slice(1)}.html`);

/** Cloudflare Pages の _redirects を作る（書式は「元のURL 転送先 ステータス」を1行ずつ） */
function redirectsFile(redirects) {
  const lines = ['# このファイルは自動生成されています。content/site.yml の redirects を編集してください。'];
  for (const { from, to } of redirects) lines.push(`${from} ${to} 301`);
  return lines.join('\n') + '\n';
}

export function build() {
  const data = loadData();
  validate(data);

  const out = new Map(); // dist 内の相対パス → 文字列
  for (const page of data.nav) {
    const ctx = { ...data, page };
    out.set(fileOf(page.path), layout(ctx, pages[page.id](ctx)));
  }
  // 404 ページ。トップ階層に 404.html が無いと、Cloudflare Pages は
  // 存在しない URL にも index.html を返してしまう（SPA 扱い）ため、必ず生成する。
  const nf = { id: '404', title: '404 Not Found', noindex: true };
  out.set('404.html', layout({ ...data, page: nf }, pages.notFound(data)));
  if (data.redirects.length) out.set('_redirects', redirectsFile(data.redirects));

  // AI ネイティブ / エージェントディスカバリ用ファイル一式
  for (const [rel, content] of buildAgentFiles(data, ROOT)) {
    out.set(rel, content);
  }

  // 作り直し: dist を空にしてから、public/（そのまま公開するもの）と assets を入れる
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  if (existsSync(join(ROOT, 'public'))) cpSync(join(ROOT, 'public'), DIST, { recursive: true });
  for (const f of ['style.css', 'main.js', 'theme.js', 'webmcp.js']) {
    cpSync(join(ROOT, 'src/assets', f), join(DIST, f));
  }
  for (const [rel, content] of out) {
    const dest = join(DIST, rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, content);
  }

  return [...out.keys()];
}

// コマンドとして直接実行されたときだけ動く（dev.mjs からは import して使う）
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const files = build();
    console.log(`Done. dist/ に ${files.length} 個のファイルを生成しました:`);
    files.forEach((f) => console.log(`  ${f}`));
  } catch (err) {
    if (!(err instanceof BuildError)) throw err;
    console.error(`\n[build error] ${err.message}\n`);
    process.exit(1);
  }
}
