// Home, Browse, Radio, Library, Search, Settings, and detail screens
(function () {
  'use strict';
  const T = window.__mtvApp;
  if (!T) return;
  const h = T.h, S = T.screens;
  const rel = (x, k) => (x && x.relationships && x.relationships[k] && Array.isArray(x.relationships[k].data) ? x.relationships[k].data : []);
  const attrs = (x) => (x && x.attributes) || {};
  const notVideo = (x) => !/music-videos|uploaded-videos/.test(x.type);

  T.css(`
.grid { display: flex; gap: 22px; padding: 14px 56px 18px; }
.cols2 { display: flex; gap: 14px; padding: 0 44px; }
.cols2 .item { flex: 1; min-width: 0; }

.spot { flex: none; width: var(--w, 300px); transition: transform .16s ease-out; }
.spot .lb { height: 58px; overflow: hidden; }
.spot .bd { font-size: 10px; font-weight: 700; letter-spacing: 1.1px; color: var(--muted); text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spot .tt { font-size: 15px; font-weight: 700; margin-top: 3px; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spot .st { font-size: 12px; color: var(--muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spot .art { position: relative; width: var(--w, 300px); height: calc(var(--w, 300px) / 1.78); border-radius: 14px; overflow: hidden; background: var(--card-bg); margin-top: 8px; }
.spot .art img, .spot .art .noart { width: 100%; height: 100%; object-fit: cover; }
.spot .blurb { position: absolute; left: 0; right: 0; bottom: 0; padding: 26px 10px 8px; font-size: 10.5px; line-height: 1.35; color: #fff;
  background: linear-gradient(transparent, rgba(0,0,0,.8)); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.spot.focus { transform: scale(1.06) translateY(-4px); }
.more .art { display: flex; align-items: center; justify-content: center; font-size: 30px; color: var(--muted); }

/* Library */
.libwrap { display: flex; align-items: flex-start; gap: 36px; padding: 8px 56px 0; }
.libside { width: 230px; flex: none; display: flex; flex-direction: column; gap: 4px; position: sticky; top: 112px; }
.libtab { padding: 11px 18px; border-radius: 12px; font-size: 17px; font-weight: 600; color: var(--fg);
  transition: background-color .14s, color .14s, transform .14s; }
.libtab.sel { background: var(--tab-sel-bg); color: var(--tab-sel-fg); }
.libtab.focus { background: #fff; color: #000; transform: scale(1.04); }
.libmain { flex: 1; min-width: 0; }
.libmain .grid { padding: 12px 0 22px; gap: 20px; }
.libmain .cols2 { padding: 0; }
.libmain .skel { padding: 12px 0; }

/* Playlist / Album detail */
.detail .side { position: fixed; left: 64px; top: 56px; width: 380px; }
.detail .side .cover { width: 380px; height: 380px; border-radius: 14px; overflow: hidden; background: var(--card-bg); }
.detail .side .cover img { width: 100%; height: 100%; object-fit: cover; }
.detail .page { margin-left: 492px; padding: 56px 56px 90px 0; }
.dhead { min-height: 176px; display: flex; flex-direction: column; justify-content: flex-start; }
.dhead .nm { font-size: 28px; font-weight: 700; line-height: 1.2; color: var(--fg); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.dhead .by { font-size: 21px; font-weight: 400; color: var(--muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dhead .meta { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: var(--muted); margin-top: 8px; }
.dhead .meta .ic { font-size: 16px; }
.dhead .nt { font-size: 13px; color: var(--muted); margin-top: 14px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 38px; }
.dbtns { display: flex; align-items: center; gap: 14px; margin: 18px 0 22px; }
.dbtns .btn { min-width: 128px; height: 44px; padding: 0 22px; border-radius: 12px; }
.dbtns .morebtn { margin-left: auto; width: 44px; height: 44px; min-width: 44px; padding: 0; border-radius: 50%; }
.detail .list { padding: 0; }
.detail .list .item { padding: 12px 18px; border-radius: 12px; }
.detail .list .item .nplay { display: none; font-size: 13px; }
.detail .list .item.focus .nnum { display: none; }
.detail .list .item.focus .nplay { display: inline-flex; color: #000; }

/* Artist detail */
.hero { position: relative; height: 280px; margin: -112px 0 24px; overflow: hidden; }
.hero img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; }
.hero .sh { position: absolute; inset: 0; background: linear-gradient(rgba(0,0,0,.15), rgba(0,0,0,.45) 60%, rgba(0,0,0,.85)); }
.hero .tx { position: absolute; left: 56px; right: 56px; bottom: 20px; }
.hero .nm { font-size: 42px; font-weight: 800; letter-spacing: -.6px; color: #fff; }
.hero .fx { font-size: 13.5px; color: rgba(255,255,255,.78); margin-top: 4px; }
.bio { margin: 0 56px 18px; font-size: 13.5px; line-height: 1.5; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; max-width: 780px; }

/* Search */
.sbox { margin: 12px 56px 26px; width: calc(100% - 112px); height: 56px; border-radius: 14px; background: transparent;
  display: flex; align-items: center; gap: 14px; padding: 0 20px; font-size: 20px; font-weight: 500; color: var(--muted);
  transition: background-color .16s, color .16s, transform .16s; }
.sbox .ic { font-size: 20px; }
.sbox.focus, .sbox.editing { background: #fff; color: #000; transform: scale(1.008); }
.sbox input { background: transparent; border: none; outline: none; flex: 1; color: var(--fg); font-size: 20px; font-weight: 500; caret-color: #000; font-family: inherit; }
.sbox.focus input, .sbox.editing input { color: #000; }
.sbox input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; display: none; }
.sbox input::placeholder { color: var(--muted); }
.sbox.focus input::placeholder, .sbox.editing input::placeholder { color: rgba(0,0,0,.48); }
.rec-hd { display: flex; align-items: center; justify-content: space-between; margin: 4px 56px 12px; }
.rec-hd h2 { margin: 0; }
.rec-card { flex: none; display: flex; align-items: center; gap: 14px; width: 270px; padding: 10px 14px; border-radius: 14px;
  background: var(--surface); color: var(--fg); transition: background-color .14s, color .14s, transform .16s; }
.rec-card.focus { background: #fff; color: #000; transform: scale(1.05); }
.rec-card .rart { width: 54px; height: 54px; border-radius: 10px; overflow: hidden; flex: none; background: var(--card-bg);
  display: flex; align-items: center; justify-content: center; font-size: 22px; color: var(--muted); }
.rec-card.round .rart { border-radius: 50%; }
.rec-card .rart img, .rec-card .rart .noart { width: 100%; height: 100%; object-fit: cover; }
.rec-card .rtx { flex: 1; min-width: 0; }
.rec-card .rt1 { font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rec-card .rt2 { font-size: 12.5px; color: var(--muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rec-card.focus .rt2, .rec-card.focus .rart { color: rgba(0,0,0,.6); }

/* Settings */
.sethead { text-align: center; font-size: 22px; font-weight: 700; color: var(--muted); margin: 8px 0 36px; }
.setwrap { display: flex; align-items: center; justify-content: center; gap: 84px; padding: 10px 64px 40px; }
.settile { width: 270px; height: 184px; border-radius: 38px; background: #FA243C;
  display: flex; align-items: center; justify-content: center; color: #fff; flex: none; }
.settile img { width: 204px; height: auto; display: block; }
.setlist { width: 520px; display: flex; flex-direction: column; gap: 10px; }
.setrow { display: flex; align-items: center; justify-content: space-between; padding: 15px 20px; border-radius: 12px;
  background: var(--surface); color: var(--fg); font-size: 16px; font-weight: 500;
  transition: background-color .14s, color .14s, transform .14s; }
.setrow .val { color: var(--muted); font-size: 15px; display: inline-flex; align-items: center; gap: 6px; }
.setrow .val .ic { font-size: 14px; }
.setrow.focus { background: #fff; color: #000; transform: scale(1.03); }
.setrow.focus .val { color: rgba(0,0,0,.55); }
`);

  // shared helpers

  function songShelf(title, songs, opts) {
    const shelf = T.shelf(title, songs, Object.assign({ w: 185 }, opts || {}));
    if (!shelf) return null;
    [...shelf.querySelectorAll('.card')].forEach((c, i) => { c._onok = () => T.playSongs(songs, i); });
    return shelf;
  }

  T.playSongs = async function (songs, i) {
    const mk = T.mk(), el = T.cur();
    T.busy(true, el);
    try {
      mk.shuffleMode = 0;
      await mk.setQueue({ songs: songs.map((x) => x.id), startWith: i || 0, startPlaying: true });
      if (mk.playbackState !== 2) await mk.play();
      T.onPlay && T.onPlay(songs[i || 0]);
    } catch (e) {
      console.log('mtv playSongs', e);
      T.play(songs[i || 0]);
    } finally {
      T.busy(false, el);
    }
  };

  function spotCard(el) {
    const a = attrs(el), ct = rel(el, 'contents')[0];
    if (!ct) return null;
    const ca = attrs(ct), ea = Object.assign({}, ca.editorialArtwork, a.editorialArtwork);
    const wide = ea.subscriptionHero || ea.superHeroWide || ea.storeFlowcase || ea.staticDetailSquare || ca.artwork || a.artwork;
    const notes = ca.editorialNotes || {};
    return h('div', { class: 'spot f', onok: () => T.activate(ct), onhold: () => T.itemMenu(ct) },
      h('div', 'lb', h('div', 'bd', a.designBadge || (ct.type === 'stations' ? T.t('Radio') : '')),
        h('div', 'tt', T.title(ct)), h('div', 'st', ca.artistName || ca.curatorName || notes.tagline || '')),
      h('div', { class: 'art', style: 'background:' + T.color(wide) },
        T.img(T.art(wide, 600, 338)), a.designTag || notes.short ? h('div', 'blurb', T.plain(a.designTag || notes.short)) : null));
  }

  function spotShelf(title, els) {
    const cards = els.map(spotCard).filter(Boolean);
    if (!cards.length) return null;
    return h('section', 'shelf row', title ? h('h2', null, title) : null,
      h('div', 'vp', h('div', { class: 'track', style: '--w:300px' }, cards)));
  }

  function moreCard(item) {
    return h('div', { class: 'card more f', onok: () => T.open('room', { item }) },
      h('div', 'art', T.icon('chevron')), h('div', 't1', T.t('More')));
  }

  function editorial(children) {
    const out = [];
    for (const k of children) {
      const a = attrs(k), title = a.name || a.title || '';
      const kids = rel(k, 'children'), contents = rel(k, 'contents').filter(notVideo);
      if (kids.length && rel(kids[0], 'contents').length) { out.push(spotShelf(title, kids)); continue; }
      if (!contents.length) continue;
      if (contents.every((x) => x.type === 'songs')) { out.push(songShelf(title, contents)); continue; }
      const shelf = T.shelf(title, contents, { w: 185 });
      if (shelf && k.type === 'editorial-elements' && contents.length >= 10) shelf.querySelector('.track').append(moreCard(k));
      out.push(shelf);
    }
    return out.filter(Boolean);
  }

  function grid(items, n, w) {
    const rows = [];
    for (let i = 0; i < items.length; i += n) {
      rows.push(h('div', { class: 'grid row', style: '--w:' + w + 'px' }, items.slice(i, i + n).map((x) => T.card(x, { w }))));
    }
    return rows;
  }

  function load(s, fn) {
    T.loading(s);
    const run = () => fn().then((nodes) => {
      s.page.replaceChildren(...[].concat(nodes).flat(Infinity).filter(Boolean));
      if (!s.page.querySelector('.f')) T.empty(s, T.t('Nothing here yet'));
      T.ready(s);
    }).catch((e) => T.fail(s, e, () => { T.loading(s); run(); }));
    run();
  }

  // tabs

  S.home = function (s) {
    load(s, async () => {
      const recs = (await T.api('/v1/me/recommendations', { limit: 20, 'include[personal-recommendation]': 'contents' }, 0, true)).data || [];
      const rows = recs.map((r) => ({ title: T.title(r), kind: attrs(r).kind, items: rel(r, 'contents').filter(notVideo) }))
        .filter((r) => r.items.length);
      const seen = new Set(), picks = [];
      for (const r of rows) {
        if (r.kind !== 'music-recommendations' || /made for you/i.test(r.title)) continue;
        const x = r.items.find((i) => !seen.has(i.id));
        if (x) { seen.add(x.id); picks.push(Object.assign({}, x, { _sub: r.title })); }
        if (picks.length >= 10) break;
      }
      const out = [];
      if (picks.length >= 3) {
        const shelf = T.shelf(T.t('Top Picks for You'), picks, { w: 220 });
        [...shelf.querySelectorAll('.t2')].forEach((t, i) => { t.textContent = picks[i]._sub; });
        out.push(shelf);
      }
      for (const r of rows) out.push(T.shelf(r.title, r.items, { w: /made for you/i.test(r.title) ? 200 : 185 }));
      return out;
    });
  };

  S.browse = function (s) {
    load(s, async () => {
      const g = (await T.api('/v1/editorial/{sf}/groupings', { name: 'music', platform: 'web', include: 'tabs',
        extend: 'editorialArtwork', 'art[url]': 'f', 'limit[contents]': 12 }, 0, true)).data[0];
      return editorial(rel(rel(g, 'tabs')[0], 'children'));
    });
  };

  S.radio = function (s) {
    load(s, async () => {
      let kids = [];
      try {
        const res = await T.api('/v1/editorial/{sf}/groupings', { name: 'radio', platform: 'web', include: 'tabs',
          extend: 'editorialArtwork', 'art[url]': 'f', 'limit[contents]': 12 }, 0, true);
        const g = res && res.data && res.data[0];
        const firstTab = g && rel(g, 'tabs')[0];
        kids = rel(firstTab, 'children').filter((k) => !/watch interviews/i.test(attrs(k).name || ''));
      } catch (e) { console.log('mtv radio grouping', e); }
      if (kids.length) return editorial(kids);
      try {
        const st = (await T.api('/v1/catalog/{sf}/stations', { limit: 25 })).data || [];
        if (st.length) return grid(st, 5, 185);
      } catch (e) { console.log('mtv radio stations', e); }
      return [h('div', 'msg', T.t('Nothing here yet'))];
    });
  };

  S.room = function (s, p) {
    const x = p.item;
    load(s, async () => {
      const out = [h('h1', null, T.title(x) || attrs(x).name || '')];
      let items = rel(x, 'contents').filter(notVideo);
      try {
        const r = (await T.api('/v1/editorial/{sf}/rooms/' + x.id, { include: 'contents', extend: 'editorialArtwork',
          'limit[contents]': 100, platform: 'web' })).data[0];
        if (r) { out[0].textContent = T.title(r) || out[0].textContent; items = rel(r, 'contents').filter(notVideo); }
      } catch (e) { console.log('mtv room', e); }
      if (items.every((i) => i.type === 'songs')) out.push(songShelf('', items));
      else out.push(...grid(items, 4, 185));
      return out;
    });
  };

  const LIB = [
    ['playlists', T.t('Playlists'), '/v1/me/library/playlists', { limit: 100, include: 'catalog' }],
    ['songs', T.t('Songs'), '/v1/me/library/songs', { limit: 100 }],
    ['recent', T.t('Recently Added'), '/v1/me/library/recently-added', { limit: 25 }],
    ['albums', T.t('Albums'), '/v1/me/library/albums', { limit: 100 }],
    ['artists', T.t('Artists'), '/v1/me/library/artists', { limit: 100, include: 'catalog' }],
  ];
  S.library = function (s) {
    const side = h('div', 'libside');
    const main = h('div', 'libmain');
    const wrap = h('div', 'libwrap', side, main);
    s.page.append(wrap);

    let section = null;
    const tabBtns = LIB.map(([id, label]) => {
      const btn = h('div', { class: 'libtab f', onok: () => pick(id, btn), onfocus: () => {
        if (section !== id) pick(id, btn);
      } }, label);
      return btn;
    });
    side.append(...tabBtns);

    s.onkey = (k) => {
      const cur = T.cur();
      if (!cur || !s.el.contains(cur) || T.inNav()) return false;
      const inSide = side.contains(cur);
      if (inSide) {
        const idx = tabBtns.indexOf(cur);
        if (k === 'up') {
          if (idx > 0) T.focus(tabBtns[idx - 1]);
          else T.focusNav();
          return true;
        }
        if (k === 'down') {
          if (idx < tabBtns.length - 1) T.focus(tabBtns[idx + 1]);
          return true;
        }
        if (k === 'right') {
          const firstRight = main.querySelector('.f');
          if (firstRight) T.focus(firstRight);
          return true;
        }
        return false;
      }
      if (k === 'left') {
        const row = cur.closest('.row');
        const list = row ? [...row.querySelectorAll('.f')] : [];
        if (!row || list.indexOf(cur) <= 0) {
          const activeTab = side.querySelector('.libtab.sel') || tabBtns[0];
          T.focus(activeTab);
          return true;
        }
      }
      if (k === 'up') {
        const rows = [...main.querySelectorAll('.row')];
        if (rows.length && cur.closest('.row') === rows[0]) T.scrollTop(s);
      }
      return false;
    };

    function pick(id, chip) {
      section = id;
      tabBtns.forEach((c, i) => c.classList.toggle('sel', LIB[i][0] === id));
      const [, , path, params] = LIB.find((l) => l[0] === id);
      main.replaceChildren(h('div', 'skel', [1, 2, 3, 4].map(() => h('div'))));
      if (chip) T.busy(true, chip);
      T.api(path, params, 60e3).finally(() => chip && T.busy(false, chip)).then(async (r) => {
        if (section !== id) return;
        let items = (r.data || []).filter(notVideo);
        if (id === 'artists') items = await withArtistArt(items);
        if (!items.length) return main.replaceChildren(h('div', 'msg', T.t('Empty')));
        if (id === 'songs') {
          main.replaceChildren(h('div', 'list', items.map((x, i) => songRow(x, i, () => T.playSongs(items, i), { art: true, row: true, album: true }))));
        } else {
          main.replaceChildren(...grid(items, 3, 185));
          if (id === 'playlists') fillPlaylistArt(items, main);
        }
        T.ready(s);
      }).catch((e) => main.replaceChildren(h('div', 'msg err', T.t('Couldn\'t load: ') + T.plain(e && (e.errorCode || e.message)))));
    }
    pick('playlists');
    T.ready(s);
  };

  function fillPlaylistArt(items, container) {
    const cards = [...container.querySelectorAll('.card')];
    items.forEach(async (x, idx) => {
      const a = attrs(x), cat = rel(x, 'catalog')[0];
      if (a.artwork || (cat && attrs(cat).artwork)) return;
      const card = cards[idx], artBox = card && card.querySelector('.art');
      if (!artBox) return;
      try {
        const base = /^p\./.test(x.id) ? '/v1/me/library/playlists/' + x.id : '/v1/catalog/{sf}/playlists/' + x.id;
        const r = await T.api(base + '/tracks', { limit: 1, include: /^p\./.test(x.id) ? 'catalog' : undefined }, 60e3);
        const tr = (r && r.data && r.data[0]) || null;
        const trArt = tr && (attrs(tr).artwork || (rel(tr, 'catalog')[0] && attrs(rel(tr, 'catalog')[0]).artwork));
        const url = T.art(trArt, 370, 370);
        if (!url) return;
        x.attributes = Object.assign({}, x.attributes, { artwork: trArt });
        artBox.style.background = T.color(trArt);
        artBox.replaceChildren(T.img(url));
      } catch (e) {}
    });
  }

  async function withArtistArt(items) {
    const ids = items.map((x) => rel(x, 'catalog')[0] && rel(x, 'catalog')[0].id).filter(Boolean);
    const art = {};
    for (let i = 0; i < ids.length; i += 20) {
      try {
        const r = await T.api('/v1/catalog/{sf}/artists', { ids: ids.slice(i, i + 20).join(',') });
        for (const a of r.data || []) art[a.id] = attrs(a).artwork;
      } catch (e) { break; }
    }
    return items.map((x) => {
      const c = rel(x, 'catalog')[0];
      return c ? Object.assign({}, c, { attributes: Object.assign({}, attrs(c), { artwork: art[c.id] || attrs(c).artwork }) }) : x;
    });
  }

  function twoColumns(songs, onok) {
    const rows = [];
    for (let i = 0; i < songs.length; i += 2) {
      rows.push(h('div', 'cols2 row', songs.slice(i, i + 2).map((x, j) => songRow(x, i + j, onok, { art: true }))));
    }
    return rows;
  }

  function songRow(x, i, onok, opt) {
    const a = attrs(x);
    opt = opt || {};
    return h('div', { class: 'item f' + (opt.row ? ' row' : ''), 'data-id': x.id, 'data-cid': (a.playParams && a.playParams.catalogId) || '',
      onok: () => onok(x, i), onhold: () => T.itemMenu(x), onfocus: opt.onfocus },
      opt.num ? h('span', 'n', h('span', 'nnum', opt.num === 'seq' ? i + 1 : (a.trackNumber || i + 1)), h('span', 'nplay', T.icon('play'))) : null,
      opt.art ? T.img(T.art(a.artwork, 84), 'th') : null,
      h('div', 'tx', h('div', 'a', a.name || '', a.contentRating === 'explicit' ? T.icon('explicit', 'ex') : null),
        opt.sub !== false ? h('div', 'b', [a.artistName, opt.album ? a.albumName : null].filter(Boolean).join(' - ')) : null),
      h('span', 'd', a.durationInMillis ? T.dur(a.durationInMillis) : ''));
  }
  T.songRow = songRow;

  function markNow(s) {
    const upd = () => {
      const np = T.mk().nowPlayingItem;
      const id = np && np.id, cid = np && (np.songId || (np.attributes && np.attributes.playParams && np.attributes.playParams.catalogId));
      s.el.querySelectorAll('.item[data-id]').forEach((r) => r.classList.toggle('now', !!id && (r.dataset.id === id || r.dataset.id === cid || r.dataset.cid === id)));
    };
    T.on('nowPlayingItemDidChange', upd, s);
    upd();
  }

  // search

  S.search = function (s) {
    const RECENT_KEY = 'mtv.recentSearch';
    const placeholder = 'Artists, Songs, Lyrics, and More';
    const input = h('input', { type: 'text', placeholder, enterkeyhint: 'search' });
    const label = h('span', null, placeholder);
    const box = h('div', { class: 'sbox f row', onok: edit }, T.icon('search'), label);
    const body = h('div');
    s.page.append(box, body);
    let timer = 0, seq = 0, editing = false, sessionTerm = '', sessionEntityClicked = false;

    const TYPE_LABEL = {
      artists: 'Artist', albums: 'Album', playlists: 'Playlist',
      stations: 'Station', songs: 'Song',
    };
    const entryKey = (e) => (e.k === 'item' ? e.type + ':' + e.id : 'q:' + String(e.q || '').toLowerCase());
    function getRecent() {
      try {
        const a = JSON.parse(localStorage.getItem(RECENT_KEY));
        return Array.isArray(a) ? a.filter((e) => e && (e.k === 'item' ? e.item && e.id : e.k === 'q' && e.q)) : [];
      } catch (e) { return []; }
    }
    function saveRecent(list) {
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 12))); } catch (e) {}
    }
    function saveQuery(term) {
      const q = String(term || '').trim();
      if (q.length < 2) return;
      const entry = { k: 'q', q };
      const k = entryKey(entry);
      saveRecent([entry, ...getRecent().filter((e) => entryKey(e) !== k)]);
    }
    function saveEntity(x) {
      if (!x || !x.id) return;
      sessionEntityClicked = true;
      const a = attrs(x);
      const entry = {
        k: 'item',
        id: x.id,
        type: x.type || 'songs',
        title: T.title(x) || a.name || '',
        sub: TYPE_LABEL[x.type] || a.artistName || '',
        item: {
          id: x.id,
          type: x.type || 'songs',
          attributes: {
            name: a.name,
            artistName: a.artistName,
            curatorName: a.curatorName,
            artwork: a.artwork,
          },
        },
      };
      const k = entryKey(entry);
      const dropQ = sessionTerm ? 'q:' + sessionTerm.toLowerCase() : null;
      saveRecent([entry, ...getRecent().filter((e) => entryKey(e) !== k && (!dropQ || entryKey(e) !== dropQ))]);
    }
    function removeRecent(entry) {
      const k = entryKey(entry);
      saveRecent(getRecent().filter((e) => entryKey(e) !== k));
    }
    function clearRecent() {
      try { localStorage.removeItem(RECENT_KEY); } catch (e) {}
      showRecent();
      T.focus(box);
    }
    function pickQuery(q) {
      input.value = q;
      box.replaceChildren(T.icon('search'), input);
      run(q, true);
    }
    function openEntity(entry) {
      saveRecent([entry, ...getRecent().filter((e) => entryKey(e) !== entryKey(entry))]);
      T.activate(entry.item);
    }
    function showRecent() {
      sessionTerm = '';
      sessionEntityClicked = false;
      const list = getRecent();
      if (!list.length) return body.replaceChildren();
      const cards = list.map((e) => {
        if (e.k === 'item') {
          const isArtist = /artists/.test(e.type);
          const art = e.item && e.item.attributes && e.item.attributes.artwork;
          return h('div', {
            class: 'rec-card f' + (isArtist ? ' round' : ''),
            onok: () => openEntity(e),
            onhold: () => T.menu(e.title, [
              { label: 'Open', run: () => openEntity(e) },
              { label: 'Remove from History', run: () => { removeRecent(e); showRecent(); } },
            ]),
          },
            h('div', { class: 'rart', style: art ? 'background:' + T.color(art) : '' },
              art ? T.img(T.art(art, 120, 120)) : T.icon('note')),
            h('div', 'rtx',
              h('div', 'rt1', e.title),
              e.sub ? h('div', 'rt2', e.sub) : null));
        }
        return h('div', {
          class: 'rec-card f',
          onok: () => pickQuery(e.q),
          onhold: () => T.menu(e.q, [
            { label: 'Search', run: () => pickQuery(e.q) },
            { label: 'Remove from History', run: () => { removeRecent(e); showRecent(); } },
          ]),
        },
          h('div', 'rart', T.icon('search')),
          h('div', 'rtx',
            h('div', 'rt1', e.q),
            h('div', 'rt2', 'Search')));
      });
      body.replaceChildren(
        h('div', 'rec-hd row',
          h('h2', null, 'Recent Searches'),
          h('div', { class: 'btn f', onok: clearRecent }, 'Clear History')),
        h('section', 'shelf row',
          h('div', 'vp', h('div', 'track', cards))));
    }

    function edit() {
      if (!editing) {
        editing = true;
        box.classList.add('editing');
        box.replaceChildren(T.icon('search'), input);
      }
      input.focus({ preventScroll: true });
      const len = input.value.length;
      try { input.setSelectionRange(len, len); } catch (e) {}
      requestAnimationFrame(() => {
        const r = input.getBoundingClientRect();
        T.native.keyboard(r.left + r.width / 2, r.top + r.height / 2);
      });
    }
    function stop() {
      if (!editing) return;
      editing = false;
      box.classList.remove('editing');
      input.blur();
      if (!input.value) box.replaceChildren(T.icon('search'), label);
    }
    s.onhide = stop;
    box._onkey = (k) => {
      if (k === 'back' && editing && document.activeElement) { stop(); return true; }
      if (k === 'down') {
        const t = input.value.trim();
        if (t.length >= 2 && !sessionEntityClicked && body.querySelector('.f')) saveQuery(t);
        stop();
      } else if (k === 'up') {
        stop();
      }
      return false;
    };
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const val = input.value.trim();
      if (!val) { ++seq; showRecent(); return; }
      timer = setTimeout(() => run(val, false), 400);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const t = input.value.trim();
      if (t.length >= 2) run(t, true);
      stop();
    });

    function hookShelf(shelf, items) {
      if (!shelf) return null;
      [...shelf.querySelectorAll('.card')].forEach((c, i) => {
        const orig = c._onok;
        c._onok = () => { saveEntity(items[i]); orig && orig(); };
      });
      return shelf;
    }

    async function run(term, saveNow) {
      const my = ++seq;
      if (term.length < 2) return showRecent();
      if (term !== sessionTerm) { sessionTerm = term; sessionEntityClicked = false; }
      try {
        const r = (await T.api('/v1/catalog/{sf}/search', { term, types: 'artists,songs,albums,playlists,stations', limit: 15 })).results || {};
        if (my !== seq) return;
        if (saveNow && !sessionEntityClicked) saveQuery(term);
        const songs = (r.songs && r.songs.data) || [];
        const artists = (r.artists && r.artists.data) || [];
        const albums = (r.albums && r.albums.data) || [];
        const playlists = (r.playlists && r.playlists.data) || [];
        const stations = (r.stations && r.stations.data) || [];
        const nodes = [
          artists.length ? hookShelf(T.shelf(T.t('Artists'), artists, { w: 150, round: true }), artists) : null,
          songs.length ? h('h2', { style: 'margin-top:10px' }, T.t('Songs')) : null,
          songs.length ? h('div', 'list', twoColumns(songs.slice(0, 10), (x) => { saveEntity(x); T.play(x); })) : null,
          albums.length ? hookShelf(T.shelf(T.t('Albums'), albums, { w: 185 }), albums) : null,
          playlists.length ? hookShelf(T.shelf(T.t('Playlists'), playlists, { w: 185 }), playlists) : null,
          stations.length ? hookShelf(T.shelf(T.t('Stations'), stations, { w: 185 }), stations) : null,
        ].filter(Boolean);
        body.replaceChildren(...(nodes.length ? nodes : [h('div', 'msg', T.t('No results'))]));
      } catch (e) {
        if (my === seq) body.replaceChildren(h('div', 'msg err', T.t('Search failed: ') + T.plain(e && (e.errorCode || e.message))));
      }
    }
    showRecent();
    T.ready(s);
  };

  // settings

  S.settings = function (s) {
    const mk = T.mk();
    const langName = (T.LANGS.find((l) => l[0] === T.lang) || [T.lang, T.lang])[1];
    const themeLabel = () => (T.theme() === 'light' ? 'Light' : 'Dark');
    const qualityLabel = () => (T.quality() === 'standard' ? 'Standard (64 kbps AAC)' : 'High (256 kbps AAC)');
    const onOff = (b) => (b ? 'On' : 'Off');
    const row = (label, valText, chevron, run) => {
      const valEl = valText ? h('span', 'val', valText, chevron ? T.icon('chevron') : null) : (chevron ? h('span', 'val', T.icon('chevron')) : null);
      return h('div', { class: 'setrow f row', onok: run }, h('span', null, label), valEl);
    };
    const setVal = (r, txt) => { r.querySelector('.val').firstChild.textContent = txt; };
    const themeRow = row('Theme', themeLabel(), true, () => T.menu('Theme', [
      { label: 'Dark', on: T.theme() === 'dark', run: () => { T.setTheme('dark'); setVal(themeRow, 'Dark'); } },
      { label: 'Light', on: T.theme() === 'light', run: () => { T.setTheme('light'); setVal(themeRow, 'Light'); } },
    ]));
    const qualityRow = row('Audio Quality', qualityLabel(), true, () => T.menu('Audio Quality (Web AAC)', [
      { label: 'High (256 kbps AAC)', on: T.quality() === 'high', run: () => { T.setQuality('high'); setVal(qualityRow, 'High (256 kbps AAC)'); } },
      { label: 'Standard (64 kbps AAC)', on: T.quality() === 'standard', run: () => { T.setQuality('standard'); setVal(qualityRow, 'Standard (64 kbps AAC)'); } },
    ]));
    const autoplayRow = row('Autoplay', onOff(T.autoplay()), false, () => {
      const next = !T.autoplay();
      T.setAutoplay(next);
      setVal(autoplayRow, onOff(next));
    });
    const bgRow = row('Background Play', onOff(T.bgPlay()), false, () => {
      const next = !T.bgPlay();
      T.setBgPlay(next);
      setVal(bgRow, onOff(next));
    });
    s.page.append(
      h('div', 'sethead', T.t('Settings')),
      h('div', 'setwrap',
        h('div', 'settile', h('img', { src: 'data:image/png;base64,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', alt: 'Koda' })),
        h('div', 'setlist',
          row(T.t('Language'), langName, true, () => T.menu(T.t('Language'), T.LANGS.map(([id, name]) => (
            { label: name, on: id === T.lang, run: () => { if (id !== T.lang) T.setLang(id); } })))),
          themeRow,
          qualityRow,
          autoplayRow,
          bgRow,
          row(T.t('Refresh data'), null, false, () => { T.forget(''); T.toast(T.t('Cache cleared')); }),
          row(T.t('Sign out'), null, false, () => T.menu(T.t('Sign out?'), [
            { label: T.t('Cancel'), run: () => {} },
            { label: T.t('Sign Out'), run: () => mk.unauthorize().then(() => location.reload()) }])))));
    T.ready(s);
  };

  // detail pages

  T.prefetch = function (x) {
    const quiet = (p) => p.catch(() => {});
    if (x.type === 'albums' && /^\d+$/.test(x.id)) {
      quiet(T.api('/v1/catalog/{sf}/albums/' + x.id, { include: 'artists' }));
      quiet(T.api('/v1/catalog/{sf}/albums/' + x.id + '/tracks', { limit: 100 }));
    } else if (x.type === 'playlists' || x.type === 'library-playlists') {
      const lib = /^p\./.test(x.id);
      const base = lib ? '/v1/me/library/playlists/' + x.id : '/v1/catalog/{sf}/playlists/' + x.id;
      quiet(T.api(base, {}));
      quiet(T.api(base + '/tracks', { limit: 100, include: lib ? 'catalog' : undefined }));
    }
  };

  function detailFrame(s, x, by) {
    s.el.classList.add('detail');
    s.hideNav = true;
    const a = attrs(x);
    let baseCover = T.art(a.artwork, 760);
    const coverBox = h('div', { class: 'cover', style: 'background:' + T.color(a.artwork) }, T.img(baseCover));
    const setCover = (url, isBase) => {
      if (isBase && url) baseCover = url;
      const next = url || baseCover || '';
      if (!next) return;
      const curImg = coverBox.querySelector('img');
      if (curImg) {
        if (curImg.getAttribute('src') !== next) curImg.src = next;
      } else {
        coverBox.replaceChildren(T.img(next));
      }
    };
    const side = h('div', 'side', coverBox);
    const head = h('div', 'dhead',
      h('div', 'nm', T.title(x)),
      h('div', 'by', by || ''),
      h('div', 'meta'),
      h('div', 'nt', T.plain(T.notes(a))));
    s.el.insertBefore(side, s.page);
    return { side, head, setCover };
  }

  function actions(x, onfocus) {
    return h('div', 'dbtns row',
      h('div', { class: 'btn f', onok: () => T.play(x), onfocus }, T.icon('play'), T.t('Play')),
      h('div', { class: 'btn f', onok: () => T.play(x, { shuffle: true }), onfocus }, T.icon('shuffle'), T.t('Shuffle')),
      h('div', { class: 'btn morebtn f', onok: () => T.itemMenu(x), onfocus }, T.icon('more')));
  }

  S.album = function (s, p) {
    let x = p.item;
    const { head, setCover } = detailFrame(s, x, attrs(x).artistName);
    const resetCover = () => setCover(null);
    load(s, async () => {
      if (/^l\./.test(x.id)) {
        const lib = (await T.api('/v1/me/library/albums/' + x.id, { include: 'catalog,tracks' })).data[0];
        const c = rel(lib, 'catalog')[0];
        if (c) x = c;
        else {
          const libTracks = rel(lib, 'tracks');
          s.detailId = lib.id;
          s.detailName = attrs(lib).name || '';
          head.querySelector('.meta').replaceChildren(libTracks.length + T.t(' songs') + ' · ' + T.qualityBadge());
          return [head, actions(lib, resetCover), h('div', 'list', libTracks.map((t, i) => songRow(t, i, (_, j) => T.play(lib, { startWith: j }),
            { num: true, sub: false, row: true, onfocus: () => setCover(T.art(attrs(t).artwork, 760)) })))];
        }
      }
      const [al, tr] = await Promise.all([
        T.api('/v1/catalog/{sf}/albums/' + x.id, { include: 'artists' }),
        T.api('/v1/catalog/{sf}/albums/' + x.id + '/tracks', { limit: 100 }),
      ]);
      const album = al.data[0], a = attrs(album);
      s.detailId = album.id;
      s.detailName = a.name || '';
      const tracks = (tr.data || []).filter((t) => t.type === 'songs');
      const metaStr = [(a.genreNames || [])[0], String(a.releaseDate || '').slice(0, 4), tracks.length + T.t(' songs')].filter(Boolean).join(' · ');
      head.querySelector('.meta').replaceChildren((metaStr ? metaStr + ' · ' : '') + T.qualityBadge());
      head.querySelector('.nt').textContent = T.plain(T.notes(a));
      const artist = rel(album, 'artists')[0];
      if (artist) head.querySelector('.by').textContent = a.artistName || '';
      const list = tracks.map((t, i) => songRow(t, i, (_, j) => T.play(album, { startWith: j }),
        { num: true, sub: attrs(t).artistName !== a.artistName, row: true, onfocus: () => setCover(T.art(attrs(t).artwork, 760)) }));
      const out = [head, actions(album, resetCover), h('div', 'list', list)];
      if (artist) out.push(h('div', { class: 'dbtns row', style: 'margin-top:16px' },
        h('div', { class: 'btn f', onok: () => T.open('artist', { item: artist }), onfocus: resetCover }, T.t('About ') + a.artistName)));
      markNow(s);
      return out;
    });
  };

  S.playlist = function (s, p) {
    const x = p.item;
    const { head, setCover } = detailFrame(s, x, attrs(x).curatorName || (rel(x, 'catalog')[0] && attrs(rel(x, 'catalog')[0]).curatorName));
    const resetCover = () => setCover(null);
    load(s, async () => {
      const lib = /^p\./.test(x.id);
      const base = lib ? '/v1/me/library/playlists/' + x.id : '/v1/catalog/{sf}/playlists/' + x.id;
      const pl = (await T.api(base, {})).data[0];
      let tracks = [], next = base + '/tracks', guard = 0;
      while (next && guard++ < 5) {
        const r = await T.api(next, next.includes('offset') ? {} : { limit: 100, include: lib ? 'catalog' : undefined });
        tracks = tracks.concat(r.data || []);
        next = r.next;
      }
      tracks = tracks.filter(notVideo);
      const a = attrs(pl);
      if (!a.artwork && tracks[0]) {
        const firstArt = T.art(attrs(tracks[0]).artwork, 760);
        if (firstArt) setCover(firstArt, true);
      }
      head.querySelector('.meta').replaceChildren(tracks.length + T.t(' songs') + ' · ' + T.qualityBadge());
      if (T.notes(a)) head.querySelector('.nt').textContent = T.plain(T.notes(a));
      const list = tracks.map((t, i) => songRow(t, i, (_, j) => T.play(pl, { startWith: j }),
        { num: 'seq', row: true, album: true, onfocus: () => setCover(T.art(attrs(t).artwork, 760)) }));
      markNow(s);
      return [head, actions(pl, resetCover), h('div', 'list', list)];
    });
  };

  S.artist = function (s, p) {
    let x = p.item;
    load(s, async () => {
      if (/^r\./.test(x.id)) {
        const lib = (await T.api('/v1/me/library/artists/' + x.id, { include: 'catalog' })).data[0];
        x = rel(lib, 'catalog')[0] || x;
      }
      const r = (await T.api('/v1/catalog/{sf}/artists/' + x.id, {
        views: 'top-songs,latest-release,full-albums,singles,featured-playlists,similar-artists',
        extend: 'editorialArtwork,artistBio,bornOrFormed,origin',
      })).data[0];
      const a = attrs(r), v = r.views || {};
      s.detailId = r.id;
      s.detailName = a.name || '';
      const view = (k) => (v[k] && v[k].data) || [];
      async function allView(k) {
        const block = v[k];
        if (!block) return [];
        let items = (block.data || []).slice();
        let next = block.next, guard = 0;
        while (next && guard++ < 15) {
          try {
            const more = await T.api(next, { limit: 100 });
            const d = (more && more.data) || [];
            if (!d.length) break;
            items = items.concat(d);
            next = more.next;
          } catch (e) { break; }
        }
        return items;
      }
      const [fullAlbums, singles] = await Promise.all([allView('full-albums'), allView('singles')]);
      const ea = a.editorialArtwork || {};
      const heroArt = ea.superHeroWide || ea.storeFlowcase || a.artwork;
      const facts = [a.origin, a.bornOrFormed, (a.genreNames || [])[0]].filter(Boolean).join(' · ');
      const top = view('top-songs');
      return [
        h('div', 'hero', T.img(T.art(heroArt, 1920, 560)), h('div', 'sh'),
          h('div', 'tx', h('div', 'nm', a.name), facts ? h('div', 'fx', facts) : null)),
        a.artistBio || T.notes(a) ? h('div', 'bio', T.plain(a.artistBio || T.notes(a))) : null,
        top.length ? h('div', { class: 'dbtns row', style: 'margin: 0 56px 14px' },
          h('div', { class: 'btn f', onok: () => T.playSongs(top, 0) }, T.icon('play'), T.t('Top Songs')),
          h('div', { class: 'btn f', onok: () => { T.mk().shuffleMode = 1; T.playSongs(top.slice().sort(() => Math.random() - 0.5), 0); } }, T.icon('shuffle'), T.t('Shuffle'))) : null,
        songShelf(T.t('Top Songs'), top, { w: 185 }),
        T.shelf(T.t('Latest Release'), view('latest-release'), { w: 200 }),
        T.shelf(T.t('Albums'), fullAlbums, { w: 185 }),
        T.shelf(T.t('Singles & EPs'), singles, { w: 185 }),
        T.shelf(T.t('Playlists'), view('featured-playlists'), { w: 185 }),
        T.shelf(T.t('Similar Artists'), view('similar-artists'), { w: 150, round: true }),
      ];
    });
  };
})();
