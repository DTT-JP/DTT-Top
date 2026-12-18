// Cloudflare Pages Functions ミドルウェア
// 1. Accept: text/markdown のリクエストには自動生成済みの Markdown を返す
// 2. トップページ (/) に RFC 8288 / RFC 9727 の Link ヘッダーを付与する

const LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</openapi.json>; rel="service-desc"',
  '</llms.txt>; rel="service-doc"',
  '</.well-known/agent-card.json>; rel="describedby"',
  '</sitemap.xml>; rel="sitemap"',
].join(', ');

const MD_MAP = {
  '/': '/index.md',
  '/index.html': '/index.md',
  '/works': '/works.md',
  '/devices': '/devices.md',
  '/partners': '/partners.md',
};

function prefersMarkdown(acceptHeader = '') {
  if (!acceptHeader) return false;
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

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  // Markdown コンテンツネゴシエーション
  if ((request.method === 'GET' || request.method === 'HEAD') && MD_MAP[path]) {
    const accept = request.headers.get('Accept') || '';
    if (prefersMarkdown(accept)) {
      const mdUrl = new URL(MD_MAP[path], url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(mdUrl.toString(), { method: request.method }));
      if (assetRes.ok) {
        const headers = new Headers(assetRes.headers);
        headers.set('Content-Type', 'text/markdown; charset=utf-8');
        headers.set('Vary', 'Accept');
        if (path === '/') headers.set('Link', LINK_HEADER);
        return new Response(request.method === 'HEAD' ? null : assetRes.body, {
          status: 200,
          headers,
        });
      }
    }
  }

  const res = await next();
  const contentType = res.headers.get('Content-Type') || '';
  if (path === '/' || contentType.includes('text/html')) {
    const headers = new Headers(res.headers);
    headers.set('Vary', 'Accept');
    if (path === '/') headers.set('Link', LINK_HEADER);
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  }
  return res;
}
