// WebMCP (navigator.modelContext) ツール登録スクリプト
// 対応ブラウザ・エージェントからポートフォリオの閲覧・検索・移動を直接呼び出せます。
(function () {
  'use strict';

  var mc = typeof navigator !== 'undefined' ? navigator.modelContext : null;
  if (!mc || typeof mc.registerTool !== 'function') return;

  var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var signal = controller ? controller.signal : undefined;
  var cachedData = null;

  function loadSiteData() {
    if (cachedData) return Promise.resolve(cachedData);
    return fetch('/site-data.json', { headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        cachedData = data;
        return data;
      });
  }

  function register(tool) {
    try {
      if (signal) {
        mc.registerTool(tool, { signal: signal });
      } else {
        mc.registerTool(tool);
      }
    } catch (e) {
      // 未対応の環境や二重登録では何もしない
    }
  }

  register({
    name: 'get_profile',
    description: 'DTTJP.com の自己紹介、技術スタック、SNS リンクを取得します。',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    execute: function () {
      return loadSiteData().then(function (data) {
        return {
          site: data.site,
          profile: data.profile,
          skills: data.skills,
          links: data.links,
        };
      });
    },
  });

  register({
    name: 'list_works',
    description: 'これまでに作った制作物の一覧を取得します。キーワードで絞り込みもできます。',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: '作品名・説明・技術名で絞り込むためのキーワード（任意）',
        },
      },
      additionalProperties: false,
    },
    execute: function (input) {
      var q = ((input && input.query) || '').toLowerCase().trim();
      return loadSiteData().then(function (data) {
        var works = data.works || [];
        if (!q) return { works: works };
        return {
          works: works.filter(function (w) {
            var hay = [w.title, w.desc, w.background].concat(w.tech || []).join(' ').toLowerCase();
            return hay.indexOf(q) !== -1;
          }),
        };
      });
    },
  });

  register({
    name: 'list_devices',
    description: '使用している PC、自宅サーバー、VPS、ガジェットの一覧を取得します。',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'カテゴリ ID（pc / server / gadget）で絞り込み（任意）',
        },
      },
      additionalProperties: false,
    },
    execute: function (input) {
      var cat = ((input && input.category) || '').toLowerCase().trim();
      return loadSiteData().then(function (data) {
        var devices = data.devices || [];
        if (!cat) return { categories: devices };
        return {
          categories: devices.filter(function (c) {
            return (c.id || '').toLowerCase() === cat;
          }),
        };
      });
    },
  });

  register({
    name: 'navigate_page',
    description: 'サイト内の指定ページ（/、/works、/devices、/partners）へ移動します。',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          enum: ['/', '/works', '/devices', '/partners'],
          description: '移動先のパス',
        },
      },
      required: ['path'],
      additionalProperties: false,
    },
    execute: function (input) {
      var target = input && input.path;
      if (['/', '/works', '/devices', '/partners'].indexOf(target) === -1) {
        throw new Error('Unsupported path: ' + target);
      }
      window.location.assign(target);
      return { navigated: true, path: target };
    },
  });

  if (controller) {
    window.addEventListener('pagehide', function () {
      controller.abort();
    });
  }
})();
