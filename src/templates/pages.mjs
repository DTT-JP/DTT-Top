// 各ページの中身
import { esc, host, primaryUrl, EXTERNAL_ICON, NEW_TAB_NOTE } from '../lib.mjs';

// ---------- 小さな部品 ----------
const tags = (items = []) =>
  items.length ? `<ul class="tags">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';

function pageHead({ title, lead }) {
  return `
    <header class="page-head">
      <h1>${esc(title)}</h1>${lead ? `\n      <p class="lead">${esc(lead)}</p>` : ''}
    </header>`;
}

/** トップのセクション（見出し + 中身） */
function section(id, sec, inner) {
  return `
    <section class="section" id="${id}" aria-labelledby="${id}-title">
      <h2 id="${id}-title">${esc(sec.title)}<span class="ja">${esc(sec.ja)}</span></h2>${sec.lead ? `\n      <p class="lead">${esc(sec.lead)}</p>` : ''}
      ${inner}
    </section>`;
}

/** 外部サイトへのリンクを兼ねる四角い項目（SNS・相互リンク共通） */
function tile({ url, label, sub, meta }) {
  return `<a class="tile" href="${esc(url)}" target="_blank" rel="noopener noreferrer">
            <span class="tile-label">${esc(label)}${EXTERNAL_ICON}${NEW_TAB_NOTE}</span>${sub ? `\n            <span class="tile-sub">${esc(sub)}</span>` : ''}
            <span class="tile-meta">${esc(meta)}</span>
          </a>`;
}

// ---------- 各ページ ----------
export const pages = {
  index({ profile, sections, skills, links }) {
    const about = profile.about.map((t) => `<p>${esc(t)}</p>`).join('\n        ');

    const skillRows = skills
      .map(
        (c) => `
        <div class="skill">
          <dt>${esc(c.title)}<span>${esc(c.en)}</span></dt>
          <dd>${tags(c.items)}</dd>
        </div>`,
      )
      .join('');

    const linkTiles = links
      .map((l) =>
        l.url
          ? `<li>${tile({ url: l.url, label: l.label, meta: l.handle })}</li>`
          : `<li>
          <button type="button" class="tile" data-copy="${esc(l.handle)}">
            <span class="tile-label">${esc(l.label)}</span>
            <span class="tile-meta">${esc(l.handle)}</span>
            <span class="tile-hint">クリックで ID をコピー</span>
          </button>
        </li>`,
      )
      .join('\n        ');

    return `
    <section class="hero">
      <img class="avatar" src="/favicon.png" alt="DTT のアイコン" width="96" height="96">
      <p class="eyebrow">${esc(profile.subtitle)}</p>
      <h1>${esc(profile.name)}</h1>
      <p class="hero-lead">${esc(profile.intro)}</p>
    </section>
    ${section('about', sections.about, `<div class="prose">\n        ${about}\n      </div>`)}
    ${section('skills', sections.skills, `<dl class="skills">${skillRows}\n      </dl>`)}
    ${section('links', sections.links, `<ul class="tile-grid">\n        ${linkTiles}\n      </ul>`)}`;
  },

  works({ page, works, coming_soon }) {
    const cards = works
      .map((w) => {
        const url = primaryUrl(w);
        const actions = (w.links ?? [])
          .map(
            (l) =>
              `<a class="btn ${l.kind === 'primary' ? 'btn-primary' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}${EXTERNAL_ICON}${NEW_TAB_NOTE}</a>`,
          )
          .join('\n          ');
        return `
      <article class="card work">
        <h2>${esc(w.title)}</h2>${url ? `\n        <p class="work-host">${esc(host(url))}</p>` : ''}
        <p>${esc(w.desc)}</p>
        ${tags(w.tech)}${w.background ? `\n        <p class="work-bg"><span>背景・仕組み</span>${esc(w.background)}</p>` : ''}
        <div class="actions">
          ${actions}
        </div>
      </article>`;
      })
      .join('');

    const soon = coming_soon
      ? `
      <article class="card work work-soon">
        <h2>${esc(coming_soon.title)}</h2>
        <p>${esc(coming_soon.desc)}</p>
      </article>`
      : '';

    return `${pageHead(page)}
    <div class="grid">${cards}${soon}
    </div>`;
  },

  devices({ page, categories }) {
    const groups = categories
      .map((cat) => {
        const items = cat.items
          .map((it) =>
            it.specs
              ? `
          <article class="card device">
            <h3>${esc(it.name)}</h3>${it.role ? `\n            <p class="device-role">${esc(it.role)}</p>` : ''}${it.desc ? `\n            <p class="device-desc">${esc(it.desc)}</p>` : ''}
            <dl class="specs">${Object.entries(it.specs)
              .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`)
              .join('')}</dl>
          </article>`
              : `
          <div class="row"><dt>${esc(it.name)}</dt><dd>${esc(it.desc ?? '')}</dd></div>`,
          )
          .join('');
        const body =
          cat.kind === 'simple'
            ? `<dl class="rows">${items}\n        </dl>`
            : `<div class="grid grid-dense">${items}\n        </div>`;
        return `
      <section class="device-group" aria-labelledby="${esc(cat.id)}-title">
        <h2 id="${esc(cat.id)}-title">${esc(cat.title)}<span class="ja">${esc(cat.title_ja)}</span></h2>
        ${body}
      </section>`;
      })
      .join('');
    return `${pageHead(page)}${groups}`;
  },

  partners({ page, partners, partners_note, partners_empty }) {
    const body = partners.length
      ? `<ul class="tile-grid">${partners
          .map(
            (p) =>
              `\n        <li>${tile({ url: p.url, label: p.name, sub: p.desc, meta: host(p.url) })}</li>`,
          )
          .join('')}
      </ul>`
      : `<p class="empty">${esc(partners_empty ?? '')}</p>`;
    const note = partners_note ? `\n    <p class="note">${esc(partners_note)}</p>` : '';
    return `${pageHead(page)}
    ${body}${note}`;
  },

  notFound({ not_found }) {
    return `
    <section class="not-found">
      <p class="code">404</p>
      <h1>${esc(not_found.title)}</h1>
      <p>${esc(not_found.text)}</p>
      <a class="btn btn-primary" href="/">${esc(not_found.button)}</a>
    </section>`;
  },
};
