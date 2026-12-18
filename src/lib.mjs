// テンプレート共通のヘルパー関数

/** HTML エスケープ（設定ファイルの文字は全部これを通す） */
export const esc = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** 「okodukai.dttjp.com」のようなホスト名だけを取り出す */
export function host(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** 作品の「代表URL」（primary のリンク、無ければ最初のリンク） */
export function primaryUrl(work) {
  const links = work.links ?? [];
  return (links.find((l) => l.kind === 'primary') ?? links[0])?.url;
}

/** 外部リンクを示す小さな矢印（アイコンはこれ1種類だけ） */
export const EXTERNAL_ICON =
  '<svg class="ext" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5H3.5v9h9V10M9.5 3.5h3v3M12.5 3.5 7 9"/></svg>';

/** 新しいタブで開くことを、見た目ではなく読み上げ向けに伝える */
export const NEW_TAB_NOTE = '<span class="sr-only">（新しいタブで開きます）</span>';
