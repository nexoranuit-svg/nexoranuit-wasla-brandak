/* ==========================================================
   Pingu HTML Adventure — intégration dans un site (sans iframe)
   ----------------------------------------------------------
   Le jeu reste dans son propre dossier. Ce script le monte dans une
   page du site : ses éléments HTML (<div>, <p>, <ul>, <form>,
   <button>, <fieldset>…) deviennent de vrais nœuds du DOM de la page,
   placés dans un *shadow root* attaché à un élément du site.
     - Le CSS du site ne touche pas le jeu, et inversement : le jeu a
       besoin de la taille réelle de ses éléments pour sa physique.
     - Les fichiers CSS/JS du jeu sont chargés tels quels depuis son
       dossier : rien n'est dupliqué.

   1) Dans une page (le plus simple) :
        <div id="pingu-game" style="height: 80vh"></div>
        <script src="/games/pingu-html-adventure/pingu-embed.js"
                data-inline="#pingu-game" defer></script>

   2) Depuis le code du site (React, Vue, vanilla…) :
        const game = await PinguEmbed.mount(element, {
          lang: 'fr',                    // 'fr' | 'ar' | 'en' (sinon : choix du joueur ou du navigateur)
          onExit: () => router.go('/'),  // bouton « revenir au site » dans le menu du jeu
          onLang: (l) => site.setLang(l) // le joueur change de langue dans le jeu
        });
        game.setLang('en'); game.hide(); game.show(otherElement);

   3) Sans rien d'autre : <script src=".../pingu-embed.js" defer></script>
      → Pingu se promène en bas de la page ; un clic ouvre le jeu par-dessus.

   Options du <script> : data-inline, data-lang, data-theme ("auto" | "light" | "dark"),
   data-position ("left"), data-label, data-manual (API seule),
   data-mode="iframe" (ancienne intégration en iframe).
   Marche sur un serveur http(s) et aussi en ouvrant la page comme fichier (file://) : voir pingu-files.js.
   ========================================================== */
(function () {
  'use strict';
  if (window.PinguEmbed && window.PinguEmbed.mount) return;   // script déjà chargé

  var script = document.currentScript || (function () {
    var s = document.querySelectorAll('script[src*="pingu-embed"]');
    return s[s.length - 1];
  })();
  var BASE = script.src.replace(/[^/]*$/, '');
  var opt = script.dataset || {};
  var LANGS = ['fr', 'ar', 'en'];
  var hostLang = (document.documentElement.lang || navigator.language || 'fr').slice(0, 2).toLowerCase();
  var startLang = LANGS.indexOf(opt.lang) >= 0 ? opt.lang : (LANGS.indexOf(hostLang) >= 0 ? hostLang : null);
  var side = opt.position === 'left' ? 'left' : 'right';
  var T = {
    fr: { play: 'Jouer avec Pingu', close: 'Fermer le jeu', title: 'Pingu HTML Adventure', loading: 'Chargement de Pingu…' },
    ar: { play: 'العب مع بينغو', close: 'إغلاق اللعبة', title: 'Pingu HTML Adventure', loading: '…جارٍ تحميل بينغو' },
    en: { play: 'Play with Pingu', close: 'Close the game', title: 'Pingu HTML Adventure', loading: 'Loading Pingu…' },
  };
  var tr = function () { return T[(window.PG && PG.i18n && PG.i18n.lang) || startLang || 'fr'] || T.fr; };

  /* ============ CSS du jeu → CSS isolé dans le shadow root ============ */
  // html / body / :root deviennent les deux enveloppes du jeu, les unités de l'écran
  // deviennent celles de la zone de jeu, et les @media de taille des @container.
  function scopeCss(css) {
    css = css.replace(/:root\b/g, '.pg-html');
    css = css.replace(/(^|[\s,>+~(}])html(?=[\s\[.:,{>)#]|$)/gm, '$1.pg-html');
    css = css.replace(/(^|[\s,>+~(}])body(?=[\s\[.:,{>)#]|$)/gm, '$1.pg-body');
    css = css.replace(/(\d)[dsl]?vw\b/g, '$1cqw').replace(/(\d)[dsl]?vh\b/g, '$1cqh')
      .replace(/(\d)vmin\b/g, '$1cqmin').replace(/(\d)vmax\b/g, '$1cqmax');
    css = css.replace(/@media([^{]+)\{/g, function (m, q) {
      if (!/(width|height|orientation|aspect-ratio)/.test(q) || /prefers|pointer|hover|print|screen|resolution/.test(q)) return m;
      return '@container pingu ' + q.split(',').map(function (p) { return '(' + p.trim() + ')'; }).join(' or ') + ' {';
    });
    return css;
  }
  var HOST_CSS = ':host{all:initial;display:block;position:relative;overflow:hidden;contain:layout paint style;' +
    'container:pingu/size;isolation:isolate;width:100%;height:100%;min-height:320px;' +
    '-webkit-tap-highlight-color:transparent;text-align:start}' +
    ':host([hidden]){display:none}' +
    '.pg-html,.pg-body{width:100%;height:100%;margin:0}' +
    '.pg-loading{position:absolute;inset:0;display:grid;place-items:center;font:600 15px/1.4 system-ui,sans-serif;color:#5b6b8c;background:#eef1fb}';

  /* ============ montage sans iframe (une seule instance par page) ============ */
  var inst = null;   // { stage, shadow, ready, visible, opts }

  /* Ouvert comme fichier (file://, sans serveur), le navigateur refuse fetch() : le jeu lit alors
     index.html et ses CSS dans pingu-files.js, un script ordinaire généré par outils/empaqueter.mjs. */
  var packed = null;
  function gameFile(rel) {
    if (location.protocol === 'file:') {
      packed = packed || loadScript(BASE + 'pingu-files.js').then(function () {
        if (!window.PinguFiles) throw new Error('[Pingu] pingu-files.js est vide');
        return window.PinguFiles;
      });
      return packed.then(function (files) {
        if (typeof files[rel] !== 'string') throw new Error('[Pingu] ' + rel + ' absent de pingu-files.js (relancer outils/empaqueter.mjs)');
        return files[rel];
      });
    }
    return fetch(BASE + rel, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('[Pingu] ' + rel + ' : HTTP ' + r.status);
      return r.text();
    });
  }
  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = src; s.async = false; s.setAttribute('data-pingu-game', '');
      s.onload = ok; s.onerror = function () { ko(new Error('[Pingu] script introuvable : ' + src)); };
      document.head.appendChild(s);
    });
  }

  function boot(o) {
    var stage = document.createElement('div');
    stage.className = 'pingu-embed-stage';
    stage.setAttribute('data-pingu', '');
    var shadow = stage.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<style>' + HOST_CSS + '</style><div class="pg-loading" role="status">' + tr().loading + '</div>';
    var state = { stage: stage, shadow: shadow, visible: true, opts: o };
    state.ready = gameFile('index.html').then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var links = [].slice.call(doc.querySelectorAll('link[rel="stylesheet"]')).map(function (l) { return l.getAttribute('href'); });
      var srcs = [].slice.call(doc.querySelectorAll('script[src]')).map(function (s) { return s.getAttribute('src'); });
      return Promise.all(links.map(function (h) { return gameFile(h); })).then(function (sheets) {
        // enveloppes = <html> et <body> du jeu
        var htmlEl = document.createElement('div');
        var bodyEl = document.createElement('div');
        [].slice.call(doc.documentElement.attributes).forEach(function (a) { htmlEl.setAttribute(a.name, a.value); });
        [].slice.call(doc.body.attributes).forEach(function (a) { bodyEl.setAttribute(a.name, a.value); });
        htmlEl.classList.add('pg-html', 'pg-shadow');
        bodyEl.classList.add('pg-body');
        doc.body.querySelectorAll('script').forEach(function (s) { s.remove(); });
        while (doc.body.firstChild) bodyEl.appendChild(document.adoptNode(doc.body.firstChild));
        htmlEl.appendChild(bodyEl);
        shadow.innerHTML = '<style>' + HOST_CSS + '</style>' + sheets.map(function (c, i) { return '<style data-src="' + links[i] + '">' + scopeCss(c) + '</style>'; }).join('');
        shadow.appendChild(htmlEl);
        // configuration lue par js/host.js
        window.PG = window.PG || {};
        PG.hostConfig = {
          root: shadow, html: htmlEl, body: bodyEl,
          lang: LANGS.indexOf(o.lang) >= 0 ? o.lang : null,
          active: function () { return state.visible && stage.isConnected; },
          width: function () { return stage.clientWidth || 1; },
          height: function () { return stage.clientHeight || 1; },
          onExit: function () { var f = state.opts.onExit; if (f) f(); },
        };
        if (o.theme && !localStorage.getItem('pingu.settings')) {
          try { localStorage.setItem('pingu.settings', JSON.stringify({ theme: o.theme })); } catch (e) { /* ignore */ }
        }
        return srcs.reduce(function (p, s) { return p.then(function () { return loadScript(BASE + s); }); }, Promise.resolve());
      });
    }).then(function () {
      // bouton « revenir au site » : seulement si le site a donné onExit
      var x = shadow.getElementById('btn-embed-close');
      if (x) x.hidden = !state.opts.onExit;
      PG.i18n.onChange(function (l) { var f = state.opts.onLang; if (f) f(l); });
      return api;
    });
    return state;
  }

  var api = {
    /** Monte le jeu dans `target` (élément ou sélecteur). Renvoie une promesse résolue quand il est prêt. */
    mount: function (target, o) {
      var el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) return Promise.reject(new Error('[Pingu] élément introuvable : ' + target));
      o = o || {};
      if (!inst) inst = boot(o);
      else inst.opts = Object.assign({}, inst.opts, o);
      if (inst.stage.parentNode !== el) el.appendChild(inst.stage);
      inst.visible = true; inst.stage.hidden = false;
      return inst.ready.then(function () {
        var x = inst.shadow.getElementById('btn-embed-close');
        if (x) x.hidden = !inst.opts.onExit;
        if (o.lang) api.setLang(o.lang);
        if (inst.stage.parentNode === el && inst.visible) api.show();   // pas si le site a déjà caché le jeu
        return api;
      });
    },
    /** Réaffiche le jeu (éventuellement dans un autre élément). */
    show: function (target) {
      if (!inst) return;
      if (target) { var el = typeof target === 'string' ? document.querySelector(target) : target; if (el && inst.stage.parentNode !== el) el.appendChild(inst.stage); }
      inst.visible = true;
      inst.stage.hidden = false;
      if (window.PG && PG.game && PG.game.state !== 'playing' && PG.game.state !== 'paused' && PG.Audio) PG.Audio.music('menu');
    },
    /** Cache le jeu sans le détruire : la partie est mise en pause, la musique coupée, le clavier rendu au site. */
    hide: function () {
      if (!inst) return;
      inst.visible = false;
      if (window.PG && PG.debug && PG.game && PG.game.state === 'playing') PG.debug.pause(true);
      if (window.PG && PG.Audio) PG.Audio.music('');
      inst.stage.hidden = true;
      var holder = document.getElementById('pingu-embed-holder');
      if (!holder) { holder = document.createElement('div'); holder.id = 'pingu-embed-holder'; holder.hidden = true; document.body.appendChild(holder); }
      holder.appendChild(inst.stage);   // reste dans le DOM, hors de la vue : partie et réglages conservés
    },
    /** Change la langue du jeu ('fr' | 'ar' | 'en'). */
    setLang: function (l) { if (window.PG && PG.i18n && LANGS.indexOf(l) >= 0 && PG.i18n.lang !== l) PG.i18n.set(l); },
    get lang() { return window.PG && PG.i18n ? PG.i18n.lang : null; },
    get mounted() { return !!inst; },
    get element() { return inst ? inst.stage : null; },
    LANGS: LANGS,
  };
  window.PinguEmbed = api;

  /* ============ styles du lanceur et de la vue par-dessus la page (préfixe .pingu-embed-) ============ */
  var css = '' +
    '.pingu-embed-stage{display:block;width:100%;height:100%}' +
    '.pingu-embed-launcher{all:initial;position:fixed;z-index:2147483000;bottom:14px;' + side + ':18px;display:flex;align-items:flex-end;gap:8px;cursor:pointer;font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;flex-direction:' + (side === 'right' ? 'row' : 'row-reverse') + ';-webkit-tap-highlight-color:transparent}' +
    '.pingu-embed-launcher:focus-visible{outline:3px solid #5a55e8;outline-offset:4px;border-radius:14px}' +
    '.pingu-embed-bubble{all:initial;font:inherit;padding:9px 14px;border-radius:14px;background:linear-gradient(100deg,#2b6de8,#5a55e8 55%,#8a4fe3);color:#fff;box-shadow:0 8px 22px rgba(79,85,230,.35);margin-bottom:34px;white-space:nowrap;transition:transform .2s}' +
    '.pingu-embed-launcher:hover .pingu-embed-bubble{transform:translateY(-3px)}' +
    '.pingu-embed-pingu{all:initial;display:block;width:58px;height:70px;animation:pinguEmbedBob 2.6s ease-in-out infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.25))}' +
    '.pingu-embed-launcher.walking .pingu-embed-pingu{animation:pinguEmbedWaddle .36s ease-in-out infinite alternate}' +
    '.pingu-embed-pingu svg{width:100%;height:100%;display:block;overflow:visible}' +
    '@keyframes pinguEmbedBob{50%{transform:translateY(-5px)}}' +
    '@keyframes pinguEmbedWaddle{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}' +
    '.pingu-embed-overlay{all:initial;position:fixed;inset:0;z-index:2147483600;display:flex;background:rgba(10,12,30,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}' +
    '.pingu-embed-overlay[hidden]{display:none}' +
    '.pingu-embed-frame{all:initial;display:block;flex:1;margin:min(3vh,24px) min(3vw,24px);border:0;border-radius:18px;background:#0b1530;box-shadow:0 30px 80px rgba(0,0,0,.5);overflow:hidden;position:relative}' +
    '@media (max-width:700px),(max-height:500px){.pingu-embed-frame{margin:0;border-radius:0}}' +
    '.pingu-embed-close{all:initial;position:absolute;top:max(10px,env(safe-area-inset-top));' + (side === 'right' ? 'right' : 'left') + ':12px;width:40px;height:40px;border-radius:50%;background:#fff;color:#191f3d;display:grid;place-items:center;font:700 20px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.3);z-index:2}' +
    '.pingu-embed-close:focus-visible{outline:3px solid #8a4fe3;outline-offset:2px}' +
    '.pingu-embed-inline{all:initial;display:block;width:100%;aspect-ratio:16/9;min-height:420px;max-height:90vh;border:0;border-radius:18px;overflow:hidden;background:#0b1530;box-shadow:0 12px 40px rgba(30,40,100,.18)}' +
    '@media (prefers-reduced-motion:reduce){.pingu-embed-pingu{animation:none!important}}';
  if (!document.querySelector('style[data-pingu-embed]')) {
    var style = document.createElement('style');
    style.setAttribute('data-pingu-embed', '');
    style.textContent = css;
    document.head.appendChild(style);
  }

  var PINGU_SVG = '<svg viewBox="0 0 50 60" aria-hidden="true">' +
    '<ellipse cx="25" cy="57" rx="13" ry="2.5" fill="rgba(0,0,0,.18)"/>' +
    '<ellipse cx="17" cy="55" rx="7" ry="3" fill="#ff9f1c"/><ellipse cx="33" cy="55" rx="7" ry="3" fill="#ff9f1c"/>' +
    '<path d="M25 6c11 0 17 10 17 25 0 15-7 24-17 24S8 46 8 31C8 16 14 6 25 6z" fill="#1d2a44"/>' +
    '<path d="M25 18c7 0 11 7 11 16 0 10-5 17-11 17s-11-7-11-17c0-9 4-16 11-16z" fill="#fff"/>' +
    '<path d="M9 27c-5 4-6 11-4 15 3-3 5-7 6-11z" fill="#1d2a44"/><path d="M41 27c5 4 6 11 4 15-3-3-5-7-6-11z" fill="#1d2a44"/>' +
    '<circle cx="19.5" cy="17" r="4.2" fill="#fff"/><circle cx="30.5" cy="17" r="4.2" fill="#fff"/>' +
    '<circle cx="20.3" cy="17.6" r="2" fill="#1d2a44"/><circle cx="29.7" cy="17.6" r="2" fill="#1d2a44"/>' +
    '<path d="M21 22.5h8l-4 4.5z" fill="#ff9f1c"/>' +
    '<path d="M12 29c8 3 18 3 26 0v4c-8 3-18 3-26 0z" fill="#e63946"/><path d="M33 31l5 9-4 1-3-8z" fill="#e63946"/>' +
    '<text x="25" y="33.2" font-size="3.6" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="#fff">KPS</text>' +
    '</svg>';

  /* ============ ancienne intégration en iframe (data-mode="iframe") ============ */
  function frameURL(inline) {
    var q = ['embed=' + (inline ? 'inline' : '1')];
    if (startLang) q.push('lang=' + startLang);
    if (opt.theme) q.push('theme=' + encodeURIComponent(opt.theme));
    return BASE + 'index.html?' + q.join('&');
  }
  function makeFrame(cls, inline) {
    var f = document.createElement('iframe');
    f.className = cls; f.src = frameURL(inline); f.title = tr().title;
    f.allow = 'autoplay; fullscreen; vibrate; gamepad'; f.setAttribute('allowfullscreen', '');
    return f;
  }
  var useFrame = opt.mode === 'iframe';

  /* ============ démarrage automatique selon les attributs du <script> ============ */
  function whenReady(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }

  if (opt.manual !== undefined) return;   // data-manual : l'API seule, le site gère l'affichage
  if (opt.inline) {
    whenReady(function () {
      var host = document.querySelector(opt.inline);
      if (!host) { console.warn('[Pingu] élément introuvable : ' + opt.inline); return; }
      if (useFrame) host.appendChild(makeFrame('pingu-embed-inline', true));
      else {
        if (host.clientHeight < 200) host.style.height = 'min(80vh, 760px)';
        api.mount(host, { lang: startLang, theme: opt.theme });
      }
    });
    return;
  }

  /* lanceur flottant + jeu par-dessus la page */
  var launcher, overlay, frameBox, lastFocus;
  function open() {
    lastFocus = document.activeElement;
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'pingu-embed-overlay';
      overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', tr().title);
      overlay.innerHTML = '<button type="button" class="pingu-embed-close">✕</button>';
      frameBox = document.createElement('div'); frameBox.className = 'pingu-embed-frame';
      overlay.appendChild(frameBox);
      overlay.querySelector('button').addEventListener('click', close);
      document.body.appendChild(overlay);
    }
    var b = overlay.querySelector('button'); b.setAttribute('aria-label', tr().close); b.title = tr().close;
    overlay.hidden = false;
    document.documentElement.style.setProperty('overflow', 'hidden', 'important');
    launcher.style.display = 'none';
    if (useFrame) {
      frameBox.innerHTML = '';
      var f = makeFrame('pingu-embed-inline', false);
      f.style.cssText = 'width:100%;height:100%;max-height:none;min-height:0;aspect-ratio:auto;border-radius:0';
      frameBox.appendChild(f);
    } else api.mount(frameBox, { lang: startLang, theme: opt.theme, onExit: close });
  }
  function close() {
    if (!overlay || overlay.hidden) return;
    if (useFrame) frameBox.innerHTML = ''; else api.hide();
    overlay.hidden = true;
    document.documentElement.style.removeProperty('overflow');
    launcher.style.display = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  window.addEventListener('message', function (e) { if (e.data === 'pingu:close') close(); });

  function build() {
    var lang = startLang || 'fr';
    launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'pingu-embed-launcher';
    launcher.setAttribute('aria-label', opt.label || T[lang].play);
    launcher.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    launcher.innerHTML = '<span class="pingu-embed-bubble">' + (opt.label || T[lang].play) + '</span><span class="pingu-embed-pingu">' + PINGU_SVG + '</span>';
    launcher.addEventListener('click', open);
    document.body.appendChild(launcher);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var pg = launcher.querySelector('.pingu-embed-pingu');
    var walk = function () {
      if ((overlay && !overlay.hidden) || launcher.matches(':hover')) return;
      var d = Math.min(160, window.innerWidth * 0.2) * (side === 'right' ? -1 : 1);
      launcher.classList.add('walking');
      pg.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + d + 'px)' }, { transform: 'translateX(' + d + 'px) scaleX(-1)' }, { transform: 'translateX(0) scaleX(-1)' }, { transform: 'translateX(0)' }],
        { duration: 4200, easing: 'ease-in-out' }).finished.then(function () { launcher.classList.remove('walking'); });
    };
    setTimeout(walk, 2500); setInterval(walk, 16000);
  }
  whenReady(build);
  api.open = open; api.close = close;
})();
