// Remote-friendly focus & keyboard support for Apple ID sign-in popups (idmsa.apple.com / authorize.music.apple.com).
(function () {
  if (window.__mtvAuth) return;
  const S = window.__mtvAuth = {};
  const HINTS = {
    en: '↑ ↓  choose   ·   OK  type or press   ·   Back  cancel',
    de: '↑ ↓  auswählen   ·   OK  eingeben oder drücken   ·   Zurück  abbrechen',
    es: '↑ ↓  elegir   ·   OK  escribir o presionar   ·   Atrás  cancelar',
    fr: '↑ ↓  choisir   ·   OK  écrire ou valider   ·   Retour  annuler',
    it: '↑ ↓  scegli   ·   OK  scrivi o premi   ·   Indietro  annulla',
    pt: '↑ ↓  escolher   ·   OK  digitar ou pressionar   ·   Voltar  cancelar',
    ru: '↑ ↓  выбрать   ·   OK  ввести или нажать   ·   Назад  отмена',
    hi: '↑ ↓  चुनें   ·   OK  टाइप करें या दबाएँ   ·   वापस जाएँ  रद्द करें',
    ja: '↑ ↓  選択   ·   OK  入力または決定   ·   戻る  キャンセル',
    zh: '↑ ↓  选择   ·   OK  输入或按下   ·   返回  取消',
  };
  const lang = (() => {
    const nl = String(window.__mtvLang || navigator.language || '').toLowerCase(), l = nl.split(/[-_]/)[0];
    if (l === 'zh' && /hant|-tw|-hk|-mo/.test(nl)) return 'en';
    return HINTS[l] ? l : 'en';
  })();

  const CSS = `
    .mtv-auth-focus { outline: 4px solid #fa233b !important; outline-offset: 4px !important; border-radius: 12px !important; }
    input:not([type=hidden]) { font-size: 22px !important; min-height: 56px !important; }
    button, a[href] { font-size: 18px !important; }
  `;

  function widget() {
    const f = document.getElementById('aid-auth-widget-iFrame');
    try { return f && f.contentDocument; } catch (e) { return null; }
  }

  function styled(d) {
    if (!d || !d.documentElement || d.getElementById('mtv-auth-css')) return;
    const st = d.createElement('style');
    st.id = 'mtv-auth-css';
    st.textContent = CSS;
    (d.head || d.documentElement).appendChild(st);
  }

  function hint() {
    if (!document.body || document.getElementById('mtv-auth-hint')) return;
    const b = document.createElement('div');
    b.id = 'mtv-auth-hint';
    b.textContent = HINTS[lang];
    b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:14px 0;text-align:center;z-index:2147483647;'
      + 'font:17px -apple-system,Roboto,sans-serif;color:#444;background:rgba(245,245,247,.96);border-top:1px solid #ddd';
    document.body.appendChild(b);
  }

  const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';

  function items() {
    const d = widget() || document;
    return [...d.querySelectorAll('input:not([type=hidden]):not([disabled]), button:not([disabled]), a[href], [role=button]:not([aria-disabled=true])')]
      .filter(shown);
  }

  let cur = null;
  function mark(el) {
    if (cur && cur !== el) cur.classList.remove('mtv-auth-focus');
    cur = el;
    if (el) { el.classList.add('mtv-auth-focus'); el.scrollIntoView({ block: 'nearest' }); }
  }

  const seen = new WeakSet();
  function keep() {
    styled(document);
    styled(widget());
    hint();
    const list = items();
    let fresh = null;
    for (const e of list) if (e.tagName === 'INPUT' && !seen.has(e)) { seen.add(e); if (!fresh) fresh = e; }
    if (fresh) mark(fresh);
    else if (list.length && (!cur || !cur.isConnected || list.indexOf(cur) < 0)) {
      mark(list.find((e) => e.tagName === 'INPUT')
        || list.find((e) => e.tagName === 'BUTTON' || e.getAttribute('role') === 'button') || list[0]);
    }
  }

  S.key = function (k) {
    keep();
    const list = items();
    if (!list.length || !cur) return 'none';
    const i = list.indexOf(cur);
    if (k === 'down' || k === 'right') mark(list[Math.min(list.length - 1, i + 1)]);
    else if (k === 'up' || k === 'left') mark(list[Math.max(0, i - 1)]);
    else if (k === 'ok') {
      if (cur.tagName === 'INPUT') {
        const r = cur.getBoundingClientRect(), f = document.getElementById('aid-auth-widget-iFrame');
        const o = f && cur.ownerDocument !== document ? f.getBoundingClientRect() : { left: 0, top: 0 };
        return 'tap:' + Math.round(o.left + r.left + Math.min(r.width / 2, 120)) + ',' + Math.round(o.top + r.top + r.height / 2);
      }
      cur.click();
      return 'click';
    }
    return 'moved';
  };

  setInterval(keep, 600);
  keep();
})();
