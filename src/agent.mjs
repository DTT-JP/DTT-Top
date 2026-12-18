// AI ネイティブ / エージェントディスカバリ用ファイルを自動生成するモジュール
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { primaryUrl } from './lib.mjs';

const DEFAULT_BASE_URL = 'https://dttjp.com';

const xmlEsc = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const json = (obj) => JSON.stringify(obj, null, 2) + '\n';
const sha256 = (text) => `sha256:${createHash('sha256').update(text, 'utf8').digest('hex')}`;

/** URL のパスから Markdown 出力ファイル名を決める（/ → index.md、/works → works.md） */
export const mdFileOf = (path) => (path === '/' ? 'index.md' : `${path.slice(1)}.md`);

/** サイト全体の基準 URL（末尾スラッシュなし） */
export function siteOrigin(data) {
  const raw = data.site?.url ?? DEFAULT_BASE_URL;
  return String(raw).replace(/\/+$/, '');
}

/** 各ページのクリーンな Markdown を生成 */
function renderMarkdownPages(data, base) {
  const { site, profile, sections, skills, links, works, coming_soon, categories, partners, partners_note, nav } = data;
  const siteName = `${site.name}${site.tld}`;
  const out = new Map();

  for (const page of nav) {
    const lines = [];
    if (page.id === 'index') {
      lines.push(`# ${profile.name} — ${siteName}`);
      lines.push('');
      lines.push(`> ${profile.subtitle}`);
      lines.push('');
      lines.push(profile.intro);
      lines.push('');
      lines.push(`## ${sections.about.title} (${sections.about.ja})`);
      lines.push('');
      for (const p of profile.about) lines.push(p, '');
      lines.push(`## ${sections.skills.title} (${sections.skills.ja})`);
      lines.push('');
      if (sections.skills.lead) lines.push(sections.skills.lead, '');
      for (const s of skills) {
        lines.push(`- **${s.title} (${s.en})**: ${s.items.join(', ')}`);
      }
      lines.push('');
      lines.push(`## ${sections.links.title} (${sections.links.ja})`);
      lines.push('');
      for (const l of links) {
        lines.push(l.url ? `- [${l.label}](${l.url}) (${l.handle})` : `- ${l.label}: \`${l.handle}\``);
      }
    } else if (page.id === 'works') {
      lines.push(`# ${page.title} — ${siteName}`);
      lines.push('');
      if (page.lead) lines.push(page.lead, '');
      for (const w of works) {
        lines.push(`## ${w.title}`);
        lines.push('');
        lines.push(w.desc);
        lines.push('');
        if (w.tech?.length) lines.push(`- **Tech**: ${w.tech.join(', ')}`);
        if (w.background) lines.push(`- **背景・仕組み**: ${w.background}`);
        if (w.links?.length) {
          lines.push(`- **Links**: ${w.links.map((l) => `[${l.label}](${l.url})`).join(' / ')}`);
        }
        lines.push('');
      }
      if (coming_soon) {
        lines.push(`## ${coming_soon.title}`, '', coming_soon.desc);
      }
    } else if (page.id === 'devices') {
      lines.push(`# ${page.title} — ${siteName}`);
      lines.push('');
      if (page.lead) lines.push(page.lead, '');
      for (const cat of categories) {
        lines.push(`## ${cat.title} (${cat.title_ja})`);
        lines.push('');
        for (const it of cat.items) {
          if (it.specs) {
            lines.push(`### ${it.name}${it.role ? ` — ${it.role}` : ''}`);
            if (it.desc) lines.push('', it.desc);
            lines.push('');
            for (const [k, v] of Object.entries(it.specs)) {
              lines.push(`- **${k}**: ${v}`);
            }
            lines.push('');
          } else {
            lines.push(`- **${it.name}**: ${it.desc ?? ''}`);
          }
        }
        lines.push('');
      }
    } else if (page.id === 'partners') {
      lines.push(`# ${page.title} — ${siteName}`);
      lines.push('');
      if (page.lead) lines.push(page.lead, '');
      if (partners.length) {
        for (const p of partners) {
          lines.push(`- [${p.name}](${p.url})${p.desc ? ` — ${p.desc}` : ''}`);
        }
      } else if (data.partners_empty) {
        lines.push(data.partners_empty);
      }
      if (partners_note) lines.push('', partners_note);
    }

    lines.push('');
    lines.push('---');
    lines.push('');
    lines.push(`Source: ${base}${page.path}`);
    out.set(mdFileOf(page.path), lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n');
  }

  return out;
}

/** llms.txt を生成 */
function buildLlmsTxt(data, base) {
  const { site, profile, works, nav } = data;
  const siteName = `${site.name}${site.tld}`;
  const lines = [
    `# ${siteName}`,
    '',
    `> ${site.description}`,
    '',
    `${profile.name} (${profile.subtitle}) — ${profile.intro}`,
    '',
    '## Pages',
    '',
    ...nav.map((n) => `- [${n.title}](${base}${n.path}) ([Markdown](${base}/${mdFileOf(n.path)}))${n.lead ? `: ${n.lead}` : ''}`),
    '',
    '## Featured Works',
    '',
    ...works.map((w) => {
      const u = primaryUrl(w);
      return `- [${w.title}](${u ?? `${base}/works`}): ${w.desc}`;
    }),
    '',
    '## Agent Discovery',
    '',
    `- [API Catalog](${base}/.well-known/api-catalog) (RFC 9727)`,
    `- [OpenAPI Specification](${base}/openapi.json)`,
    `- [A2A Agent Card](${base}/.well-known/agent-card.json)`,
    `- [Agent Skills Index](${base}/.well-known/agent-skills/index.json)`,
    `- [MCP Server Card](${base}/.well-known/mcp/server-card.json)`,
    `- [Auth Guide (auth.md)](${base}/auth.md)`,
    `- [Sitemap](${base}/sitemap.xml)`,
    '',
  ];
  return lines.join('\n');
}

/** sitemap.xml を生成 */
function buildSitemap(data, base, lastmod) {
  const entries = data.nav
    .map(
      (n) => `  <url>
    <loc>${xmlEsc(`${base}${n.path}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${n.path === '/' ? '1.0' : '0.8'}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

/** robots.txt を生成 */
function buildRobotsTxt(base) {
  return `User-agent: *
Allow: /

Sitemap: ${base}/sitemap.xml
`;
}

/** OpenAPI 3.1.0 ドキュメントを生成（読み取り専用の公開ポートフォリオ） */
function buildOpenApi(data, base) {
  const { site, nav } = data;
  const siteName = `${site.name}${site.tld}`;
  const paths = {};

  for (const n of nav) {
    paths[n.path] = {
      get: {
        operationId: `get_${n.id}`,
        summary: n.title,
        description: n.lead ?? `${siteName} の ${n.label} ページ（Accept: text/markdown で Markdown 応答）`,
        responses: {
          200: {
            description: 'Success (HTML or Markdown via Accept header)',
            content: {
              'text/html': { schema: { type: 'string' } },
              'text/markdown': { schema: { type: 'string' } },
            },
          },
        },
      },
    };
  }

  paths['/site-data.json'] = {
    get: {
      operationId: 'get_site_data',
      summary: 'Structured portfolio data',
      description: 'JSON representation of profile, skills, works, devices, links, and partners. Free public access (no payment required).',
      'x-payment-info': {
        intent: 'charge',
        method: 'stripe',
        amount: '0',
        currency: 'USD',
        description: 'Free public portfolio — no payment required.',
      },
      responses: {
        200: {
          description: 'Structured JSON data',
          content: {
            'application/json': { schema: { type: 'object' } },
          },
        },
      },
    },
  };

  paths['/llms.txt'] = {
    get: {
      operationId: 'get_llms_txt',
      summary: 'LLMs summary',
      description: 'Concise Markdown summary of the site for AI agents.',
      responses: {
        200: {
          description: 'Markdown summary',
          content: {
            'text/plain': { schema: { type: 'string' } },
          },
        },
      },
    },
  };

  return {
    openapi: '3.1.0',
    info: {
      title: `${siteName} Public Portfolio API`,
      version: data.site?.version ?? '3.0.0',
      description: site.description,
    },
    'x-service-info': {
      categories: ['portfolio', 'personal-site', 'developer'],
      description: 'Free, read-only personal portfolio site. No payments are required or processed.',
    },
    servers: [{ url: base }],
    paths,
  };
}

/** auth.md を生成 */
function buildAuthMd(data, base) {
  const siteName = `${data.site.name}${data.site.tld}`;
  return `# auth.md — ${siteName}

## Overview

${siteName} is a public, read-only personal portfolio website. No account registration, API key, or bearer token is required to read public pages, Markdown representations, or structured JSON data.

## Audience

- AI agents and autonomous assistants
- Developers integrating with public discovery metadata
- Web crawlers and search/indexing agents

## Supported Access Modes

- **Public / Anonymous Read-Only Access**: All documented GET endpoints are publicly accessible without authentication.
- **Discovery Metadata**:
  - OAuth Protected Resource Metadata: ${base}/.well-known/oauth-protected-resource
  - OAuth Authorization Server Metadata: ${base}/.well-known/oauth-authorization-server
  - OpenID Connect Discovery: ${base}/.well-known/openid-configuration
  - API Catalog: ${base}/.well-known/api-catalog
  - A2A Agent Card: ${base}/.well-known/agent-card.json
  - Agent Skills Index: ${base}/.well-known/agent-skills/index.json
  - MCP Server Card: ${base}/.well-known/mcp/server-card.json

## Registration & Provisioning

No self-service registration or credential provisioning endpoint is active on this static portfolio site. Do not send registration POST requests.

## Content Negotiation

Send \`Accept: text/markdown\` to public HTML routes (\`/\`, \`/works\`, \`/devices\`, \`/partners\`) to receive clean Markdown directly, or fetch the \`.md\` URLs directly (\`/index.md\`, \`/works.md\`, \`/devices.md\`, \`/partners.md\`).
`;
}

/** Agent Skills 用 SKILL.md を生成 */
function buildPortfolioSkillMd(data, base) {
  const siteName = `${data.site.name}${data.site.tld}`;
  return `---
name: dttjp-portfolio
description: Read ${siteName} profile, works, tech stack, devices, and links as structured JSON or Markdown.
---

# ${siteName} Portfolio Skill

Use this skill to retrieve clean, up-to-date information about ${data.profile.name} and ${siteName}.

## Endpoints

- Structured JSON: \`${base}/site-data.json\`
- Summary for LLMs: \`${base}/llms.txt\`
- Markdown pages:
${data.nav.map((n) => `  - ${n.title}: \`${base}/${mdFileOf(n.path)}\``).join('\n')}
- OpenAPI 3.1 spec: \`${base}/openapi.json\`

## Usage Guidelines

1. Prefer \`Accept: text/markdown\` or \`/site-data.json\` over scraping HTML.
2. All public data is read-only and requires no authentication.
`;
}

/** Web Bot Auth 用 JWKS を読み込み */
function loadBotAuthJwks(root) {
  const p = join(root, 'content', 'bot-auth-public-jwk.json');
  if (existsSync(p)) {
    const jwk = JSON.parse(readFileSync(p, 'utf8'));
    return { keys: Array.isArray(jwk) ? jwk : [jwk] };
  }
  return { keys: [] };
}

/** Cloudflare Pages _headers を生成 */
function buildHeadersFile() {
  return `# このファイルは自動生成されています。src/agent.mjs を編集してください。

/
  Link: </.well-known/api-catalog>; rel="api-catalog", </openapi.json>; rel="service-desc", </llms.txt>; rel="service-doc", </.well-known/agent-card.json>; rel="describedby", </sitemap.xml>; rel="sitemap"
  Vary: Accept

/works
  Vary: Accept

/devices
  Vary: Accept

/partners
  Vary: Accept

/.well-known/api-catalog
  Content-Type: application/linkset+json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/agent-card.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/agent-skills/index.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/agent-skills/*/*.md
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/mcp/server-card.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/oauth-protected-resource
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/oauth-authorization-server
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/openid-configuration
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/http-message-signatures-directory
  Content-Type: application/jwk-set+json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/acp.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/ucp
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/auth.md
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/openapi.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/site-data.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Access-Control-Allow-Origin: *

/*.md
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/sitemap.xml
  Content-Type: application/xml; charset=utf-8
`;
}

/** すべての AI ネイティブ / エージェント向けファイルを生成して Map で返す */
export function buildAgentFiles(data, root) {
  const base = siteOrigin(data);
  const siteName = `${data.site.name}${data.site.tld}`;
  const version = data.site?.version ?? '3.0.0';
  const lastmod = new Date().toISOString().slice(0, 10);
  const files = new Map();

  // 1. Sitemap & robots.txt
  files.set('sitemap.xml', buildSitemap(data, base, lastmod));
  files.set('robots.txt', buildRobotsTxt(base));

  // 2. Markdown pages & llms.txt
  const mdPages = renderMarkdownPages(data, base);
  for (const [k, v] of mdPages) files.set(k, v);
  files.set('llms.txt', buildLlmsTxt(data, base));

  // 3. Structured site data (used by WebMCP & agents)
  const siteData = {
    site: { name: siteName, url: base, description: data.site.description, version },
    profile: data.profile,
    pages: data.nav.map((n) => ({ id: n.id, path: n.path, title: n.title, lead: n.lead ?? '', markdownUrl: `${base}/${mdFileOf(n.path)}` })),
    skills: data.skills,
    works: data.works,
    devices: data.categories,
    links: data.links,
    partners: data.partners,
  };
  files.set('site-data.json', json(siteData));

  // 4. OpenAPI 3.1 (no payment extensions; read-only portfolio)
  files.set('openapi.json', json(buildOpenApi(data, base)));

  // 5. RFC 9727 API Catalog
  files.set(
    '.well-known/api-catalog',
    json({
      linkset: [
        {
          anchor: `${base}/`,
          'service-desc': [{ href: `${base}/openapi.json`, type: 'application/json' }],
          'service-doc': [{ href: `${base}/llms.txt`, type: 'text/plain' }],
          describedby: [{ href: `${base}/.well-known/agent-card.json`, type: 'application/json' }],
        },
      ],
    }),
  );

  // 6. auth.md
  files.set('auth.md', buildAuthMd(data, base));

  // 7. RFC 9728 OAuth Protected Resource Metadata
  files.set(
    '.well-known/oauth-protected-resource',
    json({
      resource: base,
      authorization_servers: [base],
      scopes_supported: ['read:public'],
      bearer_methods_supported: ['header'],
    }),
  );

  // 8. RFC 8414 OAuth Authorization Server Metadata & OIDC Discovery
  const oauthMeta = {
    issuer: base,
    authorization_endpoint: `${base}/auth.md`,
    token_endpoint: `${base}/auth.md`,
    jwks_uri: `${base}/.well-known/http-message-signatures-directory`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code'],
    agent_auth: {
      skill: `${base}/auth.md`,
      register_uri: `${base}/auth.md`,
      identity_types_supported: ['anonymous'],
      anonymous: {
        credential_types_supported: ['none'],
        claim_uri: `${base}/site-data.json`,
      },
    },
  };
  files.set('.well-known/oauth-authorization-server', json(oauthMeta));
  files.set('.well-known/openid-configuration', json(oauthMeta));

  // 9. A2A Agent Card
  files.set(
    '.well-known/agent-card.json',
    json({
      name: `${siteName} Portfolio Agent`,
      version,
      description: data.site.description,
      supportedInterfaces: [
        {
          url: base,
          protocolBinding: 'HTTP+JSON',
        },
      ],
      capabilities: {
        streaming: false,
        pushNotifications: false,
        extensions: [
          {
            uri: 'https://github.com/google-agentic-commerce/AP2/tree/v0.1.0',
            description: 'Non-commerce portfolio site. No payments are required or processed.',
            required: false,
            params: {
              roles: ['merchant'],
              payment_required: false,
            },
          },
        ],
      },
      skills: [
        {
          id: 'get-profile',
          name: 'Get Profile & Skills',
          description: `${data.profile.name} の自己紹介、技術スタック、SNS アカウント一覧を取得します。`,
          tags: ['profile', 'skills', 'links'],
        },
        {
          id: 'list-works',
          name: 'List Works',
          description: 'これまでに制作・公開した Web アプリやツールの一覧と技術スタックを取得します。',
          tags: ['works', 'portfolio', 'projects'],
        },
        {
          id: 'list-devices',
          name: 'List Devices',
          description: 'PC、自宅サーバー、VPS、モバイル端末などの環境・スペック一覧を取得します。',
          tags: ['devices', 'homelab', 'hardware'],
        },
        {
          id: 'list-partners',
          name: 'List Partners',
          description: '相互リンクしているサイトの一覧を取得します。',
          tags: ['partners', 'links'],
        },
      ],
    }),
  );

  // 10. Agent Skills Discovery Index v0.2.0 + real SKILL.md with SHA-256 digest
  const skillMd = buildPortfolioSkillMd(data, base);
  const skillPath = '.well-known/agent-skills/dttjp-portfolio/SKILL.md';
  files.set(skillPath, skillMd);
  files.set(
    '.well-known/agent-skills/index.json',
    json({
      $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
      skills: [
        {
          name: 'dttjp-portfolio',
          type: 'skill-md',
          description: `Retrieve ${siteName} profile, works, tech stack, devices, and links as structured JSON or Markdown.`,
          url: `${base}/${skillPath}`,
          digest: sha256(skillMd),
        },
      ],
    }),
  );

  // 11. SEP-1649 MCP Server Card
  files.set(
    '.well-known/mcp/server-card.json',
    json({
      serverInfo: {
        name: `${siteName} Portfolio`,
        version,
      },
      endpoint: `${base}/mcp`,
      transport: {
        type: 'streamable-http',
        endpoint: `${base}/mcp`,
      },
      capabilities: {
        tools: true,
        resources: true,
        prompts: false,
      },
    }),
  );

  // 12. Web Bot Auth JWKS
  files.set('.well-known/http-message-signatures-directory', json(loadBotAuthJwks(root)));

  // 13. ACP Discovery Document（支払いなし・無料公開ポートフォリオ）
  files.set(
    '.well-known/acp.json',
    json({
      protocol: {
        name: 'acp',
        version: '1.0',
      },
      api_base_url: base,
      transports: ['https'],
      capabilities: {
        services: ['portfolio-read'],
        payments: false,
      },
      description: 'Free, non-commerce personal portfolio site. No payments are required or processed.',
    }),
  );

  // 14. Universal Commerce Protocol (UCP)（支払いなし・無料公開ポートフォリオ）
  files.set(
    '.well-known/ucp',
    json({
      protocol_version: '1.0',
      services: [
        {
          id: 'portfolio-read',
          name: `${siteName} Public Portfolio`,
          description: 'Free, read-only public portfolio content. No payment required.',
          spec: `${base}/openapi.json`,
        },
      ],
      capabilities: {
        payments: false,
        checkout: false,
        free_public_access: true,
      },
      endpoints: {
        openapi: `${base}/openapi.json`,
        data: `${base}/site-data.json`,
        summary: `${base}/llms.txt`,
      },
    }),
  );

  // 15. Cloudflare Pages _headers
  files.set('_headers', buildHeadersFile());

  return files;
}
