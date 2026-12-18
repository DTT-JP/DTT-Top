#!/usr/bin/env node
// 手元で確認するための簡易サーバー（Cloudflare Pages と同じ URL の解決のしかたを真似ます）。
//   npm run dev  →  http://localhost:8080
// HTML を開くたびに作り直すので、content/ や src/ を編集したらブラウザを再読み込みするだけで反映されます。
// ※ _redirects（旧URLの転送）は再現しません。
// ※ Accept: text/markdown による Markdown 応答と / の Link ヘッダーを再現します。

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { build, BuildError, DIST } from './build.mjs';

const PORT = Number(process.env.PORT) || 8080;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const EXACT_TYPES = {
  '/.well-known/api-catalog': 'application/linkset+json; charset=utf-8',
  '/.well-known/oauth-protected-resource': 'application/json; charset=utf-8',
  '/.well-known/oauth-authorization-server': 'application/json; charset=utf-8',
  '/.well-known/openid-configuration': 'application/json; charset=utf-8',
  '/.well-known/http-message-signatures-directory': 'application/jwk-set+json; charset=utf-8',
  '/.well-known/ucp': 'application/json; charset=utf-8',
};

const LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</openapi.json>; rel="service-desc"',
  '</llms.txt>; rel="service-doc"',
  '</.well-known/agent-card.json>; rel="describedby"',
  '</sitemap.xml>; rel="sitemap"',
].join(', ');

const isFile = (p) => existsSync(p) && statSync(p).isFile();

function prefersMarkdown(acceptHeader = '') {
  let mdQ = 0;
  let htmlQ = 0;
  for (const part of acceptHeader.split(',')) {
    const [rawType, ...params] = part.trim().split(';');
    const type = rawType.trim().toLowerCase();
    let q = 1;
    for (const p of params) {
      const m = p.trim().match(/^q=([0-9.]+)$/i);
      if (m) q = Number(m[1]);
    }
    if (type === 'text/markdown') mdQ = Math.max(mdQ, q);
    if (type === 'text/html') htmlQ = Math.max(htmlQ, q);
  }
  return mdQ > 0 && mdQ >= htmlQ;
}

/** URL → dist 内のファイル（/works → works.html、/ → index.html）。無ければ null */
function resolveFile(pathname) {
  const rel = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
  const base = join(DIST, rel);
  if (!base.startsWith(DIST)) return null;
  for (const p of [base, `${base}.html`, join(base, 'index.html')]) if (isFile(p)) return p;
  return null;
}

function send(res, status, type, body, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...extraHeaders });
  res.end(body);
}

createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const normPath = pathname.replace(/\/+$/, '') || '/';
  const wantsHtml = extname(pathname) === '' || pathname.endsWith('.html');
  if (wantsHtml || !existsSync(DIST)) {
    try {
      build();
    } catch (err) {
      if (!(err instanceof BuildError)) throw err;
      console.error(`\n[build error] ${err.message}\n`);
      return send(res, 500, 'text/plain; charset=utf-8', `[build error]\n${err.message}`);
    }
  }
  // Pages と同じく /works.html は /works へ、/index.html は / へ転送する
  if (pathname.endsWith('.html') && pathname !== '/404.html') {
    res.writeHead(308, { Location: pathname === '/index.html' ? '/' : pathname.slice(0, -5) });
    return res.end();
  }

  const extra = normPath === '/' ? { Link: LINK_HEADER, Vary: 'Accept' } : { Vary: 'Accept' };

  // Markdown コンテンツネゴシエーション
  if (prefersMarkdown(req.headers.accept || '')) {
    const mdCandidate = join(DIST, normPath === '/' ? 'index.md' : `${normPath.slice(1)}.md`);
    if (mdCandidate.startsWith(DIST) && isFile(mdCandidate)) {
      return send(res, 200, TYPES['.md'], readFileSync(mdCandidate), extra);
    }
  }

  const file = resolveFile(pathname);
  if (file) {
    const type = EXACT_TYPES[normPath] ?? TYPES[extname(file)] ?? 'application/octet-stream';
    return send(res, 200, type, readFileSync(file), extra);
  }
  send(res, 404, TYPES['.html'], readFileSync(join(DIST, '404.html')));
}).listen(PORT, () => console.log(`http://localhost:${PORT} で確認できます（止めるときは Ctrl + C）`));
