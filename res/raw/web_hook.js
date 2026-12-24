// Hooks into music.apple.com once the page loads
(function () {
  if (window.__mtv) return;

  var MOTION = /^https:\/\/mvod\.itunes\.apple\.com\/itunes-assets\//;
  var xopen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function () {
    var args = Array.prototype.slice.call(arguments);
    if (MOTION.test(String(args[1]))) args[1] = 'data:,';
    return xopen.apply(this, args);
  };

  var DIAG = 'mtv.diag', diagLog = [];
  try { diagLog = JSON.parse(localStorage.getItem(DIAG)) || []; } catch (e) {}
  function diag(entry) {
    entry.at = new Date().toISOString().slice(5, 19).replace('T', ' ');
    diagLog.push(entry);
    if (diagLog.length > 40) diagLog.splice(0, diagLog.length - 40);
    try { localStorage.setItem(DIAG, JSON.stringify(diagLog)); } catch (e) {}
  }

  var AUTH = /^https:\/\/auth\.[a-z.]*apple\.com\/auth\//;
  var xfetch = window.fetch;
  window.fetch = function (input) {
    var url = String(typeof input === 'string' ? input : (input && input.url) || input);
    if (MOTION.test(url)) return Promise.resolve(new Response('', { status: 404 }));
    var p = xfetch.apply(this, arguments);
    if (AUTH.test(url)) {
      var e = { ev: 'auth-service', url: url.replace(/\?.*/, '') };
      p.then(function (r) {
        e.status = r.status;
        if (r.ok) return diag(e);
        return r.clone().text().then(function (t) { e.body = t.slice(0, 200); diag(e); }, function () { diag(e); });
      }, function (err) { e.error = String(err); diag(e); });
    }
    return p;
  };

  var raf = window.requestAnimationFrame.bind(window), held = [], awakeUntil = 0;

  window.__mtv = {
    diag: diag,
    diagLog: function () { return diagLog.slice(); },
    wake: function (ms) {
      awakeUntil = Math.max(awakeUntil, performance.now() + (ms || 2500));
      var h = held;
      held = [];
      h.forEach(function (cb) { raf(cb); });
    }
  };

  window.requestAnimationFrame = function (cb) {
    if (performance.now() > awakeUntil && /\/scene[~.-]/.test(new Error().stack || '')) {
      held.push(cb);
      return 0;
    }
    return raf(cb);
  };

  (function hook(tries) {
    var mk = window.MusicKit && MusicKit.getInstance && MusicKit.getInstance();
    if (mk) mk.addEventListener('nowPlayingItemDidChange', function () { window.__mtv.wake(3000); });
    else if (tries > 0) setTimeout(function () { hook(tries - 1); }, 1000);
  })(60);
})();
