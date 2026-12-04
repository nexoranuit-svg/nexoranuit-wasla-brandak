/* ==========================================================
   Entrées : clavier + boutons tactiles (multi-touch).
   ========================================================== */
window.PG = window.PG || {};

PG.Input = (function () {
  const held = { left: false, right: false, up: false, down: false, jump: false };
  const pressed = { jump: false, up: false, down: false };
  const handlers = {};   // callbacks d'événements (pause, mute, inspect…)

  /** Table touche → action, reconstruite à partir des paramètres (touches réassignables). */
  let KEYMAP = {};
  function buildKeymap() {
    const S = PG.Settings;
    const keys = S ? S.get('keys') : { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jump: 'Space', pause: 'Escape' };
    const alt = S ? S.ALT_KEYS : {};
    const map = {};
    for (const a in alt) for (const c of alt[a]) map[c] = a;   // alternatives d'abord…
    map.Escape = 'pause';                                        // Échap met toujours en pause
    for (const a in keys) map[keys[a]] = a;                      // …les touches choisies l'emportent
    KEYMAP = map;
  }
  buildKeymap();
  if (PG.Settings) PG.Settings.onChange((k) => { if (k === 'keys') buildKeymap(); });
  let capture = null;   // réassignation : la prochaine touche est envoyée à ce callback

  const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA'];
  let konamiPos = 0;

  function set(action, on) {
    if (on && !held[action] && action in pressed) pressed[action] = true;
    held[action] = on;
  }

  // Intégré dans un site : on ne capte le clavier que si le jeu est affiché,
  // et jamais pendant la saisie dans un champ du site.
  function siteField(e) {
    if (!PG.host.embedded) return false;
    const t = e.composedPath ? e.composedPath()[0] : e.target;
    if (!t || !t.closest) return false;
    const inGame = t.getRootNode && t.getRootNode() === PG.host.root;
    return !inGame && !!t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
  }
  window.addEventListener('keydown', (e) => {
    // ne pas intercepter les raccourcis système
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!PG.host.active() || siteField(e)) return;
    if (capture) {
      e.preventDefault(); e.stopPropagation();
      const fn = capture; capture = null;
      fn(e.code);
      return;
    }
    // une fenêtre de confirmation est ouverte : le navigateur gère Échap / Tab / Entrée
    if (PG.host.root.querySelector('dialog[open]')) return;
    // code secret
    konamiPos = (e.code === KONAMI[konamiPos]) ? konamiPos + 1 : (e.code === KONAMI[0] ? 1 : 0);
    if (konamiPos === KONAMI.length) { konamiPos = 0; handlers.konami && handlers.konami(); }

    const a = KEYMAP[e.code];
    if (a === 'pause') {
      if (e.repeat) return;
      e.preventDefault(); handlers.pause && handlers.pause();
      return;
    }
    if (a) {
      if (handlers.isPlaying && handlers.isPlaying()) e.preventDefault();
      if (!e.repeat) set(a, true);
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyM') handlers.mute && handlers.mute();
    else if (e.code === 'KeyI') handlers.inspect && handlers.inspect();
    else if (e.code === 'Enter') handlers.enter && handlers.enter(e);
  });
  window.addEventListener('keyup', (e) => {
    const a = KEYMAP[e.code];
    if (a && a !== 'pause') set(a, false);
  });
  window.addEventListener('blur', () => { releaseAll(); handlers.blur && handlers.blur(); });

  function releaseAll() {
    for (const k in held) held[k] = false;
  }

  /** Boutons tactiles : pointerdown/up avec capture pour un vrai multi-touch. */
  function bindTouch(root) {
    root.querySelectorAll('[data-key]').forEach((btn) => {
      const action = btn.dataset.key;
      const down = (e) => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        btn.classList.add('held');
        set(action, true);
        PG.Audio.unlock();
      };
      const up = (e) => {
        e.preventDefault();
        btn.classList.remove('held');
        set(action, false);
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  return {
    held,
    /** Lit et consomme un appui (front montant). */
    consume(action) { const v = pressed[action]; pressed[action] = false; return v; },
    clearPressed() { for (const k in pressed) pressed[k] = false; },
    releaseAll,
    bindTouch,
    on(name, fn) { handlers[name] = fn; },
    /** Attend la prochaine touche (écran « Configurer les contrôles »). */
    captureNext(fn) { releaseAll(); capture = fn; },
    cancelCapture() { capture = null; },
    get capturing() { return !!capture; },
    /** Utilisé par les tests automatisés. */
    _set: set,
  };
})();
