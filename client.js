window.__ModuleLoader__.load({
  id: 'mswangzi-dsh-deepseek-balance',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'deepseek-balance';
    const HIDDEN_KEY = 'dsh.deepseek-balance.hidden.v1';
    const ROOF_KEY = 'dsh.deepseek-balance.roof-style.v1';
    const STATUS_URL = '/dsh-deepseek-balance/status';
    const REFRESH_MS = 60000;

    // Decorative grey-brick / dark-tile roofs with green vines above the
    // balance strip. Clicking the roof cycles these styles; the choice is
    // stored locally. Every style carries a tile palette and a vine palette.
    const ROOF_STYLES = [
      {
        id: 'ivy', name: { zh: '青瓦常春藤', en: 'Blue tiles & ivy' },
        tile: '#6E7C82', tileDark: '#4E5B61', tileLight: '#A2B0B4',
        brick: '#87939A', brickDark: '#66727A',
        vine: '#5C7A4A', leaf: '#6F9B54', leafLight: '#93BC72', flower: '#F2F0E2',
      },
      {
        id: 'creeper', name: { zh: '黛瓦爬山虎', en: 'Dark tiles & creeper' },
        tile: '#55646E', tileDark: '#3C4A53', tileLight: '#84939C',
        brick: '#76848C', brickDark: '#58666E',
        vine: '#4E6E3A', leaf: '#5E8C43', leafLight: '#82B05F', flower: '#E8E0C8',
      },
      {
        id: 'wisteria', name: { zh: '烟瓦紫藤', en: 'Mist tiles & wisteria' },
        tile: '#74808A', tileDark: '#56626C', tileLight: '#9AA6AF',
        brick: '#8B979E', brickDark: '#6B777F',
        vine: '#6B7A52', leaf: '#7E9A66', leafLight: '#A6BE8C', flower: '#B48AC4',
      },
      {
        id: 'brickvine', name: { zh: '砖青藤', en: 'Grey brick & vine' },
        tile: '#7C8C8E', tileDark: '#5C6E70', tileLight: '#AEBBBB',
        brick: '#93A0A0', brickDark: '#718080',
        vine: '#5F8046', leaf: '#79A05C', leafLight: '#9CC47C', flower: '#F5EFE0',
      },
    ];

    // One black cat and one white cat hop around on the roof. Each keeps its
    // own random timer so their jumps rarely line up.
    const ROOF_CATS = [
      { color: '#2F2C2B', eye: 'rgba(255,255,255,.92)', nose: 'rgba(255,255,255,.72)', belly: 'rgba(246,241,230,.82)', scale: 1.0 },
      { color: '#F6F1E6', eye: 'rgba(52,44,38,.82)', nose: 'rgba(52,44,38,.55)', scale: 1.12 },
    ];
    const ERROR_CODES = {
      'no-account': true,
      auth: true,
      'api-key-auth': true,
      network: true,
      timeout: true,
      protocol: true,
      upstream: true,
      internal: true,
      unknown: true,
      local: true,
    };

    const ZH = {
      'app.title': 'DeepSeek 余额',
      'bar.hint': '点击查看 DeepSeek 余额与用量详情',
      'bar.balance': '余额',
      'bar.today': '今日',
      'bar.month': '本月',
      'eye.hide': '隐藏金额',
      'eye.show': '显示金额',
      'roof.title': '点击屋檐切换风格',
      'pop.title': 'DeepSeek 余额与用量',
      'pop.loading': '正在读取余额和用量…',
      'pop.updated': '更新于',
      'pop.auto': '每 60 秒自动刷新',
      'pop.stale': '刷新失败，正在显示上次数据',
      'pop.retry': '重试',
      refreshing: '正在刷新…',
      refresh: '立即刷新',
      close: '关闭',
      'balance.recharge': '充值余额',
      'balance.bonus': '赠金',
      'balance.total': '可用余额',
      'usage.month': '本月用量',
      'usage.today': '今日用量',
      'usage.cost': '消费',
      'usage.tokens': 'Tokens',
      'usage.requests': '调用',
      'usage.unavailable': '暂无法读取用量数据',
      'usage.signIn': '登录 DSH 的 DeepSeek 账号后，可查看今日和本月用量。',
      'usage.keyOnly': '当前仅通过 API Key 读取余额，无法获取官方用量统计。',
      'spend.total': '累计消费',
      'link.usage': '用量明细',
      'link.topUp': '去充值',
      'error.no-account': '未登录 DeepSeek 账号，且未配置 API Key。',
      'error.auth': 'DeepSeek 登录已失效，请在「设置 → 账号」重新登录。',
      'error.api-key-auth': 'DeepSeek API Key 无效，请在「设置 → 模型」中检查。',
      'error.network': '无法连接 DeepSeek，请检查网络后重试。',
      'error.timeout': 'DeepSeek 响应超时，请稍后重试。',
      'error.protocol': 'DeepSeek 返回的数据格式异常，请稍后重试。',
      'error.upstream': 'DeepSeek 服务暂时不可用，请稍后重试。',
      'error.internal': '读取余额时出错，请稍后重试。',
      'error.local': '无法连接本地余额服务，请刷新页面或重试。',
      'error.unknown': '读取失败，请稍后重试。',
    };

    const EN = {
      'app.title': 'DeepSeek balance',
      'bar.hint': 'Open DeepSeek balance and usage',
      'bar.balance': 'Balance',
      'bar.today': 'Today',
      'bar.month': 'This month',
      'eye.hide': 'Hide amounts',
      'eye.show': 'Show amounts',
      'roof.title': 'Click the roof to change styles',
      'pop.title': 'DeepSeek balance and usage',
      'pop.loading': 'Loading balance and usage…',
      'pop.updated': 'Updated',
      'pop.auto': 'Refreshes every 60 seconds',
      'pop.stale': 'Refresh failed; showing the last data',
      'pop.retry': 'Retry',
      refreshing: 'Refreshing…',
      refresh: 'Refresh now',
      close: 'Close',
      'balance.recharge': 'Top-up balance',
      'balance.bonus': 'Bonus credit',
      'balance.total': 'Available',
      'usage.month': 'This month',
      'usage.today': 'Today',
      'usage.cost': 'Spend',
      'usage.tokens': 'Tokens',
      'usage.requests': 'Requests',
      'usage.unavailable': 'Usage is unavailable right now',
      'usage.signIn': "Sign in to your DeepSeek account in DSH to see today's and this month's usage.",
      'usage.keyOnly': 'Balance is read with an API key; official usage statistics are unavailable.',
      'spend.total': 'Total spend',
      'link.usage': 'Usage details',
      'link.topUp': 'Top up',
      'error.no-account': 'Not signed in to DeepSeek and no API key is configured.',
      'error.auth': 'DeepSeek sign-in expired. Sign in again in Settings → Account.',
      'error.api-key-auth': 'The DeepSeek API key is invalid. Check it in Settings → Models.',
      'error.network': 'Could not reach DeepSeek. Check your network and try again.',
      'error.timeout': 'DeepSeek timed out. Try again in a moment.',
      'error.protocol': 'DeepSeek returned unexpected data. Try again later.',
      'error.upstream': 'DeepSeek is temporarily unavailable. Try again later.',
      'error.internal': 'Something went wrong while loading the balance.',
      'error.local': 'Could not reach the local balance service. Refresh the page or try again.',
      'error.unknown': 'Loading failed. Try again later.',
    };

    const CSS = `
      .dsb-root {
        display: block;
        position: absolute;
        right: 10px;
        bottom: 4px;
        z-index: 100;
        height: 22px;
        color: var(--dsw-alias-label-primary);
        font-family: inherit;
        font-size: 12px;
        line-height: 1.25;
        text-align: left;
        -webkit-app-region: no-drag;
      }
      .dsb-root *, .dsb-root *::before, .dsb-root *::after { box-sizing: border-box; }
      .dsb-root button { font: inherit; }
      .dsb-roof {
        position: absolute;
        right: 6px;
        bottom: 19px;
        width: 244px;
        max-width: calc(100vw - 16px);
        height: 40px;
        padding: 0;
        margin: 0;
        border: 0;
        background: transparent;
        cursor: pointer;
        pointer-events: auto;
        -webkit-app-region: no-drag;
        filter: drop-shadow(0 2px 2px rgba(0, 0, 0, .16));
        transition: filter .15s ease, transform .15s ease;
      }
      .dsb-roof:hover { filter: drop-shadow(0 4px 5px rgba(0, 0, 0, .28)); transform: translateY(-1px); }
      .dsb-roof:active { transform: translateY(0); }
      .dsb-roof:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 6px; }
      .dsb-roof svg { display: block; width: 100%; height: 100%; overflow: visible; }
      .dsb-cat-tail { transform-box: fill-box; transform-origin: right center; animation: dsb-tail 2.6s ease-in-out infinite; }
      .dsb-cat--white .dsb-cat-tail { animation-delay: .45s; }
      @keyframes dsb-tail { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(14deg); } }
      .dsb-cat-hop { transform-box: fill-box; transform-origin: center bottom; }
      .dsb-cat-hop.is-hopping {
        animation: dsb-hop var(--dsb-hop-duration, .8s) cubic-bezier(.3, 0, .3, 1) 1;
      }
      @keyframes dsb-hop {
        0%, 100% { transform: translateY(0) rotate(0deg); }
        22% { transform: translateY(var(--dsb-hop, -9px)) rotate(calc(var(--dsb-tilt, 6deg) * -1)); }
        42% { transform: translateY(0) rotate(0deg); }
        62% { transform: translateY(calc(var(--dsb-hop, -9px) * 0.5)) rotate(var(--dsb-tilt, 5deg)); }
        80% { transform: translateY(0) rotate(0deg); }
      }
      .dsb-vine { transform-box: fill-box; transform-origin: top center; animation: dsb-vine 4.2s ease-in-out infinite; }
      .dsb-vine + .dsb-vine { animation-delay: 1.6s; }
      @keyframes dsb-vine { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
      .dsb-dock {
        display: flex;
        align-items: center;
        height: 22px;
        max-width: 100%;
        overflow: hidden;
        background: transparent;
        white-space: nowrap;
      }
      .dsb-main {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 100%;
        min-width: 0;
        padding: 0 2px 0 8px;
        margin: 0;
        border: 0;
        border-radius: 999px 0 0 999px;
        background: transparent;
        color: inherit;
        cursor: pointer;
        white-space: nowrap;
        -webkit-app-region: no-drag;
      }
      .dsb-main:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
      .dsb-main:focus-visible, .dsb-iconbtn:focus-visible, .dsb-link:focus-visible, .dsb-retry:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: -2px;
      }
      .dsb-wallet { display: inline-flex; flex: none; color: var(--dsw-alias-label-secondary); }
      .dsb-main:hover .dsb-wallet { color: var(--dsw-alias-label-primary); }
      .dsb-metric { display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; white-space: nowrap; }
      .dsb-label { color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 500; }
      .dsb-value {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0;
      }
      .dsb-balance .dsb-value { color: var(--dsw-alias-state-business-primary); }
      .dsb-today .dsb-value { color: var(--dsw-alias-state-success-primary); }
      .dsb-month .dsb-value { color: var(--dsw-alias-state-done-primary); }
      .dsb-value.dsb-masked { color: var(--dsw-alias-label-secondary); }
      .dsb-masked { letter-spacing: 0.08em; }
      .dsb-sep { display: inline-block; flex: none; width: 1px; height: 12px; background: var(--dsw-alias-border-l2); opacity: 0.8; }
      .dsb-iconbtn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 22px;
        height: 22px;
        padding: 0;
        border: 0;
        border-radius: 999px;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        cursor: pointer;
        -webkit-app-region: no-drag;
      }
      .dsb-iconbtn:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
      .dsb-iconbtn:disabled { cursor: default; opacity: 0.55; }
      .dsb-eye { width: 22px; height: 22px; margin-right: 1px; }
      .dsb-iconbtn.dsb-eye--hidden { color: var(--dsw-alias-brand-primary); }
      .dsb-stale-dot {
        display: inline-block;
        flex: none;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--dsw-alias-state-warn-primary);
      }
      .dsb-pop {
        position: absolute;
        top: auto;
        bottom: 26px;
        right: 0;
        width: 328px;
        max-width: calc(100vw - 24px);
        max-height: calc(100vh - 58px);
        max-height: calc(100dvh - 58px);
        overflow-y: auto;
        padding: 14px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 16px;
        background: var(--dsw-alias-bg-overlay);
        color: var(--dsw-alias-label-primary);
        box-shadow: 0 18px 48px var(--dsw-alias-bg-mask-3);
        -webkit-app-region: no-drag;
        scrollbar-width: thin;
      }
      .dsb-pop:focus { outline: none; }
      .dsb-pop-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
      .dsb-pop-heading { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .dsb-pop-title { font-size: 13px; font-weight: 600; line-height: 1.35; }
      .dsb-pop-sub { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; font-variant-numeric: tabular-nums; }
      .dsb-pop-actions { display: flex; align-items: center; gap: 1px; flex: none; margin: -4px -4px 0 0; }
      .dsb-spin { animation: dsb-spin 0.9s linear infinite; }
      @keyframes dsb-spin { to { transform: rotate(360deg); } }
      .dsb-loading {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 26px 8px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .dsb-error, .dsb-stale {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 25%, transparent);
        border-radius: 10px;
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent);
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        line-height: 1.5;
      }
      .dsb-error { margin-top: 2px; }
      .dsb-stale {
        margin-bottom: 9px;
        border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent);
        font-size: 11.5px;
      }
      .dsb-error-text { min-width: 0; overflow-wrap: anywhere; }
      .dsb-retry {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        flex: none;
        padding: 4px 10px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-1);
        color: inherit;
        font-size: 11px;
        line-height: 1.4;
        cursor: pointer;
      }
      .dsb-retry:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, var(--dsw-alias-bg-layer-1)); }
      .dsb-retry:disabled { cursor: default; opacity: 0.55; }
      .dsb-balance-card {
        padding: 12px;
        margin-bottom: 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-2);
      }
      .dsb-balance-label { color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 500; line-height: 1.4; }
      .dsb-balance-number {
        margin-top: 2px;
        color: var(--dsw-alias-state-business-primary);
        font-size: 27px;
        font-weight: 600;
        line-height: 1.15;
        letter-spacing: -0.025em;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .dsb-balance-number.dsb-masked { color: var(--dsw-alias-label-secondary); }
      .dsb-balance-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 3px 12px;
        margin-top: 6px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11.5px;
        line-height: 1.4;
        font-variant-numeric: tabular-nums;
      }
      .dsb-usage-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; margin-bottom: 10px; }
      .dsb-usage-card {
        min-width: 0;
        padding: 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-2);
      }
      .dsb-usage-head { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; margin-bottom: 3px; }
      .dsb-usage-title { color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 600; line-height: 1.4; white-space: nowrap; }
      .dsb-usage-period { color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .dsb-usage-cost {
        margin-top: 3px;
        color: var(--dsw-alias-label-primary);
        font-size: 17px;
        font-weight: 600;
        line-height: 1.2;
        letter-spacing: -0.015em;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .dsb-usage-card--month .dsb-usage-cost { color: var(--dsw-alias-state-done-primary); }
      .dsb-usage-card--today .dsb-usage-cost { color: var(--dsw-alias-state-success-primary); }
      .dsb-usage-cost.dsb-masked { color: var(--dsw-alias-label-secondary); }
      .dsb-usage-cost-label { margin-top: 1px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; }
      .dsb-usage-facts {
        display: flex;
        flex-direction: column;
        gap: 1px;
        margin-top: 6px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        line-height: 1.45;
        font-variant-numeric: tabular-nums;
      }
      .dsb-note {
        margin-bottom: 10px;
        padding: 10px 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 1.5;
      }
      .dsb-total-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 2px 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 1.4;
      }
      .dsb-total-row strong { color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .dsb-foot {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--dsw-alias-border-l1);
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        line-height: 1.4;
      }
      .dsb-foot-row { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .dsb-links { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
      .dsb-link {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        border-radius: 4px;
        color: var(--dsw-alias-brand-primary);
        font-size: 12px;
        font-weight: 500;
        line-height: 1.4;
        text-decoration: none;
        cursor: pointer;
      }
      .dsb-link:hover { text-decoration: underline; }
      @media (max-width: 1160px) {
        .dsb-month, .dsb-sep-month { display: none; }
      }
      @media (max-width: 1040px) {
        .dsb-today, .dsb-sep-today { display: none; }
      }
      @media (max-width: 930px) {
        .dsb-root { display: none; }
      }
      @media (prefers-reduced-motion: reduce) {
        .dsb-spin { animation: none; }
        .dsb-cat-tail { animation: none; }
        .dsb-cat-hop.is-hopping { animation: none; }
        .dsb-vine { animation: none; }
        .dsb-main, .dsb-iconbtn, .dsb-link { transition: none; }
      }
    `;

    function readLang(locale) {
      try {
        const snapshot = locale.getSnapshot ? locale.getSnapshot() : locale.getLocale();
        const active = snapshot && typeof snapshot.active === 'string' ? snapshot.active : 'zh';
        return active.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
      } catch (error) {
        return 'zh';
      }
    }

    function readHidden() {
      try {
        return window.localStorage.getItem(HIDDEN_KEY) === '1';
      } catch (error) {
        return false;
      }
    }

    function writeHidden(hidden) {
      try {
        window.localStorage.setItem(HIDDEN_KEY, hidden ? '1' : '0');
      } catch (error) {
        // The toggle still works for this page view when storage is unavailable.
      }
    }

    function readRoofStyle() {
      try {
        const value = Number(window.localStorage.getItem(ROOF_KEY));
        return Number.isInteger(value) && value >= 0 && value < ROOF_STYLES.length ? value : 0;
      } catch (error) {
        return 0;
      }
    }

    function writeRoofStyle(index) {
      try {
        window.localStorage.setItem(ROOF_KEY, String(index));
      } catch (error) {
        // The roof still switches for this page view when storage is unavailable.
      }
    }

    function formatMoney(amount, currency, hidden) {
      if (hidden) return '••••';
      if (amount === null || amount === undefined) return '—';
      const value = Number(amount);
      if (!Number.isFinite(value)) return '—';
      const code = String(currency || 'CNY').toUpperCase();
      const symbol = code === 'USD' ? '$' : code === 'CNY' ? '¥' : code + ' ';
      const absolute = Math.abs(value);
      if (absolute > 0 && absolute < 0.01) return (value < 0 ? '-' : '') + '<' + symbol + '0.01';
      let text;
      try {
        text = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(absolute);
      } catch (error) {
        text = absolute.toFixed(2);
      }
      return (value < 0 ? '-' : '') + symbol + text;
    }

    function trimZero(text) {
      return text.replace(/\.0$/, '');
    }

    function formatCount(value, lang) {
      if (value === null || value === undefined) return '—';
      const number = Number(value);
      if (!Number.isFinite(number)) return '—';
      const absolute = Math.abs(number);
      try {
        if (lang === 'zh') {
          if (absolute >= 1e8) return trimZero((number / 1e8).toFixed(absolute >= 1e10 ? 0 : 1)) + '亿';
          if (absolute >= 1e4) return trimZero((number / 1e4).toFixed(absolute >= 1e6 ? 0 : 1)) + '万';
          return new Intl.NumberFormat('zh-CN').format(Math.round(number));
        }
        if (absolute >= 1e9) return trimZero((number / 1e9).toFixed(1)) + 'B';
        if (absolute >= 1e6) return trimZero((number / 1e6).toFixed(1)) + 'M';
        if (absolute >= 1e3) return trimZero((number / 1e3).toFixed(1)) + 'K';
        return new Intl.NumberFormat('en-US').format(Math.round(number));
      } catch (error) {
        return String(Math.round(number));
      }
    }

    function formatTime(iso, lang) {
      const date = new Date(iso);
      if (!Number.isFinite(date.getTime())) return '—';
      try {
        return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', {
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
        }).format(date);
      } catch (error) {
        return date.toLocaleTimeString();
      }
    }

    function formatMonth(monthKey, lang) {
      const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ''));
      if (!match) return monthKey || '';
      const year = Number(match[1]);
      const month = Number(match[2]);
      if (lang === 'zh') return year + '年' + month + '月';
      try {
        return new Intl.DateTimeFormat('en-US', {
          month: 'short', year: 'numeric', timeZone: 'UTC',
        }).format(new Date(Date.UTC(year, month - 1, 1)));
      } catch (error) {
        return match[0];
      }
    }

    function WalletIcon(props) {
      return h('svg', {
        width: props.size || 15, height: props.size || 15, viewBox: '0 0 24 24',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
      },
        h('rect', { x: 3, y: 6, width: 18, height: 13, rx: 3.5 }),
        h('path', { d: 'M3 10h18' }),
        h('circle', { cx: 17, cy: 14.5, r: 1.05, fill: 'currentColor', stroke: 'none' })
      );
    }

    function EyeIcon(props) {
      return h('svg', {
        width: props.size || 15, height: props.size || 15, viewBox: '0 0 24 24',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
        className: props.className,
      },
        h('path', { d: 'M2.6 12S6.1 5.6 12 5.6 21.4 12 21.4 12 17.9 18.4 12 18.4 2.6 12 2.6 12Z' }),
        h('circle', { cx: 12, cy: 12, r: 3.1 })
      );
    }

    function EyeOffIcon(props) {
      return h('svg', {
        width: props.size || 15, height: props.size || 15, viewBox: '0 0 24 24',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
        className: props.className,
      },
        h('path', { d: 'M3.2 3.2 20.8 20.8' }),
        h('path', { d: 'M10.2 6.1A10.8 10.8 0 0 1 12 5.9c5.9 0 9.4 6.1 9.4 6.1a17.4 17.4 0 0 1-2.5 3.3' }),
        h('path', { d: 'M6.4 7A17.6 17.6 0 0 0 2.6 12s3.5 6.1 9.4 6.1c1.3 0 2.5-.3 3.6-.7' }),
        h('path', { d: 'M9.9 9.9a3 3 0 0 0 4.2 4.2' })
      );
    }

    function RefreshIcon(props) {
      return h('svg', {
        width: props.size || 15, height: props.size || 15, viewBox: '0 0 24 24',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
        className: props.className,
      },
        h('path', { d: 'M20 11.2a8 8 0 0 0-14.3-4.1L4 8.8' }),
        h('path', { d: 'M4 4.5v4.3h4.3' }),
        h('path', { d: 'M4 12.8a8 8 0 0 0 14.3 4.1L20 15.2' }),
        h('path', { d: 'M20 19.5v-4.3h-4.3' })
      );
    }

    function CloseIcon(props) {
      return h('svg', {
        width: props.size || 15, height: props.size || 15, viewBox: '0 0 24 24',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.9,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
        className: props.className,
      },
        h('path', { d: 'M6 6 18 18M18 6 6 18' })
      );
    }

    function IconButton(props) {
      const buttonProps = {
        type: 'button',
        className: 'dsb-iconbtn' + (props.className ? ' ' + props.className : ''),
        onClick: props.onClick,
        title: props.label,
        'aria-label': props.label,
        disabled: props.disabled,
      };
      if (props.busy) buttonProps['aria-busy'] = true;
      return h('button', buttonProps, h(props.icon, { size: props.size || 15, className: props.iconClass }));
    }

    /** One lounging cat drawn as a small SVG silhouette with a swishing tail. */
    /** The cat silhouette without any animation, so the hop can wrap it. */
    function CatFigure(props) {
      const color = props.color;
      return h(React.Fragment, null,
        // tail
        h('path', {
          className: 'dsb-cat-tail',
          d: 'M12 13 C18 13 19 6 16 4 C14 3 13 5 14 6',
          fill: 'none', stroke: color, strokeWidth: 2.6, strokeLinecap: 'round',
        }),
        // body
        h('ellipse', { cx: 8.5, cy: 12, rx: 6.4, ry: 5.4, fill: color }),
        props.belly ? h('ellipse', { cx: 8.5, cy: 12.4, rx: 3.2, ry: 3.1, fill: props.belly }) : null,
        // head
        h('circle', { cx: 8.5, cy: 5.2, r: 4.6, fill: color }),
        // ears
        h('path', { d: 'M4.6 3.2 L3.6 -1.2 L7.6 1.4 Z', fill: color }),
        h('path', { d: 'M12.4 3.2 L13.4 -1.2 L9.4 1.4 Z', fill: color }),
        // eyes
        h('circle', { cx: 6.9, cy: 5.3, r: 0.8, fill: props.eye }),
        h('circle', { cx: 10.1, cy: 5.3, r: 0.8, fill: props.eye }),
        // little nose
        h('circle', { cx: 8.5, cy: 6.9, r: 0.55, fill: props.nose })
      );
    }

    /**
     * One lively cat. Its own timer schedules a hop at a random interval,
     * with a random height, tilt and duration; keying the inner group restarts
     * the CSS hop animation for each leap.
     */
    function LivelyCat(props) {
      const [jump, setJump] = React.useState(null);

      React.useEffect(function () {
        let timer = null;
        let cancelled = false;
        const reduced = typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) return undefined;

        function schedule(delay) {
          if (cancelled) return;
          timer = window.setTimeout(function () {
            if (cancelled) return;
            const duration = 0.58 + Math.random() * 0.5;
            const height = 7 + Math.random() * 10;
            const tilt = 4 + Math.random() * 5;
            setJump({
              id: Date.now() + Math.random(),
              duration: duration,
              height: height,
              tilt: tilt,
            });
            schedule((duration + 0.8 + Math.random() * 2.8) * 1000);
          }, delay);
        }

        schedule(350 + Math.random() * 2200);
        return function () {
          cancelled = true;
          if (timer !== null) window.clearTimeout(timer);
        };
      }, []);

      const style = jump ? {
        '--dsb-hop': '-' + jump.height.toFixed(1) + 'px',
        '--dsb-tilt': jump.tilt.toFixed(1) + 'deg',
        '--dsb-hop-duration': jump.duration.toFixed(2) + 's',
      } : undefined;
      return h('g', {
        className: 'dsb-cat ' + (props.white ? 'dsb-cat--white' : 'dsb-cat--black'),
        transform: 'translate(' + props.x + ',' + props.y + ') scale(' + (props.scale || 1) + ')',
      },
        h('g', {
          key: jump ? jump.id : 'rest',
          className: 'dsb-cat-hop' + (jump ? ' is-hopping' : ''),
          style: style,
        }, h(CatFigure, {
          color: props.color,
          eye: props.eye,
          nose: props.nose,
          belly: props.belly,
        }))
      );
    }

    /** A trailing vine sprig with leaves and a small flower. */
    function VineSprig(props) {
      const s = props.s;
      const mirror = props.mirror ? -1 : 1;
      const x = props.x;
      const y = props.y;
      const leaves = [];
      const offsets = [
        [4, 6, -34], [-2, 13, 28], [6, 20, -22], [1, 27, 34],
      ];
      for (let i = 0; i < offsets.length; i++) {
        const o = offsets[i];
        leaves.push(h('ellipse', {
          key: 'leaf' + i,
          cx: x + o[0] * mirror,
          cy: y + o[1],
          rx: 4.4, ry: 2.5,
          transform: 'rotate(' + (o[2] * mirror) + ' ' + (x + o[0] * mirror) + ' ' + (y + o[1]) + ')',
          fill: i % 2 === 0 ? s.leaf : s.leafLight,
        }));
      }
      return h('g', { className: 'dsb-vine' },
        h('path', {
          d: 'M ' + x + ' ' + y
            + ' C ' + (x + 8 * mirror) + ' ' + (y + 8)
            + ' ' + (x - 4 * mirror) + ' ' + (y + 18)
            + ' ' + (x + 5 * mirror) + ' ' + (y + 30),
          fill: 'none', stroke: s.vine, strokeWidth: 1.7, strokeLinecap: 'round',
        }),
        leaves,
        h('circle', { cx: x + 5 * mirror, cy: y + 31, r: 2, fill: s.flower })
      );
    }

    /** Clickable grey-brick / dark-tile roof with vines and two lively cats. */
    function Roof(props) {
      const s = props.style;
      const label = props.t('roof.title') + ' · ' + s.name[props.lang];
      const tiles = [];
      const eaves = [];
      for (let i = 0; i < 11; i++) {
        const x = 2 + i * 22;
        tiles.push(h('path', {
          key: 'tile' + i,
          d: 'M ' + x + ' 26 L ' + x + ' 21 Q ' + x + ' 15 ' + (x + 11) + ' 15 Q ' + (x + 22) + ' 15 ' + (x + 22) + ' 21 L ' + (x + 22) + ' 26 Z',
          fill: i % 2 === 0 ? s.tile : s.tileDark,
        }));
        tiles.push(h('path', {
          key: 'shine' + i,
          d: 'M ' + (x + 4) + ' 21 Q ' + (x + 5) + ' 17 ' + (x + 9) + ' 17',
          fill: 'none', stroke: s.tileLight, strokeWidth: 1.3, strokeLinecap: 'round', opacity: 0.8,
        }));
        eaves.push(h('circle', {
          key: 'eave' + i, cx: x + 11, cy: 28.5, r: 3, fill: i % 2 === 0 ? s.brick : s.brickDark,
        }));
      }
      return h('button', {
        type: 'button',
        className: 'dsb-roof',
        onClick: props.onClick,
        title: label,
        'aria-label': label,
      },
        h('svg', {
          viewBox: '0 -12 240 50', width: 240, height: 40,
          preserveAspectRatio: 'xMidYMax meet', 'aria-hidden': true, focusable: 'false',
        },
          // grey brick course under the eave
          h('path', { d: 'M8 29 L232 29 L228 36 L12 36 Z', fill: s.brick }),
          h('path', { d: 'M12 33 L228 33', stroke: s.brickDark, strokeWidth: 1, opacity: 0.6 }),
          // roof tiles
          tiles,
          // drip tiles along the eave
          eaves,
          // grey tiles ridge
          h('path', { d: 'M4 15 L236 15', stroke: s.tileDark, strokeWidth: 2, 'aria-hidden': true }),
          // green vines hanging at both ends
          h(VineSprig, { s: s, x: 18, y: 16, mirror: false }),
          h(VineSprig, { s: s, x: 222, y: 16, mirror: true }),
          // one black cat and one white cat hopping on the tiles
          h(LivelyCat, Object.assign({ x: 48, y: 2, white: false }, ROOF_CATS[0])),
          h(LivelyCat, Object.assign({ x: 156, y: 0, white: true }, ROOF_CATS[1]))
        )
      );
    }

    function UsageCard(props) {
      const t = props.t;
      const hidden = props.hidden;
      const metric = props.metric === 'today' || props.metric === 'month' ? ' dsb-usage-card--' + props.metric : '';
      return h('div', { className: 'dsb-usage-card' + metric },
        h('div', { className: 'dsb-usage-head' },
          h('span', { className: 'dsb-usage-title' }, props.title),
          props.period ? h('span', { className: 'dsb-usage-period' }, props.period) : null
        ),
        h('div', { className: 'dsb-usage-cost' + (hidden ? ' dsb-masked' : '') }, formatMoney(props.cost, props.currency, hidden)),
        h('div', { className: 'dsb-usage-cost-label' }, t('usage.cost')),
        h('div', { className: 'dsb-usage-facts' },
          h('span', null, t('usage.tokens') + ' ' + formatCount(props.tokens, props.lang)),
          h('span', null, t('usage.requests') + ' ' + formatCount(props.requests, props.lang))
        )
      );
    }

    function BalanceWidget(props) {
      const locale = props.locale;
      const t = props.t;
      const [lang, setLang] = React.useState(function () { return readLang(locale); });
      const [hidden, setHidden] = React.useState(readHidden);
      const [roofStyle, setRoofStyle] = React.useState(readRoofStyle);
      const [open, setOpen] = React.useState(false);
      const [snapshot, setSnapshot] = React.useState({ data: null, error: null, loading: true, refreshing: false, stale: false });
      const rootRef = React.useRef(null);
      const triggerRef = React.useRef(null);
      const popoverRef = React.useRef(null);
      const mountedRef = React.useRef(true);
      const requestRef = React.useRef(null);
      const lastAttemptRef = React.useRef(0);

      React.useEffect(function () {
        return locale.subscribe(function () {
          setLang(readLang(locale));
        });
      }, [locale]);

      const refresh = React.useCallback(function (force) {
        if (requestRef.current) return requestRef.current.promise;
        lastAttemptRef.current = Date.now();
        setSnapshot(function (previous) {
          return {
            data: previous.data,
            error: previous.error,
            loading: previous.data === null,
            refreshing: true,
            stale: previous.stale,
          };
        });
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        let timedOut = false;
        const timeoutId = controller
          ? window.setTimeout(function () { timedOut = true; controller.abort(); }, 20000)
          : null;
        const handle = { controller: controller, promise: null };
        const url = STATUS_URL + (force ? '?refresh=1' : '');
        const promise = window.fetch(url, {
          method: 'GET',
          cache: 'no-store',
          credentials: 'same-origin',
          signal: controller ? controller.signal : undefined,
        }).then(function (response) {
          return response.json().catch(function () { return null; }).then(function (body) {
            return { response: response, body: body };
          });
        }).then(function (result) {
          const body = result.body;
          if (!body || typeof body !== 'object') {
            const error = new Error('invalid response');
            // A WebServer 401/403 without a status payload means this local route
            // was not admitted, not that the DeepSeek account itself expired.
            error.code = 'local';
            throw error;
          }
          if (!result.response.ok || body.ok !== true) {
            const error = new Error('request failed');
            error.code = body.error && typeof body.error.code === 'string'
              ? body.error.code
              : 'local';
            throw error;
          }
          if (!mountedRef.current) return;
          setSnapshot({ data: body, error: null, loading: false, refreshing: false, stale: false });
        }).catch(function (error) {
          if (error && error.name === 'AbortError' && !timedOut) return;
          if (!mountedRef.current) return;
          const code = timedOut
            ? 'timeout'
            : error && typeof error.code === 'string' ? error.code : 'local';
          setSnapshot(function (previous) {
            if (previous.data) {
              return { data: previous.data, error: code, loading: false, refreshing: false, stale: true };
            }
            return { data: null, error: code, loading: false, refreshing: false, stale: false };
          });
        }).then(function () {
          if (timeoutId !== null) window.clearTimeout(timeoutId);
          if (requestRef.current === handle) requestRef.current = null;
        });
        handle.promise = promise;
        requestRef.current = handle;
        return promise;
      }, []);

      React.useEffect(function () {
        mountedRef.current = true;
        refresh(true);
        const timer = window.setInterval(function () {
          if (document.visibilityState === 'visible' && Date.now() - lastAttemptRef.current >= REFRESH_MS) {
            refresh(false);
          }
        }, REFRESH_MS);
        const onVisible = function () {
          if (document.visibilityState === 'visible' && Date.now() - lastAttemptRef.current >= REFRESH_MS) {
            refresh(false);
          }
        };
        const onFocus = function () {
          if (Date.now() - lastAttemptRef.current >= REFRESH_MS) refresh(false);
        };
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onFocus);
        return function () {
          window.clearInterval(timer);
          document.removeEventListener('visibilitychange', onVisible);
          window.removeEventListener('focus', onFocus);
        };
      }, [refresh]);

      React.useEffect(function () {
        mountedRef.current = true;
        return function () {
          mountedRef.current = false;
          const handle = requestRef.current;
          requestRef.current = null;
          if (handle && handle.controller) handle.controller.abort();
        };
      }, []);

      React.useEffect(function () {
        if (!open) return undefined;
        const dialog = popoverRef.current;
        if (dialog) {
          try {
            dialog.focus({ preventScroll: true });
          } catch (error) {
            dialog.focus();
          }
        }
        const onPointerDown = function (event) {
          const root = rootRef.current;
          if (root && event.target instanceof Node && !root.contains(event.target)) setOpen(false);
        };
        const onKeyDown = function (event) {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          if (triggerRef.current) triggerRef.current.focus();
        };
        document.addEventListener('pointerdown', onPointerDown, true);
        document.addEventListener('keydown', onKeyDown, true);
        return function () {
          document.removeEventListener('pointerdown', onPointerDown, true);
          document.removeEventListener('keydown', onKeyDown, true);
        };
      }, [open]);

      function toggleHidden() {
        setHidden(function (previous) {
          const next = !previous;
          writeHidden(next);
          return next;
        });
      }

      function cycleRoof() {
        setRoofStyle(function (previous) {
          const next = (previous + 1) % ROOF_STYLES.length;
          writeRoofStyle(next);
          return next;
        });
      }

      function toggleOpen() {
        const next = !open;
        setOpen(next);
        if (next && Date.now() - lastAttemptRef.current >= REFRESH_MS) refresh(false);
      }

      function closePopover() {
        setOpen(false);
        if (triggerRef.current) triggerRef.current.focus();
      }

      function errorMessage(code) {
        const key = ERROR_CODES[code] ? 'error.' + code : 'error.unknown';
        const message = t(key);
        return message === key ? t('error.unknown') : message;
      }

      function usageMessage(data) {
        const code = data.usageError;
        if (!code) return t('usage.unavailable');
        if (code === 'no-account') return data.source === 'api-key' ? t('usage.keyOnly') : t('usage.signIn');
        return errorMessage(code);
      }

      function isHTTPLink(value) {
        return typeof value === 'string' && /^https?:\/\//i.test(value);
      }

      const data = snapshot.data;
      const balance = data && data.balance ? data.balance : null;
      const spend = data && data.spend ? data.spend : null;
      const usage = data && data.usage ? data.usage : null;
      const balanceCurrency = balance && balance.currency ? balance.currency : 'CNY';
      const spendCurrency = spend && spend.currency ? spend.currency : balanceCurrency;
      const balanceText = balance
        ? formatMoney(balance.total, balanceCurrency, hidden)
        : snapshot.loading ? '…' : '—';
      const todayText = spend && spend.today !== null && spend.today !== undefined
        ? formatMoney(spend.today, spendCurrency, hidden)
        : snapshot.loading ? '…' : '—';
      const monthText = spend && spend.month !== null && spend.month !== undefined
        ? formatMoney(spend.month, spendCurrency, hidden)
        : snapshot.loading ? '…' : '—';

      const eyeLabel = hidden ? t('eye.show') : t('eye.hide');
      const eyeButton = h(IconButton, {
        icon: hidden ? EyeOffIcon : EyeIcon,
        label: eyeLabel,
        className: hidden ? 'dsb-eye--hidden' : '',
        onClick: toggleHidden,
      });

      let popover = null;
      if (open) {
        let content = null;
        if (!data && snapshot.loading && !snapshot.error) {
          content = h('div', { className: 'dsb-loading', role: 'status' },
            h(RefreshIcon, { size: 15, className: 'dsb-spin' }),
            h('span', null, t('pop.loading'))
          );
        } else if (!data) {
          content = h('div', { className: 'dsb-error', role: 'alert' },
            h('span', { className: 'dsb-error-text' }, errorMessage(snapshot.error)),
            h('button', {
              type: 'button', className: 'dsb-retry', disabled: snapshot.refreshing,
              onClick: function () { refresh(true); },
            },
              snapshot.refreshing ? h(RefreshIcon, { size: 12, className: 'dsb-spin' }) : null,
              h('span', null, t('pop.retry'))
            )
          );
        } else {
          const bonus = balance && Number(balance.bonus) > 0 ? balance.bonus : 0;
          const bonusText = formatMoney(balance ? balance.bonus : 0, balanceCurrency, hidden);
          const totalText = formatMoney(balance ? balance.total : 0, balanceCurrency, hidden);
          const nodes = [];
          if (snapshot.error) {
            nodes.push(h('div', { className: 'dsb-stale', role: 'status', key: 'stale' },
              h('span', { className: 'dsb-error-text' }, t('pop.stale') + ' · ' + errorMessage(snapshot.error)),
              h('button', {
                type: 'button', className: 'dsb-retry', disabled: snapshot.refreshing,
                onClick: function () { refresh(true); },
              },
                snapshot.refreshing ? h(RefreshIcon, { size: 12, className: 'dsb-spin' }) : null,
                h('span', null, t('pop.retry'))
              )
            ));
          }
          nodes.push(h('div', { className: 'dsb-balance-card', key: 'balance' },
            h('div', { className: 'dsb-balance-label' }, t('balance.recharge')),
            h('div', { className: 'dsb-balance-number' + (hidden ? ' dsb-masked' : '') },
              formatMoney(balance ? balance.toppedUp : null, balanceCurrency, hidden)
            ),
            bonus > 0
              ? h('div', { className: 'dsb-balance-meta' },
                  h('span', null, t('balance.bonus') + ' ' + bonusText),
                  h('span', null, t('balance.total') + ' ' + totalText)
                )
              : null
          ));
          if (usage) {
            nodes.push(h('div', { className: 'dsb-usage-grid', key: 'usage' },
              h(UsageCard, {
                key: 'month',
                metric: 'month',
                title: t('usage.month'),
                period: formatMonth(data.month, lang),
                cost: spend ? spend.month : null,
                currency: spendCurrency,
                tokens: usage.month.tokens,
                requests: usage.month.requests,
                hidden: hidden,
                lang: lang,
                t: t,
              }),
              h(UsageCard, {
                key: 'today',
                metric: 'today',
                title: t('usage.today'),
                period: '',
                cost: spend ? spend.today : null,
                currency: spendCurrency,
                tokens: usage.today.tokens,
                requests: usage.today.requests,
                hidden: hidden,
                lang: lang,
                t: t,
              })
            ));
          } else {
            nodes.push(h('div', { className: 'dsb-note', key: 'usage-note' }, usageMessage(data)));
          }
          if (spend && spend.total !== null && spend.total !== undefined) {
            nodes.push(h('div', { className: 'dsb-total-row', key: 'total' },
              h('span', null, t('spend.total')),
              h('strong', { className: hidden ? 'dsb-masked' : '' }, formatMoney(spend.total, spendCurrency, hidden))
            ));
          }
          const links = data.links || {};
          const hasLinks = isHTTPLink(links.usage) || isHTTPLink(links.topUp);
          nodes.push(h('div', { className: 'dsb-foot', key: 'foot' },
            h('div', { className: 'dsb-foot-row' },
              h('span', null, t('pop.auto'))
            ),
            hasLinks
              ? h('div', { className: 'dsb-links' },
                  isHTTPLink(links.usage)
                    ? h('a', {
                        className: 'dsb-link', href: links.usage, target: '_blank', rel: 'noopener noreferrer',
                      }, t('link.usage'), h('span', { 'aria-hidden': true }, '↗'))
                    : null,
                  isHTTPLink(links.topUp)
                    ? h('a', {
                        className: 'dsb-link', href: links.topUp, target: '_blank', rel: 'noopener noreferrer',
                      }, t('link.topUp'), h('span', { 'aria-hidden': true }, '↗'))
                    : null
                )
              : null
          ));
          content = h(React.Fragment, null, nodes);
        }

        popover = h('div', {
          className: 'dsb-pop',
          id: 'dsb-popover',
          role: 'dialog',
          'aria-label': t('pop.title'),
          tabIndex: -1,
          ref: popoverRef,
          onClick: function (event) { event.stopPropagation(); },
        },
          h('div', { className: 'dsb-pop-head' },
            h('div', { className: 'dsb-pop-heading' },
              h('span', { className: 'dsb-pop-title' }, t('pop.title')),
              h('span', { className: 'dsb-pop-sub', role: 'status', 'aria-live': 'polite' },
                snapshot.refreshing
                  ? t('refreshing')
                  : data
                    ? t('pop.updated') + ' ' + formatTime(data.updatedAt, lang)
                    : ''
              )
            ),
            h('div', { className: 'dsb-pop-actions' },
              eyeButton,
              h(IconButton, {
                icon: RefreshIcon,
                label: t('refresh'),
                disabled: snapshot.refreshing,
                busy: snapshot.refreshing,
                iconClass: snapshot.refreshing ? 'dsb-spin' : '',
                onClick: function () { refresh(true); },
              }),
              h(IconButton, {
                icon: CloseIcon,
                label: t('close'),
                onClick: closePopover,
              })
            )
          ),
          content
        );
      }

      return h('div', { className: 'dsb-root', ref: rootRef },
        h('style', null, CSS),
        h(Roof, { style: ROOF_STYLES[roofStyle], onClick: cycleRoof, t: t, lang: lang }),
        h('div', { className: 'dsb-dock' },
          h('button', {
            type: 'button',
            className: 'dsb-main',
            ref: triggerRef,
            onClick: toggleOpen,
            'aria-haspopup': 'dialog',
            'aria-expanded': open,
            'aria-controls': open ? 'dsb-popover' : undefined,
            title: snapshot.stale && snapshot.error
              ? t('bar.hint') + ' · ' + t('pop.stale')
              : t('bar.hint'),
          },
            h('span', { className: 'dsb-wallet' }, h(WalletIcon, { size: 14 })),
            snapshot.stale && snapshot.error
              ? h('span', {
                  className: 'dsb-stale-dot',
                  title: errorMessage(snapshot.error),
                  'aria-hidden': true,
                })
              : null,
            h('span', { className: 'dsb-metric dsb-balance' },
              h('span', { className: 'dsb-label' }, t('bar.balance')),
              h('span', { className: 'dsb-value' + (hidden && balance ? ' dsb-masked' : '') }, balanceText)
            ),
            h('span', { className: 'dsb-sep dsb-sep-today', 'aria-hidden': true }),
            h('span', { className: 'dsb-metric dsb-today' },
              h('span', { className: 'dsb-label' }, t('bar.today')),
              h('span', { className: 'dsb-value' + (hidden && spend && spend.today !== null ? ' dsb-masked' : '') }, todayText)
            ),
            h('span', { className: 'dsb-sep dsb-sep-month', 'aria-hidden': true }),
            h('span', { className: 'dsb-metric dsb-month' },
              h('span', { className: 'dsb-label' }, t('bar.month')),
              h('span', { className: 'dsb-value' + (hidden && spend && spend.month !== null ? ' dsb-masked' : '') }, monthText)
            )
          ),
          h('button', {
            type: 'button',
            className: 'dsb-iconbtn dsb-eye' + (hidden ? ' dsb-eye--hidden' : ''),
            onClick: toggleHidden,
            title: eyeLabel,
            'aria-label': eyeLabel,
          }, h(hidden ? EyeOffIcon : EyeIcon, { size: 15 }))
        ),
        popover
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const locale = ctx.locale;
        ctx.effect(function () {
          const removeZh = locale.register(NS, 'zh', ZH);
          const removeEn = locale.register(NS, 'en', EN);
          return function () {
            removeZh();
            removeEn();
          };
        });
        const t = locale.bind(NS);
        ctx.slots.inject('shell.overlay', function () {
          return ctx.slots.register({
            name: 'shell.overlay',
            id: 'mswangzi-deepseek-balance',
            order: 6,
            label: function () { return t('app.title'); },
          }, function (slotProps) {
            return h(BalanceWidget, Object.assign({}, slotProps, { locale: locale, t: t }));
          });
        });
      },
    };
  },
});
