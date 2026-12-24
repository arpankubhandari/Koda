// TV shell, focus navigation, and MusicKit adapter
(function () {
  'use strict';
  if (window.__mtvApp) try { window.__mtvApp.destroy(); } catch (e) { console.log('mtv destroy', e); }

  const native = window.MusicTvBridge || { mode() {}, exit() {}, keyboard() {} };
  const T = window.__mtvApp = { screens: {}, native };
  const listeners = [];

  const readPref = (k, fallback) => {
    try { const v = localStorage.getItem(k); return v == null ? fallback : v; } catch (e) { return fallback; }
  };
  const writePref = (k, v) => {
    try { localStorage.setItem(k, String(v)); } catch (e) {}
  };

  const I18N = window.__mtvI18n || { LANGS: [['en', 'English']], en: {} };
  const known = (l) => l === 'en' || !!I18N[l];
  function systemLang() {
    const nl = String(navigator.language || '').toLowerCase(), l = nl.split(/[-_]/)[0];
    if (l === 'zh') return !/hant|-tw|-hk|-mo/.test(nl) && known('zh') ? 'zh' : 'en';
    return known(l) ? l : 'en';
  }
  let lang = readPref('mtv.lang', '');
  if (!known(lang)) lang = '';
  try { native.lang && native.lang(lang); } catch (e) {}
  if (!lang) lang = systemLang();
  T.lang = lang;
  T.LANGS = I18N.LANGS.filter(([id]) => known(id));
  T.t = (key, ...args) => {
    const table = I18N[lang] || {};
    let out = lang === 'en' ? key : (table[key] != null ? table[key] : key);
    for (const a of args) out = out.replace('%s', a);
    return out;
  };
  T.setLang = (l) => {
    writePref('mtv.lang', l);
    try { native.lang && native.lang(l); } catch (e) {}
    if (native.reload) native.reload(); else location.reload();
  };

  let theme = readPref('mtv.theme', 'dark') === 'light' ? 'light' : 'dark';
  T.theme = () => theme;
  T.setTheme = (m) => {
    theme = m === 'light' ? 'light' : 'dark';
    writePref('mtv.theme', theme);
    if (host) host.classList.toggle('light', theme === 'light');
  };

  T.quality = () => (readPref('mtv.quality', 'high') === 'standard' ? 'standard' : 'high');
  T.applyQuality = (mk) => {
    mk = mk || T.mk();
    if (!mk) return;
    const q = T.quality();
    const PB = window.MusicKit && window.MusicKit.PlaybackBitrate;
    mk.bitrate = PB ? (q === 'standard' ? PB.STANDARD : PB.HIGH) : (q === 'standard' ? 64 : 256);
  };
  T.setQuality = (q) => {
    writePref('mtv.quality', q === 'standard' ? 'standard' : 'high');
    T.applyQuality();
  };
  T.qualityBadge = () => (T.quality() === 'standard' ? 'Standard (64 kbps AAC)' : 'High (256 kbps AAC)');

  T.autoplay = () => readPref('mtv.autoplay', '1') !== '0';
  T.applyAutoplay = (mk) => {
    mk = mk || T.mk();
    if (mk) mk.autoplayEnabled = T.autoplay();
  };
  T.setAutoplay = (on) => {
    writePref('mtv.autoplay', on ? '1' : '0');
    T.applyAutoplay();
  };

  T.bgPlay = () => readPref('mtv.bgPlay', '0') === '1';
  T.setBgPlay = (on) => {
    writePref('mtv.bgPlay', on ? '1' : '0');
    try { native.bgPlay && native.bgPlay(!!on); } catch (e) {}
  };

  // DOM helpers

  function h(tag, a, ...kids) {
    const e = document.createElement(tag);
    if (typeof a === 'string') e.className = a;
    else if (a) for (const k in a) {
      const v = a[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e['_' + k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
    return e;
  }
  T.h = h;

  T.img = (url, cls) => {
    if (!url) return h('div', (cls || '') + ' noart', T.icon('note'));
    const img = h('img', { class: cls, src: url, loading: 'lazy', decoding: 'async', alt: '' });
    img.addEventListener('error', () => {
      if (img.parentNode) img.replaceWith(h('div', (cls || '') + ' noart', T.icon('note')));
    }, { once: true });
    return img;
  };

  T.art = (a, px, py) => {
    const raw = typeof a === 'string' ? a : (a && a.url);
    if (!raw) return '';
    return raw.replace(/\{w\}/g, Math.round(px)).replace(/\{h\}/g, Math.round(py || px))
      .replace(/\{c\}/g, 'bb').replace(/\{f\}/g, 'jpg');
  };
  T.color = (a) => a && a.bgColor ? '#' + a.bgColor : '#1c1c1e';

  T.title = (x) => {
    const a = x && x.attributes || {};
    const t = a.name != null ? a.name : a.title;
    return typeof t === 'object' && t ? (t.stringForDisplay || '') : (t || '');
  };
  T.notes = (a) => {
    const n = a && (a.editorialNotes || a.description);
    return !n ? '' : typeof n === 'string' ? n : (n.short || n.standard || '');
  };
  T.plain = (s) => String(s || '').replace(/<[^>]*>/g, '');
  T.dur = (ms) => {
    const s = Math.round((ms || 0) / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  // icons

  const OWN = {
    play: 'M7.5 4.8c0-.8.9-1.3 1.6-.9l11.2 6.7c.7.4.7 1.4 0 1.8L9.1 19.1c-.7.4-1.6-.1-1.6-.9V4.8z',
    pause: 'M7 5a1.5 1.5 0 0 1 3 0v14a1.5 1.5 0 0 1-3 0V5zm7 0a1.5 1.5 0 0 1 3 0v14a1.5 1.5 0 0 1-3 0V5z',
    next: 'M4 6.5v11l7.5-5.5L4 6.5zm8.5 0v11L20 12l-7.5-5.5z',
    prev: 'M20 6.5v11L12.5 12 20 6.5zm-8.5 0v11L4 12l7.5-5.5z',
    shuffle: 'M16.3 4.2l3.8 3.3-3.8 3.3V8.6h-1.8c-1.1 0-2 .6-2.8 1.7l-2.5 3.6C8.1 15.6 6.7 16.5 4.8 16.5H3.5a1 1 0 1 1 0-2h1.3c1.2 0 2-.5 2.8-1.7l2.5-3.6c1.1-1.7 2.5-2.6 4.4-2.6h1.8V4.2zm0 9.8l3.8 3.3-3.8 3.3v-2.2h-1.8c-1.8 0-3.1-.8-4.2-2.3l1.2-1.7c.8 1.1 1.7 2 3 2h1.8V14zM4.8 7.5c1.6 0 2.9.7 3.9 2l-1.2 1.7c-.7-1-1.5-1.7-2.7-1.7H3.5a1 1 0 1 1 0-2h1.3z',
    repeat: 'M17 4.2l3.8 3.3L17 10.8V8.5H7.2c-1.2 0-2.2 1-2.2 2.2v1.8a1 1 0 1 1-2 0v-1.8A4.2 4.2 0 0 1 7.2 6.5H17V4.2zM7 19.8l-3.8-3.3L7 13.2v2.3h9.8c1.2 0 2.2-1 2.2-2.2v-1.8a1 1 0 1 1 2 0v1.8a4.2 4.2 0 0 1-4.2 4.2H7v2.3z',
    repeat1: 'M17 4.2l3.8 3.3L17 10.8V8.5H7.2c-1.2 0-2.2 1-2.2 2.2v1.8a1 1 0 1 1-2 0v-1.8A4.2 4.2 0 0 1 7.2 6.5H17V4.2zM7 19.8l-3.8-3.3L7 13.2v2.3h9.8c1.2 0 2.2-1 2.2-2.2v-1.8a1 1 0 1 1 2 0v1.8a4.2 4.2 0 0 1-4.2 4.2H7v2.3zM12.7 9.2v5.6h-1.3v-4.2l-1 .7v-1.2l1.2-.9h1.1z',
    favorite: 'M12 20.4l-1.4-1.3C5.4 14.4 2 11.3 2 7.5 2 4.4 4.4 2 7.5 2c1.7 0 3.4.8 4.5 2.1C13.1 2.8 14.8 2 16.5 2 19.6 2 22 4.4 22 7.5c0 3.8-3.4 6.9-8.6 11.6L12 20.4z',
    heartOutline: 'M16.5 3.5c-1.6 0-3.1.9-3.9 2.3a.7.7 0 0 1-1.2 0A4.5 4.5 0 0 0 7.5 3.5 4 4 0 0 0 3.5 7.5c0 3.2 2.9 6 7.8 10.4l.7.6.7-.6c4.9-4.4 7.8-7.2 7.8-10.4a4 4 0 0 0-4-4zm0-1.5A5.5 5.5 0 0 1 22 7.5c0 3.8-3.4 6.9-8.6 11.6L12 20.4l-1.4-1.3C5.4 14.4 2 11.3 2 7.5A5.5 5.5 0 0 1 7.5 2c1.7 0 3.4.8 4.5 2.1C13.1 2.8 14.8 2 16.5 2z',
    lyrics: 'M5 4h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H9.8L5.4 22c-.7.5-1.6 0-1.6-.9V19A3 3 0 0 1 2 16V7a3 3 0 0 1 3-3zm3.6 5.5c-.8 0-1.4.6-1.4 1.4s.6 1.4 1.4 1.4c.1 0 .2 0 .3-.1-.1.8-.5 1.4-1.2 1.8a.7.7 0 1 0 .7 1.2c1.4-.8 2.1-2.1 2.1-3.8 0-1.1-.8-1.9-1.9-1.9zm5.4 0c-.8 0-1.4.6-1.4 1.4s.6 1.4 1.4 1.4c.1 0 .2 0 .3-.1-.1.8-.5 1.4-1.2 1.8a.7.7 0 1 0 .7 1.2c1.4-.8 2.1-2.1 2.1-3.8 0-1.1-.8-1.9-1.9-1.9z',
    queue: 'M4 6.5a1 1 0 0 1 1-1h14a1 1 0 1 1 0 2H5a1 1 0 0 1-1-1zm0 5.5a1 1 0 0 1 1-1h14a1 1 0 1 1 0 2H5a1 1 0 0 1-1-1zm5 5.5a1 1 0 0 1 1-1h9a1 1 0 1 1 0 2h-9a1 1 0 0 1-1-1zm-5-1.7l3.5 1.7L4 19.2v-3.4z',
    lossless: 'M3 12c1.8 0 2.5-6 4.2-6s2.4 12 4.1 12 2.4-12 4.1-12 2.4 6 4.1 6h1.5v1.6h-1.5c-2.5 0-3.1-6-4.1-6s-1.7 12-4.1 12-3.1-12-4.1-12-1.7 6-4.2 6H2V12h1z',
    more: 'M6 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
    plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
    close: 'M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 1 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4z',
    person: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z',
    disc: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 13.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7zm0-2a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
    playNext: 'M4 6h12v2H4V6zm0 4.5h12v2H4v-2zm0 4.5h8v2H4v-2zm13.5-2.5l4.5 3-4.5 3v-6z',
    addQueue: 'M4 6h12v2H4V6zm0 4.5h12v2H4v-2zm0 4.5h8v2H4v-2zm13 0v-2.5h2V15h2.5v2H19v2.5h-2V17h-2.5v-2H17z',
    search: 'M10.5 3a7.5 7.5 0 0 1 5.96 12.06l4.24 4.24a1 1 0 0 1-1.41 1.41l-4.24-4.24A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z',
    note: 'M16.5 3.5v11.1a3.2 3.2 0 1 1-1.8-2.9V7.3l-6.4 1.6v7.4a3.2 3.2 0 1 1-1.8-2.9V6.2c0-.7.5-1.3 1.2-1.5l7.4-1.8c.8-.2 1.4.3 1.4 1.1z',
    radio: 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6.3 6.3l1.5 1.5a6 6 0 0 0 0 8.4l-1.5 1.5a8 8 0 0 1 0-11.4zm11.4 0a8 8 0 0 1 0 11.4l-1.5-1.5a6 6 0 0 0 0-8.4z',
    explicit: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm5 4v10h6v-2h-4v-2h4v-2h-4V9h4V7z',
    chevron: 'm9 6 6 6-6 6-1.4-1.4 4.6-4.6-4.6-4.6z',
    settings: 'M10.25 3.51L10.48 2.61Q10.67 1.89 11.42 1.82A10.2 10.2 0 0 1 12.58 1.82Q13.33 1.89 13.52 2.61L13.75 3.51Q13.94 4.24 14.65 4.45A8 8 0 0 1 15.46 4.79Q16.12 5.14 16.77 4.76L17.56 4.29Q18.21 3.91 18.79 4.39A10.2 10.2 0 0 1 19.61 5.21Q20.09 5.79 19.71 6.44L19.24 7.23Q18.86 7.88 19.21 8.54A8 8 0 0 1 19.55 9.35Q19.76 10.06 20.49 10.25L21.39 10.48Q22.11 10.67 22.18 11.42A10.2 10.2 0 0 1 22.18 12.58Q22.11 13.33 21.39 13.52L20.49 13.75Q19.76 13.94 19.55 14.65A8 8 0 0 1 19.21 15.46Q18.86 16.12 19.24 16.77L19.71 17.56Q20.09 18.21 19.61 18.79A10.2 10.2 0 0 1 18.79 19.61Q18.21 20.09 17.56 19.71L16.77 19.24Q16.12 18.86 15.46 19.21A8 8 0 0 1 14.65 19.55Q13.94 19.76 13.75 20.49L13.52 21.39Q13.33 22.11 12.58 22.18A10.2 10.2 0 0 1 11.42 22.18Q10.67 22.11 10.48 21.39L10.25 20.49Q10.06 19.76 9.35 19.55A8 8 0 0 1 8.54 19.21Q7.88 18.86 7.23 19.24L6.44 19.71Q5.79 20.09 5.21 19.61A10.2 10.2 0 0 1 4.39 18.79Q3.91 18.21 4.29 17.56L4.76 16.77Q5.14 16.12 4.79 15.46A8 8 0 0 1 4.45 14.65Q4.24 13.94 3.51 13.75L2.61 13.52Q1.89 13.33 1.82 12.58A10.2 10.2 0 0 1 1.82 11.42Q1.89 10.67 2.61 10.48L3.51 10.25Q4.24 10.06 4.45 9.35A8 8 0 0 1 4.79 8.54Q5.14 7.88 4.76 7.23L4.29 6.44Q3.91 5.79 4.39 5.21A10.2 10.2 0 0 1 5.21 4.39Q5.79 3.91 6.44 4.29L7.23 4.76Q7.88 5.14 8.54 4.79A8 8 0 0 1 9.35 4.45Q10.06 4.24 10.25 3.51ZM12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0 -7.2Z',
  };
  function paint(el) {
    const name = el.dataset.ic;
    el.innerHTML = OWN[name] ? '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="' + OWN[name] + '"/></svg>' : '';
  }
  T.icon = (name, cls) => { const el = h('span', { class: 'ic' + (cls ? ' ' + cls : ''), 'data-ic': name }); paint(el); return el; };

  // MusicKit API

  T.mk = () => window.MusicKit && MusicKit.getInstance && MusicKit.getInstance();
  T.sf = () => (T.mk() && T.mk().storefrontId) || 'us';

  const cache = new Map(), STORE = 'mtv.api.';
  T.api = function (path, params, ttl, persist) {
    path = path.replace('{sf}', T.sf());
    const key = path + '?' + JSON.stringify(params || {});
    const hit = cache.get(key);
    if (hit && Date.now() - hit.t < (ttl || 5 * 60e3)) return hit.p;
    if (persist && !hit) {
      let stored = null;
      try { stored = JSON.parse(localStorage.getItem(STORE + key)); } catch (e) {}
      if (stored) {
        const p = Promise.resolve(stored);
        cache.set(key, { t: Date.now(), p });
        fetchFresh(path, params).then((d) => keep(key, d)).catch(() => {});
        return p;
      }
    }
    const p = fetchFresh(path, params);
    cache.set(key, { t: Date.now(), p });
    p.catch(() => cache.delete(key));
    if (persist) p.then((d) => keep(key, d)).catch(() => {});
    return p;
  };
  function keep(key, data) {
    cache.set(key, { t: Date.now(), p: Promise.resolve(data) });
    try { localStorage.setItem(STORE + key, JSON.stringify(data)); } catch (e) {}
  }
  function fetchFresh(path, params) {
    return (async () => {
      for (let i = 0; ; i++) {
        try { return (await T.mk().api.music(path, params || {})).data; }
        catch (e) {
          if (i >= 2 || !/50\d|upstream/i.test(String(e && (e.errorCode || e.status || e.message)))) throw e;
          await new Promise((r) => setTimeout(r, 400 * (i + 1)));
        }
      }
    })();
  }
  T.forget = (prefix) => {
    for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k);
    try { for (const k of Object.keys(localStorage)) if (k.startsWith(STORE + prefix)) localStorage.removeItem(k); } catch (e) {}
  };

  // shell

  const hostCss = document.createElement('style');
  hostCss.id = 'mtv-host-css';
  hostCss.textContent = '#mtv-root{position:fixed;inset:0;z-index:2147483646;background:#000;contain:strict;display:none}';

  const modeCss = document.createElement('style');
  modeCss.id = 'mtv-mode-css';
  modeCss.textContent = '.body-container{display:none!important}body > :not(#mtv-root){display:none!important}'
    + 'html,body{overflow:hidden!important}#mtv-root{display:block!important}';
  modeCss.media = 'not all';
  document.head.append(hostCss, modeCss);
  const tvMode = (on) => { modeCss.media = on ? 'all' : 'not all'; };

  const host = h('div', { id: 'mtv-root', class: theme === 'light' ? 'light' : '' });
  const root = host.attachShadow({ mode: 'open' });
  document.body.append(host);
  T.root = root;

  const style = h('style');
  root.append(style);
  T.css = (text) => { style.textContent += '\n' + text; };

  const nav = h('nav', 'nav row');
  const stage = h('div', 'stage');
  const toastEl = h('div', 'toast');
  const layer = h('div', 'layer');
  const spinner = (cls) => h('div', cls, h('div', 'sp', [0, 1, 2, 3, 4, 5, 6, 7].map((k) =>
    h('i', { style: 'transform:rotate(' + k * 45 + 'deg);opacity:' + (1 - k * 0.11).toFixed(2) }))));
  const busyEl = spinner('busy');
  root.append(nav, stage, toastEl, layer, busyEl);

  let busyN = 0, busyShow = 0, busyGuard = 0;
  function unbusy(el) {
    el._busy = 0;
    clearTimeout(el._busyT);
    clearTimeout(el._busyG);
    el.classList.remove('loading');
    if (el._spin) { el._spin.remove(); el._spin = null; }
  }
  T.busy = function (on, el) {
    if (el && el.nodeType && !nav.contains(el)) {
      if (on) {
        el._busy = (el._busy || 0) + 1;
        if (el._busy > 1) return;
        el._busyT = setTimeout(() => {
          el.classList.add('loading');
          (el.querySelector('.art') || el).append(el._spin = spinner('mspin'));
        }, 120);
        el._busyG = setTimeout(() => unbusy(el), 25000);
      } else if (el._busy && --el._busy === 0) unbusy(el);
      return;
    }
    busyN = Math.max(0, busyN + (on ? 1 : -1));
    clearTimeout(busyShow);
    clearTimeout(busyGuard);
    if (busyN) {
      busyShow = setTimeout(() => busyEl.classList.add('on'), 120);
      busyGuard = setTimeout(() => { busyN = 0; busyEl.classList.remove('on'); }, 25000);
    } else busyEl.classList.remove('on');
  };
  T.stage = stage;

  T.css(`
:host {
  all: initial;
  --bg: linear-gradient(135deg, #212630 0%, #1d1e24 52%, #26232a 100%);
  --fg: #f5f5f7;
  --muted: rgba(245,245,247,.62);
  --pill-bg: rgba(22,22,26,.92);
  --tab-fg: rgba(255,255,255,.72);
  --tab-sel-bg: rgba(255,255,255,.22);
  --tab-sel-fg: #fff;
  --surface: rgba(255,255,255,.10);
  --card-bg: #2a2b32;
  --menu-bg: #2c2c30;
}
:host(.light) {
  --bg: linear-gradient(115deg, #d7cec0 0%, #dcdad5 45%, #c5dde0 100%);
  --fg: #1d1d1f;
  --muted: rgba(29,29,31,.62);
  --pill-bg: rgba(182,192,194,.92);
  --tab-fg: rgba(29,29,31,.82);
  --tab-sel-bg: rgba(0,0,0,.28);
  --tab-sel-fg: #fff;
  --surface: rgba(0,0,0,.08);
  --card-bg: rgba(255,255,255,.72);
  --menu-bg: #ebebee;
}
* { box-sizing: border-box; }
:host, .stage { font-family: Roboto, "Noto Sans", system-ui, sans-serif; color: var(--fg); -webkit-font-smoothing: antialiased; }
.ic { display: inline-flex; width: 1em; height: 1em; flex: none; align-items: center; justify-content: center; }
.ic svg { width: 100%; height: 100%; fill: currentColor; }
img { display: block; }
[hidden] { display: none !important; }

.nav { position: absolute; top: 0; left: 0; right: 0; height: 92px; padding-top: 6px; z-index: 6; display: flex; justify-content: center;
  align-items: center; transition: opacity .35s; pointer-events: none; overflow: visible; }
.nav.ghost:not(:focus-within):not(.has-focus) { opacity: 0; }
.setbtn { position: absolute; left: 56px; width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  background: var(--pill-bg); color: var(--tab-fg); font-size: 19px; pointer-events: auto; transition: transform .08s ease-out; }
.setbtn.sel { background: var(--tab-sel-bg); color: var(--tab-sel-fg); }
.setbtn.focus { background: #fff; color: #000; transform: scale(1.22); }

.pill { display: flex; align-items: center; gap: 4px; padding: 3px 4px; border-radius: 999px; background: var(--pill-bg);
  pointer-events: auto; overflow: visible !important; }
.tab { padding: 5px 19px; border-radius: 999px; font-size: 16px; font-weight: 600; color: var(--tab-fg); white-space: nowrap;
  display: flex; align-items: center; justify-content: center; transition: transform .08s ease-out; }
.tab.icononly { padding: 5px 14px; font-size: 17px; }
.tab.sel { background: var(--tab-sel-bg); color: var(--tab-sel-fg); }
.tab.focus { background: #fff; color: #000; transform: scale(1.16, 1.24); position: relative; z-index: 3; }
.tab.icononly.focus { transform: scale(1.22, 1.24); }

.stage { position: absolute; inset: 0; background: var(--bg); }
.screen { position: absolute; inset: 0; overflow: hidden; background: var(--bg); }
.screen.full { inset: 0; }
.screen.enter { z-index: 3; opacity: 0; }
.screen.enter.in { opacity: 1; transition: opacity .25s ease-out; }
.page { position: relative; padding: 112px 0 110px; transition: transform .25s ease-out; will-change: transform; }

h1 { font-size: 28px; font-weight: 700; letter-spacing: -.4px; margin: 4px 56px 18px; color: var(--fg); }
h2 { font-size: 22px; font-weight: 700; letter-spacing: -.3px; margin: 0 56px 8px; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.shelf { margin-bottom: 28px; }
.vp { overflow: hidden; padding: 16px 0 26px; }
.track { position: relative; display: flex; gap: 22px; padding: 0 56px; transition: transform .22s ease-out; will-change: transform; }

.card { flex: none; width: var(--w, 185px); transition: transform .18s cubic-bezier(.2,.8,.2,1); }
.card .art { position: relative; width: var(--w, 185px); height: var(--h, var(--w, 185px)); border-radius: 14px; overflow: hidden; background: var(--card-bg); }
.card .art img, .card .art .noart { width: 100%; height: 100%; object-fit: cover; }
.card.round .art { border-radius: 50%; }
.card .t1 { margin-top: 10px; font-size: 14.5px; font-weight: 600; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card .t2 { margin-top: 3px; font-size: 12.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card.focus { transform: scale(1.075) translateY(-5px); }
.card.focus .art { }
.card .badge { position: absolute; left: 8px; top: 8px; font-size: 10px; font-weight: 700; background: rgba(0,0,0,.65); color: #fff; padding: 2px 7px; border-radius: 6px; }
.noart { background: var(--surface); display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: 46px; }

.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 24px; border-radius: 12px; background: var(--surface);
  color: var(--fg); font-size: 15px; font-weight: 600; transition: transform .16s, background-color .16s, color .16s; }
.btn .ic { font-size: 16px; }
.btn.focus { transform: scale(1.06); background: #fff; color: #000; }
.btns { display: flex; gap: 14px; padding: 6px 0; align-items: center; }

.list .item { display: flex; align-items: center; gap: 14px; padding: 11px 16px; border-radius: 12px; font-size: 15px; color: var(--fg); transition: background-color .12s, color .12s, transform .14s; }
.list .item.focus { background: #fff; color: #000; transform: scale(1.015); }
.list .item.focus .b, .list .item.focus .d, .list .item.focus .n { color: rgba(0,0,0,.6); }
.item .ex { font-size: 11px; color: var(--muted); margin-left: 5px; vertical-align: -1px; }
.item .n { width: 26px; text-align: right; color: var(--muted); font-size: 14px; flex: none; display: inline-flex; justify-content: flex-end; align-items: center; }
.item .th { width: 42px; height: 42px; border-radius: 6px; flex: none; object-fit: cover; }
.item .tx { flex: 1; min-width: 0; }
.item .a { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.item .b { font-size: 12.5px; color: var(--muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.item .d { color: var(--muted); font-size: 13.5px; flex: none; font-variant-numeric: tabular-nums; }

.msg { margin: 60px 56px; color: var(--muted); font-size: 16px; }
.msg.err { color: #ff6b5e; }
.skel { display: flex; gap: 22px; padding: 14px 56px; }
.skel div { width: 185px; height: 185px; border-radius: 14px; background: var(--surface); flex: none; }

.busy { position: absolute; left: 50%; top: 50%; width: 64px; height: 64px; margin: -32px 0 0 -32px; border-radius: 16px; z-index: 15;
  background: rgba(28,28,30,.88); opacity: 0; transition: opacity .15s; pointer-events: none; }
.busy.on { opacity: 1; }
.busy .sp { position: absolute; inset: 0; animation: mtvspin .9s steps(8) infinite; will-change: transform; }
.busy:not(.on) .sp { animation: none; }
.mspin { position: absolute; left: 50%; top: 50%; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%;
  background: rgba(0,0,0,.55); z-index: 2; pointer-events: none; }
.btn .mspin, .chip .mspin, .tb .mspin { transform: scale(.7); }
.mspin .sp { position: absolute; inset: 0; animation: mtvspin .9s steps(8) infinite; will-change: transform; }
.mspin i { position: absolute; left: 18.5px; top: 8px; width: 3px; height: 7px; border-radius: 1.5px; background: #fff; transform-origin: 1.5px 12px; }
.item, .btn, .chip { position: relative; }
.card.loading .art img, .card.loading .art .noart { opacity: .45; transition: opacity .2s; }
.item.loading > :not(.mspin), .btn.loading > :not(.mspin), .chip.loading > :not(.mspin) { opacity: .4; transition: opacity .2s; }
.busy i { position: absolute; left: 30.5px; top: 14px; width: 3px; height: 9px; border-radius: 2px; background: #fff; transform-origin: 1.5px 18px; }
@keyframes mtvspin { to { transform: rotate(360deg); } }
.toast { position: absolute; left: 50%; bottom: 36px; transform: translate(-50%, 20px); opacity: 0; z-index: 25;
  background: var(--menu-bg); color: var(--fg);
  padding: 12px 24px; border-radius: 14px; font-size: 15px; transition: opacity .2s, transform .2s; max-width: 70%; }
.toast.on { opacity: 1; transform: translate(-50%, 0); }

.layer { position: absolute; inset: 0; z-index: 20; display: none; background: rgba(0,0,0,.45); align-items: center; justify-content: center; }
.layer.on { display: flex; }
.menu { width: 380px; max-height: 480px; overflow-y: auto; scrollbar-width: none; background: var(--menu-bg); color: var(--fg);
  border-radius: 18px; padding: 10px; }
.menu::-webkit-scrollbar { display: none; }
.menu .hd { font-size: 13px; color: var(--muted); padding: 10px 14px; margin-bottom: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.menu .mi { display: flex; align-items: center; gap: 12px; padding: 13px 16px; border-radius: 12px; font-size: 16px; font-weight: 500; transition: background-color .12s, color .12s, transform .14s; }
.menu .mi .ic { font-size: 18px; opacity: .85; }
.menu .mi.focus { background: #fff; color: #000; transform: scale(1.02); }
.menu .mi.focus .ic { opacity: 1; }
.menu .mi.on { justify-content: space-between; }
.menu .mi.on::after { content: ''; width: 6px; height: 12px; margin: -3px 6px 0 12px; border: solid currentColor; border-width: 0 2px 2px 0; transform: rotate(45deg); }
.menu.reordering .mi:not(.moving) { opacity: .30; transition: opacity .15s; }
.menu.reordering .mi.moving { background: #fff; color: #000; transform: scale(1.03); }
`);

  // focus

  let cur = null;
  T.cur = () => cur;
  T.inNav = () => inNav(cur);
  const rowOf = (el) => el && el.closest('.row');
  const inNav = (el) => !!el && nav.contains(el);
  const visible = (el) => !!el && el.isConnected && !el.closest('[hidden]');

  T.focus = function focus(el) {
    if (!el) return;
    if (cur && cur !== el) { cur.classList.remove('focus'); cur._onblur && cur._onblur(cur); }
    cur = el;
    el.classList.add('focus');
    if (nav.classList.contains('has-focus') !== inNav(el)) nav.classList.toggle('has-focus', inNav(el));
    const row = rowOf(el);
    if (row) { row._mem = el; ensureX(row, el); }
    const s = active();
    if (inNav(el)) nav.hidden = false;
    else if (s && s.hideNav && s.el.contains(el)) nav.hidden = true;
    if (layer.classList.contains('on') && layer.contains(el)) {
      try { el.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    } else if (s && s.el.contains(el)) { s.focusEl = el; ensureY(s, row || el); }
    el._onfocus && el._onfocus(el);
  };

  function ensureX(row, el) {
    const tr = row.querySelector('.track');
    if (!tr || !tr.contains(el)) return;
    const W = tr.parentNode.clientWidth, pad = 56, peek = 70;
    const last = tr.lastElementChild;
    const max = Math.max(0, last.offsetLeft + last.offsetWidth + pad - W);
    let x = tr._x || 0;
    if (el.offsetLeft - x < pad) x = el.offsetLeft - pad;
    else if (el.offsetLeft + el.offsetWidth - x > W - pad - peek) x = el.offsetLeft + el.offsetWidth - (W - pad - peek);
    x = Math.max(0, Math.min(x, max));
    if (x !== tr._x) { tr._x = x; tr.style.transform = 'translateX(' + (-x) + 'px)'; }
  }

  function ensureY(s, target) {
    const page = s.page, H = s.el.clientHeight;
    const rows = rowsIn(s.el);
    let y = page._y || 0;
    if (rows.length && target === rows[0]) {
      y = 0;
    } else {
      let top = 0;
      for (let e = target; e && e !== page; e = e.offsetParent) top += e.offsetTop;
      const hgt = target.offsetHeight;
      if (target.classList.contains('shelf') || target.hasAttribute('data-snap')) y = top - 112;
      else if (top - y < 110) y = top - 110;
      else if (top + hgt - y > H - 70) y = top + hgt - H + 70;
      y = Math.max(0, Math.min(y, Math.max(0, page.offsetHeight - H)));
    }
    if (y !== page._y) { page._y = y; page.style.transform = 'translateY(' + (-y) + 'px)'; }
  }
  T.scrollTop = (s) => { s.page._y = 0; s.page.style.transform = 'translateY(0px)'; };

  function focusables(scope) {
    const list = [...scope.querySelectorAll('.f')];
    if (scope.classList && scope.classList.contains('f')) list.unshift(scope);
    return list.filter(visible);
  }
  const rowsIn = (scope) => [...scope.querySelectorAll('.row')]
    .filter((r) => visible(r) && (r.classList.contains('f') || r.querySelector('.f')));

  function pickIn(row, from) {
    if (row.classList.contains('shelf') && row._mem && visible(row._mem)) return row._mem;
    const list = focusables(row);
    if (list.length <= 1) return list[0];
    const fr = from && from.getBoundingClientRect();
    const fx = fr ? (fr.left + fr.right) / 2 : 0;
    let best = null, bd = Infinity;
    for (const e of list) {
      const r = e.getBoundingClientRect();
      if (r.right < 0 || r.left > innerWidth) continue;
      const d = Math.abs((r.left + r.right) / 2 - fx);
      if (d < bd) { bd = d; best = e; }
    }
    return best || list[0];
  }

  function moveV(dir) {
    const s = active();
    if (inNav(cur)) {
      if (dir > 0 && s) T.focus(s.focusEl && visible(s.focusEl) ? s.focusEl : first(s));
      return;
    }
    const scope = layer.classList.contains('on') ? layer : s && s.el;
    if (!scope) return;
    const rows = rowsIn(scope);
    const i = rows.indexOf(rowOf(cur));
    for (let j = i + dir; j >= 0 && j < rows.length; j += dir) {
      const t = pickIn(rows[j], cur);
      if (t) return T.focus(t);
    }
    if (dir < 0 && scope !== layer) focusNav();
  }

  function moveH(dir) {
    const row = rowOf(cur);
    if (!row) return;
    const list = inNav(cur) ? [...nav.querySelectorAll('.f')].filter(visible) : focusables(row);
    const t = list[list.indexOf(cur) + dir];
    if (t) return T.focus(t);
  }

  function first(s) {
    const rows = rowsIn(s.el);
    return rows.length ? pickIn(rows[0], null) : null;
  }
  T.first = first;

  // tabs, screens, back

  const TABS = [['settings', '', 'settings'], ['home', T.t('Home')], ['browse', T.t('Browse')], ['radio', T.t('Radio')],
    ['library', T.t('Library')], ['now', T.t('Now Playing')], ['search', '', 'search']];
  const pill = h('div', 'pill');
  const tabEls = {};
  let tabTimer = 0;
  for (const [id, label, icon] of TABS) {
    const isSet = id === 'settings';
    const cls = isSet ? 'setbtn f' : ('tab f' + (icon && !label ? ' icononly' : ''));
    const t = h('div', { class: cls, onok: () => T.tab(id), onfocus: () => {
      for (const k in tabEls) tabEls[k].classList.toggle('sel', k === id);
      clearTimeout(tabTimer);
      tabTimer = setTimeout(() => { if (cur === t && id !== tab) T.tab(id); }, 90);
    } },
      icon ? T.icon(icon) : null,
      label ? h('span', { class: 'lb', 'data-t': label }, label) : null);
    tabEls[id] = t;
    if (isSet) nav.append(t);
    else pill.append(t);
  }
  nav.append(pill);

  const stacks = {};
  let tab = null, prevTab = 'home';
  const active = () => tab && stacks[tab] && stacks[tab][stacks[tab].length - 1];
  T.active = active;

  function make(name, params) {
    const s = { name, params, el: h('div', 'screen'), page: h('div', 'page'), off: [] };
    s.el.append(s.page);
    s.el.hidden = true;
    stage.append(s.el);
    try { T.screens[name](s, params || {}); }
    catch (e) { console.log('mtv screen ' + name, e); T.fail(s, e); }
    return s;
  }

  let shown = null, fadeT = 0;
  function show(s, focusIt) {
    const prev = shown && shown !== s && shown.el.isConnected && !shown.el.hidden ? shown : null;
    if (prev) prev.onhide && prev.onhide();
    shown = s;
    clearTimeout(fadeT);
    for (const el of stage.children) {
      el.classList.remove('enter', 'in');
      if (el !== s.el && (!prev || el !== prev.el)) el.hidden = true;
    }
    s.el.hidden = false;
    if (prev) {
      s.el.classList.add('enter');
      void s.el.offsetWidth;
      s.el.classList.add('in');
      fadeT = setTimeout(() => { prev.el.hidden = true; s.el.classList.remove('enter', 'in'); }, 270);
    }
    nav.hidden = !!s.hideNav && !inNav(cur);
    if (s.ghostNav && !nav.classList.contains('ghost')) {
      nav.style.transition = 'none';
      nav.classList.add('ghost');
      void nav.offsetWidth;
      nav.style.transition = '';
    } else nav.classList.toggle('ghost', !!s.ghostNav);
    if (focusIt) T.focus(s.focusEl && visible(s.focusEl) ? s.focusEl : first(s) || tabEls[tab]);
    s.onshow && s.onshow();
  }

  let bootFocus = true;
  T.ready = function (s) {
    if (s === pendingOpen) return s.reveal();
    if (active() !== s) { s.readyEarly = true; return; }
    const wake = bootFocus && inNav(cur);
    if (wake || !cur || !cur.isConnected || !visible(cur) || (!inNav(cur) && !s.el.contains(cur))) {
      bootFocus = false;
      T.splashDone();
      const f = first(s);
      if (f) T.focus(f);
    }
  };

  T.tab = function (id, focusContent) {
    cancelOpen();
    if (id !== tab) {
      if (tab === 'now' && stacks.now && stacks.now.length > 1) {
        while (stacks.now.length > 1) drop(stacks.now.pop());
      }
      if (tab && tab !== 'now' && tab !== 'settings') prevTab = tab;
      tab = id;
      if (!stacks[id]) stacks[id] = [make(id)];
      for (const k in tabEls) tabEls[k].classList.toggle('sel', k === id);
    }
    show(active(), focusContent || !inNav(cur));
  };

  let pendingOpen = null;
  function cancelOpen() {
    const p = pendingOpen;
    if (!p) return false;
    pendingOpen = null;
    clearTimeout(p.revealT);
    if (p.from) T.busy(false, p.from);
    drop(p);
    return true;
  }
  T.open = function (name, params) {
    cancelOpen();
    const from = cur, home = tab;
    const s = make(name, params);
    const reveal = () => {
      if (pendingOpen === s) { pendingOpen = null; clearTimeout(s.revealT); if (from) T.busy(false, from); }
      if (tab !== home || s.shown) return;
      s.shown = true;
      stacks[tab].push(s);
      show(s, true);
    };
    if (s.readyEarly) { reveal(); return s; }
    pendingOpen = s;
    s.reveal = reveal;
    s.from = from;
    if (from) T.busy(true, from);
    s.revealT = setTimeout(reveal, 8000);
    return s;
  };

  function drop(s) {
    s.el.remove();
    for (const off of s.off) off();
    s.ondrop && s.ondrop();
  }

  function back() {
    if (layer.classList.contains('on')) { T.closeMenu(); return true; }
    if (cancelOpen()) return true;
    if (cur && cur._onkey && cur._onkey('back')) return true;
    const st = stacks[tab];
    if (st && st.length > 1) {
      const old = st.pop();
      show(active(), true);
      setTimeout(() => drop(old), 300);
      return true;
    }
    if (inNav(cur) && tab === 'home') return false;
    if (tab === 'now') { T.tab(prevTab, true); return true; }
    if (tab !== 'home') { T.tab('home', true); return true; }
    if (!inNav(cur)) { focusNav(); return true; }
    return false;
  }

  function focusNav() {
    nav.hidden = false;
    const s = active();
    if (s) T.scrollTop(s);
    T.focus(tabEls[tab] || tabEls.home);
  }
  T.focusNav = focusNav;

  T.key = function (k) {
    try {
      if (!T.visible) return false;
      if (k === 'back' && layer.classList.contains('on')) {
        if (cur && cur._onkey && cur._onkey('back')) return true;
        T.closeMenu();
        return true;
      }
      const s = active();
      if (!layer.classList.contains('on') && s && s.onkey && s.onkey(k)) return true;
      if (k !== 'back' && cur && cur._onkey && cur._onkey(k)) return true;
      switch (k) {
        case 'up': moveV(-1); return true;
        case 'down': moveV(1); return true;
        case 'left': moveH(-1); return true;
        case 'right': moveH(1); return true;
        case 'ok': if (cur && cur._onok) cur._onok(cur); return true;
        case 'hold': if (cur && cur._onhold) cur._onhold(cur); else if (cur && cur._onok) cur._onok(cur); return true;
        case 'back': return back();
      }
    } catch (e) { console.log('mtv key', e); }
    return false;
  };

  // toast, menus, errors

  let toastTimer = 0;
  T.toast = function (text) {
    toastEl.textContent = text;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2600);
  };

  let menuReturn = null, menuOpenedAt = 0;
  T.menu = function (title, items) {
    menuReturn = cur;
    menuOpenedAt = Date.now();
    const menuEl = h('div', 'menu', title ? h('div', 'hd', title) : null,
      items.map((it) => h('div', { class: 'mi f row' + (it.on ? ' on' : ''),
        'data-mi': it.id || false,
        onok: (el) => {
          if (Date.now() - menuOpenedAt < 400) return;
          if (it.keepOpen) { it.run(el, menuEl); return; }
          T.closeMenu();
          it.run(el, menuEl);
        },
        onhold: it.onhold ? (el) => it.onhold(el, menuEl) : null,
        onkey: it.onkey ? (k) => it.onkey(k, menuEl) : null,
      }, it.icon ? T.icon(it.icon) : null, it.label)));
    layer.replaceChildren(menuEl);
    layer.classList.add('on');
    T.focus(layer.querySelector('.f.on') || layer.querySelector('.f'));
    return menuEl;
  };
  T.openOverlay = function (el, firstFocus) {
    menuReturn = cur;
    menuOpenedAt = Date.now();
    layer.replaceChildren(el);
    layer.classList.add('on');
    if (firstFocus) T.focus(firstFocus);
  };
  T.closeMenu = function () {
    layer.classList.remove('on');
    layer.replaceChildren();
    if (menuReturn && menuReturn.isConnected) T.focus(menuReturn);
    else { const s = active(); if (s) T.focus(first(s) || tabEls[tab]); }
  };

  T.loading = (s) => {
    s.page.replaceChildren(h('div', 'skel', [1, 2, 3, 4, 5, 6].map(() => h('div'))),
      h('div', 'skel', [1, 2, 3, 4, 5, 6].map(() => h('div'))));
  };
  T.fail = function (s, e, retry) {
    console.log('mtv fail ' + s.name, e);
    s.page.replaceChildren(...[
      h('div', 'msg err', T.t('Couldn\'t load. ') + T.plain(e && (e.errorCode || e.message) || '')),
      retry ? h('div', { class: 'row', style: 'margin: 0 56px' }, h('div', { class: 'btn f', onok: retry }, T.t('Try again'))) : null].filter(Boolean));
    T.ready(s);
  };
  T.empty = (s, text) => { s.page.append(h('div', 'msg', text)); };

  // shared building blocks

  T.shelf = function (title, items, opts) {
    opts = opts || {};
    const w = opts.w || 185;
    const cards = items.map((x) => T.card(x, opts)).filter(Boolean);
    if (!cards.length) return null;
    return h('section', 'shelf row', title ? h('h2', null, title) : null,
      h('div', 'vp', h('div', { class: 'track', style: '--w:' + w + 'px' + (opts.h ? ';--h:' + opts.h + 'px' : '') }, cards)));
  };

  T.card = function (x, opts) {
    opts = opts || {};
    const a = x.attributes || {};
    const w = opts.w || 185, hh = opts.h || w;
    const artwork = (opts.wide && (a.editorialArtwork && (a.editorialArtwork.superHeroWide || a.editorialArtwork.subscriptionHero))) || a.artwork
      || (x.relationships && x.relationships.catalog && x.relationships.catalog.data && x.relationships.catalog.data[0] && x.relationships.catalog.data[0].attributes && x.relationships.catalog.data[0].attributes.artwork)
      || (x.relationships && x.relationships.tracks && x.relationships.tracks.data && x.relationships.tracks.data[0] && x.relationships.tracks.data[0].attributes && x.relationships.tracks.data[0].attributes.artwork);
    const sub = opts.sub != null ? opts.sub : (a.artistName || a.curatorName || (x.type === 'stations' ? T.t('Station') : ''));
    return h('div', { class: 'card f' + (opts.round || /artists/.test(x.type) ? ' round' : ''), style: '--w:' + w + 'px',
      onok: () => T.activate(x), onhold: () => T.itemMenu(x), onfocus: () => T.dwell(x) },
      h('div', { class: 'art', style: 'background:' + T.color(artwork) },
        T.img(T.art(artwork, w * 2, hh * 2)), x.type === 'stations' && a.isLive ? h('span', 'badge', 'LIVE') : null),
      h('div', 't1', T.title(x)), sub ? h('div', 't2', sub) : null);
  };

  let dwellT = 0;
  T.dwell = (x) => {
    clearTimeout(dwellT);
    dwellT = setTimeout(() => {
      try { if (x.type === 'stations') T.warmConnections(); else if (T.prefetch) T.prefetch(x); } catch (e) {}
    }, 350);
  };

  T.activate = function (x) {
    const t = x.type || '';
    if (/^(songs|library-songs)$/.test(t) || t === 'stations') return T.play(x);
    if (/albums/.test(t)) return T.open('album', { item: x });
    if (/playlists/.test(t)) return T.open('playlist', { item: x });
    if (/artists/.test(t)) return T.open('artist', { item: x });
    if (/rooms|groupings|multirooms|curators|editorial-elements/.test(t)) return T.open('room', { item: x });
    T.toast(T.t('This can\'t be opened yet: ') + t);
  };

  // playback (MusicKit)

  const QUEUE_KEY = { albums: 'album', 'library-albums': 'album', playlists: 'playlist', 'library-playlists': 'playlist',
    songs: 'song', 'library-songs': 'song', stations: 'station', 'music-videos': 'musicVideo' };

  T.play = async function (x, opts) {
    opts = opts || {};
    const mk = T.mk();
    const key = QUEUE_KEY[x.type];
    if (!key) return T.toast(T.t('Can\'t play ') + x.type);
    const el = opts.el !== undefined ? opts.el : cur;
    T.busy(true, el);
    try {
      mk.shuffleMode = opts.shuffle ? 1 : 0;
      const q = { [key]: x.id, startPlaying: true };
      if (opts.startWith != null) q.startWith = opts.startWith;
      await mk.setQueue(q);
      if (mk.playbackState !== 2) await mk.play();
      T.onPlay && T.onPlay(x);
    } catch (e) {
      console.log('mtv play', e);
      diag({ ev: 'play-failed', code: String(e && (e.errorCode || e.message) || e).slice(0, 80) });
      T.toast(T.t('Couldn\'t start playback: ') + T.plain(e && (e.errorCode || e.message) || e));
    } finally {
      T.busy(false, el);
    }
  };

  T.playNext = async (x, later) => {
    try {
      const key = QUEUE_KEY[x.type];
      await T.mk()[later ? 'playLater' : 'playNext']({ [key]: x.id });
      T.toast(later ? T.t('Added to the end of the queue') : T.t('Will play next'));
    } catch (e) { T.toast(T.t('That didn\'t work: ') + T.plain(e && e.message)); }
  };

  function relFirst(x, k) {
    return x && x.relationships && x.relationships[k] && Array.isArray(x.relationships[k].data) ? x.relationships[k].data[0] : null;
  }

  function resolveCatalogId(x, baseType) {
    const a = (x && x.attributes) || {};
    const pp = a.playParams || {};
    if (pp.catalogId) return pp.catalogId;
    const cat = relFirst(x, 'catalog');
    if (cat && cat.id) return cat.id;
    if (baseType === 'playlists') {
      if (x.type === 'playlists' && /^pl\./.test(x.id)) return x.id;
      if (pp.globalId) return pp.globalId;
    } else if (/^\d+$/.test(x.id)) {
      return x.id;
    }
    return '';
  }

  async function resolveNavTarget(x, kind) {
    const direct = relFirst(x, kind);
    if (direct && direct.id) return direct;
    const isSong = /^(songs|library-songs)$/.test(x.type);
    const isAlbum = /^(albums|library-albums)$/.test(x.type);
    const baseType = isSong ? 'songs' : isAlbum ? 'albums' : '';
    if (!baseType) return null;
    let catId = resolveCatalogId(x, baseType);
    if (!catId && /^(i|l)\./.test(x.id)) {
      const lib = await T.api('/v1/me/library/' + baseType + '/' + x.id, { include: 'catalog' });
      const libItem = lib && lib.data && lib.data[0];
      const catItem = relFirst(libItem, 'catalog');
      if (catItem && catItem.id) catId = catItem.id;
      else if (libItem && libItem.attributes && libItem.attributes.playParams && libItem.attributes.playParams.catalogId) {
        catId = libItem.attributes.playParams.catalogId;
      }
    }
    if (!catId) return null;
    const inc = isSong ? 'artists,albums' : 'artists';
    const res = await T.api('/v1/catalog/{sf}/' + baseType + '/' + catId, { include: inc });
    const full = res && res.data && res.data[0];
    return relFirst(full, kind);
  }

  async function openRelated(x, kind) {
    const el = cur;
    T.busy(true, el);
    try {
      const target = await resolveNavTarget(x, kind);
      if (!target) return T.toast(T.t(kind === 'artists' ? 'Artist not found' : 'Album not found'));
      T.open(kind === 'artists' ? 'artist' : 'album', { item: target });
    } catch (e) {
      T.toast(T.t('Couldn\'t load: ') + T.plain(e && (e.errorCode || e.message)));
    } finally {
      T.busy(false, el);
    }
  }

  T.itemMenu = function (x) {
    const a = (x && x.attributes) || {};
    const t = x.type || '';
    const isSong = /^(songs|library-songs)$/.test(t);
    const isAlbum = /^(albums|library-albums)$/.test(t);
    const isPlaylist = /^(playlists|library-playlists)$/.test(t);
    const baseType = isSong ? 'songs' : isAlbum ? 'albums' : isPlaylist ? 'playlists' : '';
    const items = [{ icon: 'play', label: T.t('Play'), run: () => T.play(x) }];
    if (/albums|playlists/.test(t)) items.push({ icon: 'shuffle', label: T.t('Shuffle'), run: () => T.play(x, { shuffle: true }) });
    if (QUEUE_KEY[t] && t !== 'stations') {
      items.push({ icon: 'playNext', label: T.t('Play Next'), run: () => T.playNext(x) });
      items.push({ icon: 'addQueue', label: T.t('Play Last'), run: () => T.playNext(x, true) });
    }
    if (/^(songs|albums|playlists)$/.test(t)) items.push({ icon: 'plus', label: T.t('Add to Library'), run: () => T.addToLibrary(x) });

    let favId = baseType ? resolveCatalogId(x, baseType) : '';
    let isFav = false;
    if (baseType) {
      items.push({
        id: 'fav',
        icon: 'heartOutline',
        label: T.t('Favorite'),
        run: async () => {
          let id = favId;
          if (!id && /^(i|l|p)\./.test(x.id)) {
            try {
              const lib = await T.api('/v1/me/library/' + baseType + '/' + x.id, { include: 'catalog' });
              const libItem = lib && lib.data && lib.data[0];
              id = resolveCatalogId(libItem, baseType);
            } catch (e) {}
          }
          if (!id) return T.toast(T.t('Nothing to add to Favorites'));
          const next = !isFav;
          try {
            await T.setFavorite(id, next, baseType);
            T.toast(T.t(next ? 'Added to Favorites: ' : 'Removed from Favorites: ') + (T.title(x) || a.name || ''));
            T.onFavorite && T.onFavorite(id, next);
          } catch (e) {
            T.toast(T.t('That didn\'t work: ') + T.plain(e && (e.errorCode || e.message)));
          }
        },
      });
    }

    const scr = active();
    const scrItem = scr && scr.params && scr.params.item;
    const relAl = relFirst(x, 'albums');
    const relAr = relFirst(x, 'artists');
    const sameAlbum = scr && scr.name === 'album' && (
      (isAlbum && (x.id === scr.detailId || (scrItem && x.id === scrItem.id)))
      || (isSong && (
        (relAl && (relAl.id === scr.detailId || (scrItem && relAl.id === scrItem.id)))
        || (a.albumName && scr.detailName ? a.albumName === scr.detailName : !relAl)
      ))
    );
    const sameArtist = scr && scr.name === 'artist' && (
      (relAr && (relAr.id === scr.detailId || (scrItem && relAr.id === scrItem.id)))
      || (a.artistName && scr.detailName && a.artistName === scr.detailName)
    );

    if ((isSong || isAlbum) && !sameArtist) {
      items.push({ icon: 'person', label: T.t('Go to Artist'), run: () => openRelated(x, 'artists') });
    }
    if (isSong && !sameAlbum) {
      items.push({ icon: 'disc', label: T.t('Go to Album'), run: () => openRelated(x, 'albums') });
    }
    if (/^songs$/.test(t)) items.push({ icon: 'radio', label: T.t('Create Station'), run: () => T.play({ type: 'stations', id: 'ra.' + x.id }) });

    const menuEl = T.menu(T.title(x), items);
    if (baseType && favId && menuEl) {
      T.isFavorite(favId, baseType).then((on) => {
        if (!menuEl.isConnected) return;
        isFav = !!on;
        const rowEl = menuEl.querySelector('.mi[data-mi="fav"]');
        if (rowEl) rowEl.replaceChildren(T.icon(isFav ? 'favorite' : 'heartOutline'), T.t(isFav ? 'Unfavorite' : 'Favorite'));
      });
    }
  };

  T.send = async function (method, path, params) {
    const mk = T.mk();
    const url = new URL('https://amp-api.music.apple.com' + path.replace('{sf}', T.sf()));
    for (const k in params || {}) url.searchParams.set(k, params[k]);
    const r = await fetch(url, { method, cache: 'no-store',
      headers: { Authorization: 'Bearer ' + mk.developerToken, 'Music-User-Token': mk.musicUserToken } });
    if (!r.ok) throw { errorCode: r.status, message: r.statusText };
    return r.status === 202 || r.status === 204 ? null : r.json().catch(() => null);
  };

  T.isFavorite = (id, type) => {
    const t = type || 'songs';
    return T.send('GET', '/v1/catalog/{sf}/' + t, { ids: id, ['fields[' + t + ']']: 'personalRating' })
      .then((j) => !!(j && j.data && j.data[0] && j.data[0].attributes && j.data[0].attributes.personalRating === 1)).catch(() => false);
  };
  T.setFavorite = (id, on, type) => {
    const t = type || 'songs';
    return T.send(on ? 'POST' : 'DELETE', '/v1/me/favorites', { ['ids[' + t + ']']: id });
  };

  T.addToLibrary = async function (x) {
    const el = cur;
    T.busy(true, el);
    try {
      await T.send('POST', '/v1/me/library', { ['ids[' + x.type + ']']: x.id });
      T.forget('/v1/me/library');
      T.toast(T.t('Added to your library'));
    } catch (e) { T.toast(T.t('Couldn\'t add: ') + T.plain(e && (e.errorCode || e.message))); }
    finally { T.busy(false, el); }
  };

  let awake = null;
  function onState() {
    const mk = T.mk();
    const on = !!mk && [1, 2, 6, 8].includes(mk.playbackState);
    if (on !== awake) { awake = on; try { native.playing && native.playing(on); } catch (e) {} }
  }
  T.on = function (ev, fn, s) {
    const mk = T.mk();
    mk.addEventListener(ev, fn);
    const off = () => mk.removeEventListener(ev, fn);
    (s ? s.off : listeners).push(off);
  };

  T.playId = function (id) {
    const type = /^ra\./.test(id) ? 'stations' : /^pl\./.test(id) ? 'playlists' : /^p\./.test(id) ? 'library-playlists'
      : /^l\./.test(id) ? 'library-albums' : /^i\./.test(id) ? 'library-songs' : 'albums';
    return T.play({ id, type });
  };
  T.flushPlay = async function () {
    const id = window.__mtvPlay, mk = T.mk();
    if (!id || !T.booted || !mk || !mk.isAuthorized) return;
    delete window.__mtvPlay;
    try { native.played && native.played(); } catch (e) {}
    if (T.launching) return;
    T.launching = true;
    try { await launch(id, mk); } finally {
      T.launching = false;
      splashUp = false;
      lift();
    }
  };
  async function launch(id, mk) {
    if (!T.visible) T.show();
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const going = () => [1, 2, 6, 8].includes(mk.playbackState);
    try { await mk._whenConfigured; } catch (e) {}
    for (let i = 0; i < 3; i++) {
      if (i || performance.now() < 20000) await sleep(i ? 2500 : 800);
      await Promise.race([T.playId(id), sleep(5000)]);
      for (let k = 0; k < 20 && !going(); k++) await sleep(500);
      if (going()) { T.calmNext = true; T.tab('now', true); return; }
    }
    T.toast(T.t('Couldn\'t start playback'));
  }

  T.command = function (c) {
    const mk = T.mk();
    if (!mk) return;
    if (c === 'next') mk.skipToNextItem();
    else if (c === 'prev') { if (mk.currentPlaybackTime > 8) mk.seekToTime(0); else mk.skipToPreviousItem(); }
    else if (c === 'pause') mk.pause();
    else if (c === 'play') mk.play();
    else if (c === 'toggle') { if (mk.playbackState === 2) mk.pause(); else mk.play(); }
    else if (c === 'favorite' || c === 'unfavorite') {
      const np = mk.nowPlayingItem, a = (np && np.attributes) || {};
      const id = np && (np.songId || (a.playParams && a.playParams.catalogId) || (/^\d+$/.test(np.id) ? np.id : ''));
      if (!id) return c === 'favorite' && T.toast(T.t('Nothing to add to Favorites'));
      const fail = (e) => T.toast(T.t('That didn\'t work: ') + T.plain(e && (e.errorCode || e.message)));
      if (c === 'favorite') {
        T.setFavorite(id, true).then(() => { T.toast(T.t('Added to Favorites: ') + (a.name || '')); T.onFavorite && T.onFavorite(id, true); }).catch(fail);
      } else {
        T.isFavorite(id).then((on) => on && T.setFavorite(id, false).then(() => {
          T.toast(T.t('Removed from Favorites: ') + (a.name || ''));
          T.onFavorite && T.onFavorite(id, false);
        })).catch(fail);
      }
    }
  };

  // show / hide / boot

  T.visible = false;
  T.show = function () {
    T.visible = true;
    tvMode(true);
    native.mode('tv');
    if (!tab) T.tab('home', true);
    else show(active(), !cur || !cur.isConnected);
  };
  T.hide = function () {
    T.visible = false;
    tvMode(false);
    native.mode('site');
  };

  T.destroy = function () {
    for (const off of listeners) off();
    for (const k in stacks) for (const s of stacks[k]) drop(s);
    host.remove();
    hostCss.remove();
    modeCss.remove();
    tvMode(false);
    clearTimeout(toastTimer);
    delete window.__mtvApp;
  };

  let splashUp = true;
  const lift = () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => native.ready && native.ready(), 50)));
  T.splashDone = function () {
    if (!splashUp || window.__mtvPlay || T.launching) return;
    splashUp = false;
    lift();
  };

  async function settled(mk) {
    try { await mk._whenConfigured; } catch (e) {}
    if (mk.isAuthorized) return;
    await new Promise((resolve) => {
      let t = 0;
      const done = () => {
        clearTimeout(t);
        mk.removeEventListener('authReflectionDidComplete', done);
        mk.removeEventListener('authorizationStatusDidChange', done);
        resolve();
      };
      mk.addEventListener('authReflectionDidComplete', done);
      mk.addEventListener('authorizationStatusDidChange', done);
      t = setTimeout(done, 5000);
    });
  }

  let warmedAt = 0;
  T.warmConnections = function () {
    if (Date.now() - warmedAt < 30e3) return;
    warmedAt = Date.now();
    document.head.querySelectorAll('link[data-mtv-warm]').forEach((l) => l.remove());
    for (const hUrl of ['https://amp-api.music.apple.com', 'https://play.music.apple.com', 'https://play.itunes.apple.com',
      'https://aod-ssl.itunes.apple.com', 'https://universal-activity-service.itunes.apple.com']) {
      document.head.append(Object.assign(document.createElement('link'), { rel: 'preconnect', href: hUrl, crossOrigin: 'anonymous' }));
      document.head.lastChild.setAttribute('data-mtv-warm', '');
    }
  };
  function warmUp() {
    T.warmConnections();
    fetch('/includes/js-cdn/hls.js/current/hls.js/hls.js', { credentials: 'same-origin' }).catch(() => {});
    if (navigator.requestMediaKeySystemAccess) {
      navigator.requestMediaKeySystemAccess('com.widevine.alpha', [{ initDataTypes: ['cenc'],
        audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"', robustness: 'SW_SECURE_CRYPTO' }] }])
        .then((a) => a.createMediaKeys()).catch(() => {});
    }
  }

  const diag = (e) => { try { window.__mtv && __mtv.diag && __mtv.diag(e); } catch (x) {} };
  const mkState = (mk) => ({ signedIn: !!mk.isAuthorized, previewOnly: !!mk.previewOnly,
    site: mk.storefrontId, account: mk.storefrontCountryCode });

  const SF_KEY = 'mtv.account.storefront';
  async function checkStorefront(mk) {
    if (!mk.isAuthorized) return;
    try {
      const r = await T.send('GET', '/v1/me/storefront');
      const sf = String((r && r.data && r.data[0] && r.data[0].id) || '').toLowerCase();
      if (!/^[a-z]{2}$/.test(sf)) return;
      try { localStorage.setItem(SF_KEY, sf); } catch (e) {}
      const was = String(mk.storefrontId || '').toLowerCase();
      if (sf !== was) {
        diag({ ev: 'storefront', from: was, to: sf });
        try { mk.storefrontId = sf; } catch (e) {}
        if (String(mk.storefrontId).toLowerCase() === sf) rebuildScreens();
      }
      if (native.storefront) native.storefront(sf, String(mk.storefrontId || '').toLowerCase());
    } catch (e) { console.log('mtv storefront', e); }
  }
  function rebuildScreens() {
    cache.clear();
    for (const k of Object.keys(stacks)) {
      if (k === 'now') continue;
      for (const s of stacks[k]) drop(s);
      delete stacks[k];
    }
    if (tab !== 'now') { tab = null; if (T.visible && !signinEl) T.show(); }
  }
  async function storefrontThenPlay(mk) {
    let knownSf = null;
    try { knownSf = localStorage.getItem(SF_KEY); } catch (e) {}
    if (mk.isAuthorized && knownSf !== String(mk.storefrontId || '').toLowerCase()) await checkStorefront(mk);
    else checkStorefront(mk);
    T.flushPlay();
  }

  let signinEl = null, outTimer = 0;
  function signedOut(mk) {
    if (mk.isAuthorized || signinEl) return;
    if (mk.playbackState === 2) mk.pause();
    T.signin();
    T.toast(T.t('You were signed out - please sign in again'));
  }
  T.boot = async function () {
    const mk = T.mk();
    if (!mk) return setTimeout(T.boot, 300);
    if (T.booting) return;
    T.booting = true;
    try { native.status && native.status(T.t('Checking sign-in...')); } catch (e) {}
    await settled(mk);
    T.applyQuality(mk);
    T.applyAutoplay(mk);
    try { native.bgPlay && native.bgPlay(T.bgPlay()); } catch (e) {}
    diag(Object.assign({ ev: 'start', path: location.pathname }, mkState(mk)));
    T.on('playbackStateDidChange', onState);
    onState();
    T.on('authorizationStatusDidChange', () => {
      diag(Object.assign({ ev: mk.isAuthorized ? 'signed-in' : 'signed-out' }, mkState(mk)));
      clearTimeout(outTimer);
      if (!mk.isAuthorized) { outTimer = setTimeout(() => signedOut(mk), 3000); return; }
      cache.clear();
      if (signinEl) { signinEl.remove(); signinEl = null; nav.hidden = false; T.toast(T.t('Signed in')); }
      T.show();
      storefrontThenPlay(mk);
    });
    T.booted = true;
    setTimeout(warmUp, 2500);
    if (mk.isAuthorized) {
      try { native.status && native.status(T.t('Building Home...')); } catch (e) {}
      T.show();
    } else T.signin();
    storefrontThenPlay(mk);
  };

  T.signin = function () {
    T.visible = true;
    tvMode(true);
    native.mode('tv');
    const s = { name: 'signin', el: h('div', 'screen full'), page: h('div', 'page'), off: [] };
    s.el.append(s.page);
    for (const el of stage.children) el.hidden = true;
    stage.append(s.el);
    signinEl = s.el;
    nav.hidden = true;
    s.page.append(h('h1', { style: 'margin-top:150px;text-align:center' }, 'Koda'),
      h('div', { class: 'msg', style: 'text-align:center' }, T.t('The sign-in page opens: ↑ ↓ choose a field or button, OK to type or press.')),
      h('div', { class: 'row', style: 'display:flex;justify-content:center' },
        h('div', { class: 'btn f', onok: () => { T.hide(); T.mk().authorize().catch(() => {}); } }, T.t('Sign In'))));
    T.focus(s.page.querySelector('.f'));
    T.splashDone();
  };
})();
