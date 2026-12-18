// 全ページ共通の枠（ヘッダー・フッター）
import { esc } from '../lib.mjs';
import { mdFileOf, siteOrigin } from '../agent.mjs';

export const GENERATED_NOTE =
  'このファイルは自動生成されています。直接編集せず content/ か src/ を編集してください。';

export function layout(ctx, content) {
  const { site, nav, page } = ctx;
  const title = page.id === 'index' ? site.title : `${page.title} - ${site.name}${site.tld}`;
  const base = siteOrigin(ctx);
  const canonical = page.path ? `${base}${page.path}` : null;
  const mdAlt = page.path ? `/${mdFileOf(page.path)}` : null;

  const navHtml = nav
    .map(
      (n) =>
        `<a class="nav-link" href="${esc(n.path)}"${n.id === page.id ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`,
    )
    .join('\n          ');

  const agentHeadLinks = [
    canonical ? `  <link rel="canonical" href="${esc(canonical)}">` : '',
    mdAlt ? `  <link rel="alternate" type="text/markdown" href="${esc(mdAlt)}">` : '',
    '  <link rel="api-catalog" href="/.well-known/api-catalog">',
    '  <link rel="sitemap" type="application/xml" href="/sitemap.xml">',
  ]
    .filter(Boolean)
    .join('\n');

  return `<!DOCTYPE html>
<!-- ${GENERATED_NOTE} -->
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(site.description)}">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#EFEFF1">${page.noindex ? '\n  <meta name="robots" content="noindex">' : ''}
${agentHeadLinks}
  <link rel="icon" type="image/png" href="${esc(site.favicon)}">
  <script src="/theme.js"></script>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <a class="skip-link" href="#main">本文へ移動</a>

  <header class="site-header">
    <div class="bar">
      <a class="brand" href="/">${esc(site.name)}<span>${esc(site.tld)}</span></a>
      <nav class="nav" aria-label="メインメニュー">
          ${navHtml}
      </nav>
      <button type="button" id="theme-toggle" class="btn btn-quiet">
        <span class="to-dark">Dark</span><span class="to-light">Light</span>
      </button>
    </div>
  </header>

  <main id="main" class="page">${content}
  </main>

  <footer class="site-footer">
    <p>&copy; ${esc(site.copyright_year)} ${esc(site.name)}${esc(site.tld)}</p>
  </footer>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script src="/main.js" defer></script>
  <script src="/webmcp.js" defer></script>
</body>
</html>
`;
}
