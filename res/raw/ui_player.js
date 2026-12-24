// Now Playing screen, queue, info overlay, and TTML lyrics
(function () {
  'use strict';
  const T = window.__mtvApp;
  if (!T) return;
  const h = T.h;
  const LEAD_MS = 200;
  const CHROME_MS = 7000;
  const LYRICS_PREF = 'mtv.lyrics';

  T.css(`
.np { background: var(--bg); }
.np .bg { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity 1.2s; filter: blur(48px) saturate(1.45) brightness(.72); transform: scale(1.2); }
.np .bg.on { opacity: 1; }
.np .veil { position: absolute; inset: 0; background: radial-gradient(circle at 35% 45%, rgba(0,0,0,.10), rgba(0,0,0,.55) 78%); }
.np .page { position: absolute; inset: 0; padding: 0; transition: none; }

/* Nothing Playing state */
.np .empty { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding-top: 40px; }
.np .empty .etile { width: 320px; height: 320px; border-radius: 16px; background: var(--card-bg); box-shadow: 0 22px 54px rgba(0,0,0,.25);
  display: flex; align-items: center; justify-content: center; font-size: 120px; color: var(--muted); }
.np .empty .etxt { font-size: 20px; font-weight: 600; color: var(--fg); opacity: .85; }

/* Artwork + Title/Artist block */
.np .left { position: absolute; left: 88px; top: 44%; transform: translateY(-50%); width: 310px;
  display: flex; flex-direction: column; align-items: center; transition: left .45s ease, top .45s ease, transform .45s ease; }
.np.nolyr .left { left: calc(50% - 155px); top: 43%; }
.np.nolyr .cover { width: 310px; height: 310px; }
.np .cover { position: relative; width: 300px; height: 300px; border-radius: 14px; overflow: hidden; background: #26262a;
  box-shadow: 0 22px 56px rgba(0,0,0,.48); }
.np .cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: opacity .7s ease; }
.np .cap { display: flex; flex-direction: column; align-items: center; width: 100%; margin-top: 14px; }
.np .tirow { display: flex; align-items: center; justify-content: center; gap: 7px; max-width: 340px; }
.np .ti { font-size: 20px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np .ar { margin-top: 3px; font-size: 16px; font-weight: 500; color: rgba(255,255,255,.72); text-align: center; max-width: 320px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np .ti, .np .ar { transition: opacity .25s ease; }
.np .npeq { display: inline-flex; gap: 2px; align-items: flex-end; height: 12px; flex: none; }
.np .npeq i { width: 2.5px; height: 100%; border-radius: 1px; background: rgba(255,255,255,.82); }

/* Right: Lyrics */
.np.nolyr .right { display: none; }
.np .right { position: absolute; left: 465px; right: 64px; top: 44px; bottom: 138px; overflow: hidden;
  transition: top .4s ease-out, bottom .4s ease-out; }
.np.idle:not(.lyr-browse) .right { top: 0; bottom: 0; }
.np .lyr { position: absolute; left: 0; right: 0; top: 0; transition: transform .42s ease-out; will-change: transform; }
.np .ln { font-size: 32px; font-weight: 700; line-height: 1.28; letter-spacing: -.4px; margin: 0 0 20px; padding: 8px 16px; border-radius: 12px;
  color: rgba(255,255,255,.32); opacity: .58; transform: scale(.90); transform-origin: 0 50%; transition: opacity .25s, transform .3s, color .25s, background-color .18s; }
.np .ln.past { color: rgba(255,255,255,.22); opacity: .42; }
.np .ln.act { opacity: 1; transform: none; color: #76767c; }
.np .ln.act.line-only { color: #fff; }
.np .ln.duet { text-align: right; transform-origin: 100% 50%; }
.np .ln.plain { opacity: .5; transform: scale(.88); color: #ddd; }
.np .ln.focus { opacity: 1; transform: none; color: #fff; background: rgba(255,255,255,.16); }
.np .ln .w { white-space: pre; }
.np .ln.act .w.sung { color: #fff; }
.np .ln.act .w.cur { color: transparent; -webkit-background-clip: text; background-clip: text;
  background-image: linear-gradient(90deg, #fff 45%, #76767c 55%); background-size: 220% 100%; background-position: 100% 0; }
.np .ln .bgv { display: block; font-size: 18px; font-weight: 600; color: rgba(255,255,255,.45); margin-top: 2px; }
.np .ln.act .bgv { color: rgba(255,255,255,.85); }

/* Bottom Chrome */
.np .chrome { position: absolute; inset: auto 0 0 0; height: 156px; pointer-events: none; transition: opacity .3s; }
.np.idle .chrome { opacity: 0; transition: opacity 1.2s; }
.np .morecirc { position: absolute; right: 56px; bottom: 104px; width: 34px; height: 34px; border-radius: 50%;
  background: rgba(255,255,255,.16); color: #fff;
  display: flex; align-items: center; justify-content: center; font-size: 16px; pointer-events: auto; transition: transform .15s, background-color .15s, color .15s; }
.np .morecirc.focus { background: #fff; color: #000; transform: scale(1.12); box-shadow: 0 6px 18px rgba(0,0,0,.35); }

.np .pr { position: absolute; left: 56px; right: 56px; bottom: 56px; padding: 8px 0; pointer-events: auto; }
.np .bar { position: relative; height: 4px; border-radius: 3px; background: rgba(255,255,255,.28); overflow: visible; transition: height .15s; }
.np .pr.focus .bar { height: 7px; }
.np .fill { height: 100%; border-radius: 3px; background: rgba(255,255,255,.88); transform-origin: 0 50%; transform: scaleX(0); }
.np .tm { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; color: rgba(255,255,255,.78); margin-top: 7px; font-variant-numeric: tabular-nums; }

.np .botbar { position: absolute; left: 56px; right: 56px; bottom: 14px; display: flex; align-items: center; justify-content: space-between; pointer-events: auto; }
.np .infobtn { padding: 7px 18px; border-radius: 10px; font-size: 15px; font-weight: 600; color: rgba(255,255,255,.85);
  transition: transform .15s, background-color .15s, color .15s; }
.np .infobtn.focus { background: #fff; color: #000; transform: scale(1.06); box-shadow: 0 8px 20px rgba(0,0,0,.3); }

.np .tr { display: flex; align-items: center; gap: 10px; }
.np .tb { width: 42px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,.78); font-size: 18px; transition: transform .15s, background-color .15s, color .15s; }
.np .tb.on { background: rgba(255,255,255,.24); color: #fff; }
.np .tb.focus { background: #fff; color: #000; transform: scale(1.1); box-shadow: 0 8px 20px rgba(0,0,0,.32); }

/* Info Card Overlay */
.np .infocard { position: absolute; left: 56px; right: 56px; bottom: 22px; z-index: 12; display: none;
  background: rgba(34,34,38,.86); backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px);
  border-radius: 18px; padding: 16px 24px;
  align-items: center; justify-content: space-between; gap: 24px; box-shadow: 0 24px 60px rgba(0,0,0,.55); }
.np .infocard.on { display: flex; }
.np .ic-left { display: flex; align-items: center; gap: 18px; min-width: 0; flex: 1; }
.np .ic-art { width: 84px; height: 84px; border-radius: 10px; overflow: hidden; background: #2a2a2e; flex: none; }
.np .ic-art img { width: 100%; height: 100%; object-fit: cover; }
.np .ic-meta { min-width: 0; }
.np .ic-ti { font-size: 17px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np .ic-sub { font-size: 15px; color: rgba(255,255,255,.78); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.np .ic-dur { font-size: 13px; color: rgba(255,255,255,.65); margin-top: 4px; }
.np .ic-badge { display: inline-flex; align-items: center; gap: 5px; margin-top: 7px; padding: 2px 10px; border-radius: 999px;
  background: rgba(255,255,255,.16); font-size: 12px; font-weight: 600; color: rgba(255,255,255,.9); }
.np .ic-badge .ic { font-size: 14px; }
.np .ic-acts { display: flex; flex-direction: column; gap: 8px; flex: none; }
.np .ic-btn { min-width: 210px; padding: 10px 22px; border-radius: 10px; background: rgba(255,255,255,.14); color: #fff;
  font-size: 15px; font-weight: 600; text-align: center; transition: background-color .14s, color .14s, transform .14s; }
.np .ic-btn.focus { background: #fff; color: #000; transform: scale(1.04); box-shadow: 0 8px 20px rgba(0,0,0,.3); }

.np .drift { display: flex; flex-direction: column; align-items: center; }

/* Up Next Queue Overlay */
.qwrap { display: flex; align-items: center; justify-content: center; gap: 18px; }
.qprev { width: 220px; background: var(--menu-bg); border-radius: 18px; padding: 16px; color: var(--fg);
  display: flex; flex-direction: column; gap: 14px; flex: none; }
.qprev .qart { width: 188px; height: 188px; border-radius: 12px; overflow: hidden; background: var(--card-bg); }
.qprev .qart img, .qprev .qart .noart { width: 100%; height: 100%; object-fit: cover; }
.qprev .qmeta { min-width: 0; }
.qprev .qti { font-size: 15px; font-weight: 700; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qprev .qar { font-size: 13px; color: var(--muted); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qbox { width: 390px; }
.qbox .mi { justify-content: flex-start; }
.qbox .mi .qnm { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qbox .mi.slid { background: rgba(255,255,255,.18); color: var(--fg); transform: translateX(12px) scale(1.02); }
.qrmcol { position: relative; width: 46px; height: 480px; flex: none; pointer-events: none; }
.qrm { position: absolute; left: 0; top: 0; width: 44px; height: 44px; border-radius: 50%; background: var(--menu-bg); color: var(--fg);
  display: flex; align-items: center; justify-content: center; font-size: 17px; pointer-events: auto;
  transition: top .12s ease-out, transform .14s ease-out, background-color .1s, color .1s; }
.qrm.focus { background: #fff; color: #000; transform: scale(1.1); }
`);

  // Apple TTML lyrics

  const ms = (v) => {
    if (!v) return NaN;
    const p = String(v).replace(/s$/, '').split(':').map(Number);
    return Math.round(1000 * p.reduce((acc, x) => acc * 60 + x, 0));
  };
  const isSpan = (n) => n.nodeType === 1 && /(^|:)span$/.test(n.nodeName);
  const isBg = (n) => /x-bg/.test(n.getAttribute('ttm:role') || n.getAttribute('role') || '');

  function leaves(node, out) {
    const kids = [...node.childNodes];
    kids.forEach((c, i) => {
      if (!isSpan(c) || isBg(c)) return;
      if ([...c.childNodes].some((k) => isSpan(k) && !isBg(k))) return leaves(c, out);
      let ends = /\s$/.test(c.textContent);
      for (let j = i + 1; j < kids.length && !ends; j++) {
        if (isSpan(kids[j])) break;
        if (kids[j].nodeType === 3 && /\s/.test(kids[j].textContent)) ends = true;
      }
      out.push({ s: ms(c.getAttribute('begin')), e: ms(c.getAttribute('end')), t: c.textContent, ends });
    });
    return out;
  }
  function merge(entries) {
    const out = [];
    for (let i = 0; i < entries.length; i++) {
      const w = Object.assign({}, entries[i]);
      while (!w.ends && i + 1 < entries.length) { const n = entries[++i]; w.t += n.t; w.e = n.e; w.ends = n.ends; }
      w.t = w.t.trim();
      if (w.t) out.push(w);
    }
    return out.length === 1 && entries.length > 3 ? entries.map((e) => Object.assign({}, e, { t: e.t.trim() })) : out;
  }

  function parseTTML(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const ps = [...doc.getElementsByTagName('p')];
    const lead = ps.length && ps[0].getAttribute('ttm:agent');
    return ps.map((p) => {
      const line = { s: ms(p.getAttribute('begin')), e: ms(p.getAttribute('end')), words: merge(leaves(p, [])), bg: null };
      if (isNaN(line.e)) line.e = line.s + 5000;
      const agent = p.getAttribute('ttm:agent');
      line.duet = !!(lead && agent && agent !== lead);
      const bg = [...p.getElementsByTagName('*')].find((n) => isSpan(n) && isBg(n));
      if (bg) {
        const bw = merge(leaves(bg, []));
        line.bg = { s: ms(bg.getAttribute('begin')) || (bw[0] && bw[0].s), e: ms(bg.getAttribute('end')) || (bw.length && bw[bw.length - 1].e),
          text: bw.length ? bw.map((w) => w.t).join(' ') : bg.textContent.trim() };
      }
      if (!line.words.length) line.text = p.textContent.replace(/\s+/g, ' ').trim();
      return line;
    }).filter((l) => l.words.length || l.text);
  }

  const lyricsCache = new Map();
  async function lyricsFor(id) {
    if (lyricsCache.has(id)) return lyricsCache.get(id);
    const p = (async () => {
      for (const kind of ['syllable-lyrics', 'lyrics']) {
        try {
          const r = await T.mk().api.music('/v1/catalog/' + T.sf() + '/songs/' + id + '/' + kind, {});
          const ttml = r.data && r.data.data && r.data.data[0] && r.data.data[0].attributes.ttml;
          if (ttml) { const lines = parseTTML(ttml); if (lines.length) return lines; }
        } catch (e) {}
      }
      return null;
    })();
    lyricsCache.set(id, p);
    if (lyricsCache.size > 30) lyricsCache.delete(lyricsCache.keys().next().value);
    return p;
  }

  // screen setup

  T.screens.now = function (s) {
    s.el.classList.add('full', 'np');
    const mk = T.mk();
    const bgA = h('canvas', { class: 'bg', width: 64, height: 36 }), bgB = h('canvas', { class: 'bg', width: 64, height: 36 });
    const veil = h('div', 'veil');
    s.el.insertBefore(bgB, s.page);
    s.el.insertBefore(bgA, bgB);
    s.el.insertBefore(veil, s.page);

    const cover = h('div', 'cover');
    const npeq = h('span', 'npeq', h('i'), h('i'), h('i'), h('i'));
    const ti = h('div', 'ti'), ar = h('div', 'ar');
    const cap = h('div', 'cap', h('div', 'tirow', npeq, ti), ar);
    const drift = h('div', 'drift', cover, cap);
    const left = h('div', 'left', drift);
    const lyr = h('div', 'lyr'), right = h('div', 'right', lyr);

    const empty = h('div', 'empty',
      h('div', 'etile', T.icon('note')),
      h('div', 'etxt', T.t('Nothing is playing')));

    const btn = (icon, run) => h('div', { class: 'tb f', onok: run }, T.icon(icon));
    const bMore = h('div', { class: 'morecirc f row', onok: () => openMoreMenu() }, T.icon('more'));
    const fill = h('div', 'fill'), tNow = h('span', null, '0:00'), tRem = h('span', null, '-0:00');
    const togglePlay = () => (mk.playbackState === 2 ? mk.pause() : mk.play());
    const pr = h('div', { class: 'pr f row', onok: togglePlay }, h('div', 'bar', fill), h('div', 'tm', tNow, tRem));
    const bInfo = h('div', { class: 'infobtn f', onok: () => openInfo() }, 'Info');

    const bShuffle = btn('shuffle', () => { mk.shuffleMode = mk.shuffleMode ? 0 : 1; sync(); });
    const bPrev = btn('prev', () => (mk.currentPlaybackTime > 8 ? mk.seekToTime(0) : mk.skipToPreviousItem()));
    const bNext = btn('next', () => mk.skipToNextItem());
    const bRepeat = btn('repeat', () => { mk.repeatMode = (mk.repeatMode + 1) % 3; sync(); });

    let showLyr = false;
    try { showLyr = localStorage.getItem(LYRICS_PREF) === '1'; } catch (e) {}
    s.el.classList.toggle('nolyr', !showLyr);
    const bLyr = btn('lyrics', () => {
      showLyr = !showLyr;
      try { localStorage.setItem(LYRICS_PREF, showLyr ? '1' : '0'); } catch (e) {}
      s.el.classList.toggle('nolyr', !showLyr);
      bLyr.classList.toggle('on', showLyr);
      loadLyrics();
    });
    bLyr.classList.toggle('on', showLyr);
    const bQueue = btn('queue', () => openQueueMenu());

    const tr = h('div', 'tr', bShuffle, bPrev, bNext, bRepeat, bLyr, bQueue);
    const botbar = h('div', 'botbar row', bInfo, tr);
    const chrome = h('div', 'chrome', bMore, pr, botbar);

    const icArt = h('div', 'ic-art'), icTi = h('div', 'ic-ti'), icSub = h('div', 'ic-sub'), icDur = h('div', 'ic-dur'), icBadge = h('div', 'ic-badge');
    const icGoAlbum = h('div', { class: 'ic-btn f', onok: () => goAlbum() }, 'Go to Album');
    const icGoArtist = h('div', { class: 'ic-btn f', onok: () => goArtist() }, 'Go to Artist');
    const infoCard = h('div', 'infocard',
      h('div', 'ic-left', icArt, h('div', 'ic-meta', icTi, icSub, icDur, icBadge)),
      h('div', 'ic-acts', icGoAlbum, icGoArtist));

    s.page.append(left, right, chrome, infoCard, empty);

    function songId(np) {
      const a = (np && np.attributes) || {};
      return np && (np.songId || (a.playParams && a.playParams.catalogId) || (/^\d+$/.test(np.id) ? np.id : ''));
    }

    function openInfo() {
      const np = mk.nowPlayingItem;
      if (!np) return;
      const a = np.attributes || {};
      icArt.replaceChildren(T.img(T.art(a.artwork || np.artwork, 200)));
      icTi.textContent = a.name || np.title || '';
      icSub.textContent = [a.artistName || np.artistName, a.albumName].filter(Boolean).join(' - ');
      const sec = Math.round((mk.currentPlaybackDuration || (a.durationInMillis || 0) / 1000) || 0);
      const mins = Math.floor(sec / 60), rem = sec % 60;
      icDur.textContent = sec ? (mins + ' min, ' + rem + ' secs') : '';
      icBadge.textContent = T.qualityBadge();
      const relAl = np.relationships && np.relationships.albums && np.relationships.albums.data && np.relationships.albums.data[0];
      const relAr = np.relationships && np.relationships.artists && np.relationships.artists.data && np.relationships.artists.data[0];
      icGoAlbum.hidden = !(relAl || a.albumName);
      icGoArtist.hidden = !(relAr || a.artistName);
      infoCard.classList.add('on');
      T.focus(icGoAlbum.hidden ? icGoArtist : icGoAlbum);
    }
    function closeInfo() {
      infoCard.classList.remove('on');
      T.focus(bInfo);
    }
    async function goAlbum() {
      const np = mk.nowPlayingItem, a = (np && np.attributes) || {};
      closeInfo();
      const relAl = np && np.relationships && np.relationships.albums && np.relationships.albums.data && np.relationships.albums.data[0];
      if (relAl) return T.open('album', { item: relAl });
      const id = songId(np);
      if (id) {
        try {
          const r = await T.api('/v1/catalog/{sf}/songs/' + id, { include: 'albums' });
          const al = r.data && r.data[0] && r.data[0].relationships && r.data[0].relationships.albums && r.data[0].relationships.albums.data && r.data[0].relationships.albums.data[0];
          if (al) return T.open('album', { item: al });
        } catch (e) {}
      }
    }
    async function goArtist() {
      const np = mk.nowPlayingItem;
      closeInfo();
      const relAr = np && np.relationships && np.relationships.artists && np.relationships.artists.data && np.relationships.artists.data[0];
      if (relAr) return T.open('artist', { item: relAr });
      const id = songId(np);
      if (id) {
        try {
          const r = await T.api('/v1/catalog/{sf}/songs/' + id, { include: 'artists' });
          const arItem = r.data && r.data[0] && r.data[0].relationships && r.data[0].relationships.artists && r.data[0].relationships.artists.data && r.data[0].relationships.artists.data[0];
          if (arItem) return T.open('artist', { item: arItem });
        } catch (e) {}
      }
    }

    async function openMoreMenu() {
      const np = mk.nowPlayingItem;
      if (!np) return;
      const a = np.attributes || {};
      const id = songId(np);
      const isFav = id ? await T.isFavorite(id).catch(() => false) : false;
      T.menu(a.name || np.title || '', [
        id ? { icon: isFav ? 'favorite' : 'heartOutline', label: isFav ? T.t('Removed from Favorites') : T.t('Add to Library'), run: () => {
          T.setFavorite(id, !isFav).then(() => T.toast(!isFav ? T.t('Added to Favorites') : T.t('Removed from Favorites')));
        } } : null,
        { icon: 'playNext', label: T.t('Play Next'), run: () => T.playNext(np, false) },
        { icon: 'addQueue', label: T.t('Play Last'), run: () => T.playNext(np, true) },
        id ? { icon: 'radio', label: T.t('Create Station'), run: () => T.play({ type: 'stations', id: 'ra.' + id }) } : null,
      ].filter(Boolean));
    }

    function openQueueMenu() {
      const qItems = () => (mk.queue && mk.queue.items) || [];
      const qAt = () => (mk.queue && mk.queue.position) || 0;
      const itemTitle = (it) => (it && it.attributes && it.attributes.name) || (it && it.title) || '';
      const itemArtist = (it) => (it && it.attributes && it.attributes.artistName) || (it && it.artistName) || '';
      const itemArt = (it) => (it && it.attributes && it.attributes.artwork) || (it && it.artwork) || null;

      const initial = qItems().slice(qAt() + 1);
      if (!initial.length) return T.toast(T.t('Empty'));

      const qArt = h('div', 'qart');
      const qTi = h('div', 'qti');
      const qAr = h('div', 'qar');
      const prevCard = h('div', 'qprev', qArt, h('div', 'qmeta', qTi, qAr));
      const box = h('div', 'menu qbox');
      const rmBtn = h('div', { class: 'qrm f' }, T.icon('close'));
      const rmCol = h('div', 'qrmcol', rmBtn);
      const wrap = h('div', 'qwrap', prevCard, box, rmCol);

      let activeIdx = 0;
      let reordering = false;
      let rowEls = [];

      function updatePreview(it) {
        if (!it) return;
        const art = itemArt(it);
        qArt.replaceChildren(T.img(T.art(art, 380)));
        qTi.textContent = itemTitle(it);
        qAr.textContent = itemArtist(it);
      }

      function syncRmPos() {
        const r = rowEls[activeIdx];
        if (!r) return;
        const boxH = box.clientHeight || 480;
        rmCol.style.height = boxH + 'px';
        const top = Math.max(0, Math.min(boxH - 44, r.offsetTop - box.scrollTop + (r.offsetHeight - 44) / 2));
        rmBtn.style.top = top + 'px';
      }

      function clearSlid() {
        rowEls.forEach((r) => r.classList.remove('slid'));
      }

      function removeAtQueueIndex(qIdx) {
        const q = mk.queue;
        if (!q || !q.items || qIdx < 0 || qIdx >= q.items.length) return;
        const before = q.items.length;
        const target = q.items[qIdx];
        if (typeof q.remove === 'function') {
          try { q.remove(qIdx); } catch (e) {}
          if (q.items.length === before) {
            try { q.remove(target); } catch (e) {}
          }
        }
        if (q.items.length === before) {
          q.items.splice(qIdx, 1);
          if (typeof q._reindex === 'function') q._reindex();
          if (typeof q.dispatchEvent === 'function') {
            try { q.dispatchEvent(new CustomEvent('queueItemsDidChange', { detail: q.items })); } catch (e) {}
          }
        }
      }

      function moveQueueItem(fromQ, toQ) {
        const q = mk.queue;
        if (!q || !q.items || fromQ === toQ) return;
        if (typeof q.move === 'function') {
          try { q.move(fromQ, toQ); return; } catch (e) {}
        }
        const [moved] = q.items.splice(fromQ, 1);
        q.items.splice(toQ, 0, moved);
        if (typeof q._reindex === 'function') q._reindex();
        if (typeof q.dispatchEvent === 'function') {
          try { q.dispatchEvent(new CustomEvent('queueItemsDidChange', { detail: q.items })); } catch (e) {}
        }
      }

      function renderRows(focusIdx) {
        const upNext = qItems().slice(qAt() + 1);
        if (!upNext.length) { T.closeMenu(); return; }
        activeIdx = Math.max(0, Math.min(upNext.length - 1, focusIdx));
        box.classList.toggle('reordering', reordering);
        rowEls = upNext.map((it, idx) => {
          const row = h('div', {
            class: 'mi f' + (reordering && idx === activeIdx ? ' moving' : ''),
            onfocus: () => {
              activeIdx = idx;
              clearSlid();
              updatePreview(it);
              requestAnimationFrame(syncRmPos);
            },
            onok: () => {
              if (reordering) {
                reordering = false;
                box.classList.remove('reordering');
                row.classList.remove('moving');
                return;
              }
              const targetIdx = qAt() + 1 + idx;
              T.closeMenu();
              if (mk.changeToMediaAtIndex) mk.changeToMediaAtIndex(targetIdx);
            },
            onhold: () => {
              if (reordering) return;
              reordering = true;
              clearSlid();
              box.classList.add('reordering');
              row.classList.add('moving');
            },
            onkey: (k) => {
              if (reordering) {
                if (k === 'up' || k === 'down') {
                  const nextIdx = activeIdx + (k === 'up' ? -1 : 1);
                  if (nextIdx >= 0 && nextIdx < upNext.length) {
                    const base = qAt() + 1;
                    moveQueueItem(base + activeIdx, base + nextIdx);
                    renderRows(nextIdx);
                  }
                  return true;
                }
                if (k === 'back' || k === 'ok') {
                  reordering = false;
                  box.classList.remove('reordering');
                  row.classList.remove('moving');
                  return true;
                }
                return true;
              }
              if (k === 'up') {
                if (idx > 0) T.focus(rowEls[idx - 1]);
                return true;
              }
              if (k === 'down') {
                if (idx < rowEls.length - 1) T.focus(rowEls[idx + 1]);
                return true;
              }
              if (k === 'right') {
                syncRmPos();
                row.classList.add('slid');
                T.focus(rmBtn);
                return true;
              }
              return false;
            },
          }, h('span', 'qnm', itemTitle(it)));
          return row;
        });
        box.replaceChildren(h('div', 'hd', T.t('Up Next')), ...rowEls);
        updatePreview(upNext[activeIdx]);
        T.focus(rowEls[activeIdx]);
        requestAnimationFrame(syncRmPos);
      }

      rmBtn._onkey = (k) => {
        if (k === 'left' || k === 'back') {
          clearSlid();
          if (rowEls[activeIdx]) T.focus(rowEls[activeIdx]);
          return true;
        }
        if (k === 'up' || k === 'down') return true;
        return false;
      };
      rmBtn._onok = () => {
        const qIdx = qAt() + 1 + activeIdx;
        removeAtQueueIndex(qIdx);
        clearSlid();
        renderRows(activeIdx);
      };
      box.addEventListener('scroll', syncRmPos);

      T.openOverlay(wrap);
      renderRows(0);
    }

    let scrubTo = null, scrubTimer = 0, seekingTo = null, seekUntil = 0;
    pr._onkey = (k) => {
      if (k !== 'left' && k !== 'right') return false;
      const dur = mk.currentPlaybackDuration || 0;
      if (!dur) return true;
      const from = scrubTo != null ? scrubTo : seekingTo != null ? seekingTo : pos() / 1000;
      scrubTo = Math.max(0, Math.min(dur - 1, from + (k === 'right' ? 10 : -10)));
      fill.style.transition = 'transform .2s ease-out';
      fill.style.transform = 'scaleX(' + (scrubTo / dur) + ')';
      tNow.textContent = T.dur(scrubTo * 1000);
      tRem.textContent = '-' + T.dur(Math.max(0, (dur - scrubTo) * 1000));
      clearTimeout(scrubTimer);
      scrubTimer = setTimeout(() => {
        const t = scrubTo;
        scrubTo = null;
        seekingTo = t;
        seekUntil = performance.now() + 6000;
        jump(t * 1000);
        mk.seekToTime(t);
        progress();
      }, 600);
      return true;
    };

    let lines = null, lineEls = [], active = -1, tickTimer = 0, lyricsId = '', lyrFocus = -1;
    let idleTimer = 0, boundsTimer = 0;
    const idle = () => s.el.classList.contains('idle');
    const syncBoundsScroll = () => {
      clearTimeout(boundsTimer);
      if (showLyr && lines && lyrFocus < 0) {
        boundsTimer = setTimeout(() => { if (lyrFocus < 0 && active >= 0) scrollTo(active, true); }, 260);
      }
    };
    function goIdle() {
      if (infoCard.classList.contains('on')) return;
      clearLyrFocus();
      s.el.classList.add('idle');
      if (s.el.contains(T.cur())) T.focus(pr);
      syncBoundsScroll();
    }
    const wake = () => {
      const wasIdle = idle();
      s.el.classList.remove('idle');
      lastFill = -1;
      paintProgress();
      if (wasIdle) syncBoundsScroll();
      clearTimeout(idleTimer);
      idleTimer = setTimeout(goIdle, T.cur() === pr ? 15000 : CHROME_MS);
    };

    s.onkey = (k) => {
      if (!mk.nowPlayingItem) return false;
      if (T.inNav()) {
        if (k === 'left' || k === 'right' || k === 'up' || k === 'down' || k === 'ok') return false;
        return false;
      }
      if (infoCard.classList.contains('on')) {
        if (k === 'back') { closeInfo(); return true; }
        if (k === 'up') { if (!icGoAlbum.hidden) T.focus(icGoAlbum); return true; }
        if (k === 'down') { if (!icGoArtist.hidden) T.focus(icGoArtist); return true; }
        if (k === 'ok') { const c = T.cur(); if (c && c._onok) c._onok(); return true; }
        return true;
      }
      if (lyrFocus >= 0) {
        wake();
        if (k === 'up') { if (lyrFocus > 0) focusLyr(lyrFocus - 1); return true; }
        if (k === 'down') {
          if (lyrFocus < lineEls.length - 1) focusLyr(lyrFocus + 1);
          else { clearLyrFocus(); T.focus(bMore); if (active >= 0) scrollTo(active, true); }
          return true;
        }
        if (k === 'left' || k === 'right' || k === 'back') {
          clearLyrFocus();
          T.focus(bMore);
          if (active >= 0) scrollTo(active, true);
          return true;
        }
        if (k === 'ok') {
          const l = lines && lines[lyrFocus];
          if (l && l.s >= 0) {
            jump(l.s);
            mk.seekToTime(l.s / 1000);
            progress();
            tick();
          }
          clearLyrFocus();
          T.focus(bMore);
          return true;
        }
        return true;
      }
      if (k === 'back') {
        wake();
        T.focusNav();
        return true;
      }
      if (idle()) {
        if (k === 'left' || k === 'right') {
          if (k === 'right') mk.skipToNextItem();
          else if (mk.currentPlaybackTime > 8) mk.seekToTime(0);
          else mk.skipToPreviousItem();
          return true;
        }
        wake();
        return k === 'ok' || k === 'hold';
      }
      if (k === 'up' && T.cur() === pr) {
        wake();
        T.focus(bMore);
        return true;
      }
      if (k === 'up' && T.cur() === bMore && showLyr && lines && lines.length) {
        wake();
        if (T.cur()) T.cur().classList.remove('focus');
        focusLyr(Math.max(0, active >= 0 ? active : 0));
        return true;
      }
      wake();
      return false;
    };

    s.onshow = () => {
      const hasNp = !!mk.nowPlayingItem;
      s.ghostNav = hasNp;
      T.root.querySelector('.nav').classList.toggle('ghost', hasNp);
      if (!hasNp) return;
      driftStep();
      if (T.calmNext) {
        T.calmNext = false;
        clearTimeout(idleTimer);
        goIdle();
        T.focus(pr);
      } else wake();
      if (!s.el.contains(T.cur())) { if (T.inNav()) s.focusEl = pr; else T.focus(pr); }
      relayout();
    };

    let anchorPos = 0, anchorWall = 0;
    const playing = () => mk.playbackState === 2;
    const pos = () => anchorPos + (playing() ? performance.now() - anchorWall : 0);
    function exactTime() {
      try {
        const mip = mk._mediaItemPlayback, p = mip && (mip._currentPlayer || (mip.getCurrentPlayer && mip.getCurrentPlayer()));
        const t = p && p._currentTime;
        if (typeof t === 'number' && isFinite(t) && Math.abs(t - (mk.currentPlaybackTime || 0)) <= 0.75) return t;
      } catch (e) {}
      return null;
    }
    const playerTime = () => { const t = exactTime(); return t != null ? t : mk.currentPlaybackTime || 0; };
    function anchor(msVal) { anchorPos = msVal != null ? msVal : playerTime() * 1000; anchorWall = performance.now(); }
    function jump(msVal) { anchor(msVal); shownPos = -1; }

    let lastFill = -1, shownPos = -1;
    function shown() {
      const p = pos();
      if (seekingTo == null && shownPos >= 0 && p < shownPos && shownPos - p < 1500) return shownPos;
      shownPos = p;
      return p;
    }
    function paintProgress() {
      if (scrubTo != null || idle()) return;
      const dur = (mk.currentPlaybackDuration || 0) * 1000, at = shown();
      const f = dur ? Math.min(1, at / dur) : 0;
      if (Math.abs(f - lastFill) * 500 >= 0.25) {
        lastFill = f;
        fill.style.transform = 'scaleX(' + f.toFixed(4) + ')';
      }
      const now = T.dur(at);
      const rem = dur ? '-' + T.dur(Math.max(0, dur - at)) : '-0:00';
      if (tNow.textContent !== now) tNow.textContent = now;
      if (tRem.textContent !== rem) tRem.textContent = rem;
    }
    function progress() {
      if (scrubTo != null) return;
      fill.style.transition = 'none';
      lastFill = -1;
      paintProgress();
    }

    // Smaller downscaled cover art (100x100) for blurred background
    let front = bgA, bgFor = '';
    function paintBackground(art) {
      const url = T.art(art, 100);
      if (!url || url === bgFor) return;
      bgFor = url;
      const img = new Image();
      img.onload = () => {
        const back = front === bgA ? bgB : bgA, c = back.getContext('2d');
        c.filter = 'blur(5px) saturate(1.5) brightness(.8)';
        c.fillStyle = '#18181c';
        c.fillRect(0, 0, 64, 36);
        c.drawImage(img, 0, img.height * 0.2, img.width, img.height * 0.56, -10, -10, 84, 56);
        back.classList.add('on');
        front.classList.remove('on');
        front = back;
      };
      img.src = url;
    }

    function focusLyr(i) {
      if (!lineEls.length) return;
      s.el.classList.add('lyr-browse');
      if (lyrFocus >= 0 && lineEls[lyrFocus]) lineEls[lyrFocus].classList.remove('focus');
      lyrFocus = Math.max(0, Math.min(lineEls.length - 1, i));
      lineEls[lyrFocus].classList.add('focus');
      scrollTo(lyrFocus, true);
    }
    function clearLyrFocus() {
      if (lyrFocus >= 0 && lineEls[lyrFocus]) lineEls[lyrFocus].classList.remove('focus');
      lyrFocus = -1;
      s.el.classList.remove('lyr-browse');
    }
    function showLyrics(list) {
      clearLyrFocus();
      lines = list;
      active = -1;
      lineEls = list.map((l) => {
        const el = h('div', 'ln' + (l.duet ? ' duet' : '') + (l.s >= 0 ? '' : ' plain') + (l.words.length ? '' : ' line-only'));
        if (l.words.length) l.words.forEach((w, i) => { el.append(w.el = h('span', 'w', w.t)); if (i < l.words.length - 1) el.append(' '); });
        else el.append(l.text);
        if (l.bg) el.append(h('span', 'bgv', l.bg.text));
        return el;
      });
      lyr.replaceChildren(...lineEls);
      scrollTo(0, false);
      tick();
    }

    function scrollTo(i, animate) {
      const el = lineEls[i];
      const y = el ? el.offsetTop - right.clientHeight * 0.3 : 0;
      lyr.style.transition = animate === false ? 'none' : '';
      lyr.style.transform = 'translateY(' + (-Math.max(0, y)) + 'px)';
    }

    function tick() {
      clearTimeout(tickTimer);
      if (!lines || s.el.hidden) return;
      const t = pos() + LEAD_MS;
      let passed = -1;
      for (let i = 0; i < lines.length; i++) { if (lines[i].s >= 0 && lines[i].s <= t) passed = i; else if (lines[i].s > t) break; }
      const L = lines[passed];
      const now = L && t <= Math.max(L.e, L.bg ? L.bg.e || 0 : 0) + 250 ? passed : -1;
      if (now !== active) {
        if (active >= 0) {
          lineEls[active].classList.remove('act');
          lines[active].words.forEach((w) => { w.el.className = 'w'; w.el.style.transition = ''; w.el.style.backgroundPosition = ''; });
        }
        active = now;
        lineEls.forEach((el, i) => el.classList.toggle('past', i < passed && i !== active));
        if (active >= 0) lineEls[active].classList.add('act');
        if (passed >= 0 && lyrFocus < 0) scrollTo(active >= 0 ? active : passed);
      }
      let next = Infinity;
      if (active >= 0) {
        for (const w of lines[active].words) {
          const st = t >= w.e ? 'sung' : t >= w.s ? 'cur' : '';
          if (w.state !== st) {
            w.state = st;
            w.el.className = 'w' + (st ? ' ' + st : '');
            if (st === 'cur' && playing()) {
              w.el.style.transition = 'none';
              w.el.style.backgroundPosition = '100% 0';
              void w.el.offsetWidth;
              w.el.style.transition = 'background-position ' + Math.max(50, w.e - t) + 'ms linear';
              w.el.style.backgroundPosition = '0 0';
            }
          }
          if (w.s > t) next = Math.min(next, w.s);
          else if (w.e > t) next = Math.min(next, w.e);
        }
        next = Math.min(next, Math.max(L.e, L.bg ? L.bg.e || 0 : 0) + 251);
      }
      const nl = lines.find((l) => l.s > t);
      if (nl) next = Math.min(next, nl.s);
      if (playing() && next < Infinity) tickTimer = setTimeout(tick, Math.max(20, next - t));
    }

    function swapCover(url) {
      if (!url) return;
      const img = h('img', { src: url, alt: '', decoding: 'async' });
      img.style.opacity = '0';
      cover.append(img);
      const show = () => requestAnimationFrame(() => {
        img.style.opacity = '1';
        setTimeout(() => { while (cover.firstChild && cover.firstChild !== img) cover.firstChild.remove(); }, 800);
      });
      if (img.complete) show(); else img.onload = img.onerror = show;
    }

    let itemKey = '';
    async function onItem() {
      const np = mk.nowPlayingItem;
      empty.hidden = !!np;
      left.hidden = right.hidden = chrome.hidden = !np;
      s.ghostNav = !!np;
      if (T.active() === s) T.root.querySelector('.nav').classList.toggle('ghost', !!np);
      if (!np) return;
      const a = np.attributes || {};
      const key = np.id + '|' + (a.name || np.title);
      const art = a.artwork || np.artwork;
      ti.textContent = a.name || np.title || '';
      ar.textContent = a.artistName || np.artistName || a.curatorName || '';
      if (key === itemKey) return;
      itemKey = key;
      swapCover(T.art(art, 600));
      paintBackground(art);
      sync();
      return loadLyrics();
    }

    async function loadLyrics() {
      clearTimeout(tickTimer);
      lines = null;
      lyricsId = '';
      lyr.replaceChildren();
      const np = mk.nowPlayingItem;
      if (!showLyr || !np) return;
      const a = np.attributes || {};
      const id = np.songId || (a.playParams && a.playParams.catalogId) || (/^\d+$/.test(np.id) ? np.id : '');
      lyricsId = id;
      if (id && a.hasLyrics !== false) {
        const list = await lyricsFor(id);
        if (lyricsId !== id || !showLyr) return;
        if (list) return showLyrics(list);
      }
      lyr.replaceChildren(h('div', { style: 'margin-top:120px;color:rgba(255,255,255,.5);font-size:20px' }, 'No lyrics available'));
    }

    function sync() {
      bShuffle.classList.toggle('on', !!mk.shuffleMode);
      bRepeat.replaceChildren(T.icon(mk.repeatMode === 1 ? 'repeat1' : 'repeat'));
      bRepeat.classList.toggle('on', mk.repeatMode > 0);
      npeq.hidden = !playing();
    }

    let lastAnchor = 0, lastSecond = -1;
    T.on('nowPlayingItemDidChange', () => { jump(); lastSecond = -1; onItem(); progress(); }, s);
    T.on('playbackStateDidChange', () => { if (seekingTo == null) anchor(); sync(); progress(); tick(); }, s);
    T.on('playbackTimeDidChange', () => {
      if (seekingTo != null) {
        if (Math.abs(playerTime() - seekingTo) < 2 || performance.now() > seekUntil) seekingTo = null;
        else return;
      }
      let at = exactTime(), near = 120;
      if (at == null) {
        const r = mk.currentPlaybackTime || 0, turned = r === lastSecond + 1;
        if (r === lastSecond) return;
        lastSecond = r;
        at = turned ? r - 0.375 : r;
        near = turned ? 200 : 650;
      }
      const off = Math.abs(pos() - at * 1000);
      if (off > near || performance.now() - lastAnchor > 5000) {
        anchor(at * 1000);
        lastAnchor = performance.now();
        if (off > 1000) { shownPos = -1; progress(); if (lines) { active = -1; lines.forEach((l) => l.words.forEach((w) => { w.state = null; })); } tick(); }
      }
    }, s);

    function relayout() { anchor(); onItem().then(() => { progress(); tick(); }); }
    let driftTimer = 0;
    function driftStep() {
      clearTimeout(driftTimer);
      if (s.el.hidden || !s.el.isConnected) return;
      paintProgress();
      driftTimer = setTimeout(driftStep, 120);
    }

    s.ondrop = () => { clearTimeout(idleTimer); clearTimeout(tickTimer); clearTimeout(driftTimer); };
    relayout();
    s.focusEl = pr;
  };

  T.onPlay = () => { T.calmNext = true; T.tab('now', true); };
})();
