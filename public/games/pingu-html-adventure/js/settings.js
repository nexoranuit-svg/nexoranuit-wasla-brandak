/* ==========================================================
   Paramètres du joueur : sauvegardés automatiquement dans
   localStorage (clé « pingu.settings »).
   La langue reste gérée par PG.i18n (clé « pingu.lang ») et
   l'activation générale du son par PG.Audio (clé « pingu.sound »).
   ========================================================== */
window.PG = window.PG || {};

PG.Settings = (function () {
  const KEY = 'pingu.settings';
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Touches par défaut (une touche principale réassignable par action). */
  const DEFAULT_KEYS = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jump: 'Space', pause: 'Escape' };
  /** Touches alternatives toujours actives (sauf si une touche principale les reprend). */
  const ALT_KEYS = { left: ['KeyA', 'KeyQ'], right: ['KeyD'], up: ['KeyW', 'KeyZ'], down: ['KeyS'], jump: [], pause: ['KeyP'] };

  /** Préréglages de difficulté. */
  const DIFF = {
    easy:   { lives: 5, enemy: 0.75, chase: 0.85, time: 1.4,  score: 0.75 },
    normal: { lives: 3, enemy: 1,    chase: 1,    time: 1,    score: 1 },
    hard:   { lives: 2, enemy: 1.3,  chase: 1.08, time: 0.85, score: 1.5 },
  };

  /** Vitesse du personnage et sensibilité (réactivité) des commandes. */
  const clamp = (v, a, b, d) => (isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d);
  const THEMES = ['auto', 'light', 'dark'];

  const defaults = () => ({
    theme: 'auto',
    masterVol: 90,
    speed: 100,          // % de la vitesse de marche (85 → 115)
    sensitivity: 100,    // % de réactivité des commandes (60 → 160)
    shake: true,
    vibration: true,
    music: true,
    musicVol: 55,
    sfxVol: 80,
    anim: !reduced,
    fx: true,
    difficulty: 'normal',
    keys: Object.assign({}, DEFAULT_KEYS),
    touchSize: 'm',
    leftHanded: false,
  });

  let data = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') {
      data = Object.assign(defaults(), raw);
      data.keys = Object.assign({}, DEFAULT_KEYS, raw.keys || {});
      if (!DIFF[data.difficulty]) data.difficulty = 'normal';
      data.speed = clamp(data.speed, 85, 115, 100);
      data.sensitivity = clamp(data.sensitivity, 60, 160, 100);
      if (!THEMES.includes(data.theme)) data.theme = 'auto';
    }
  } catch (e) { /* stockage illisible : valeurs par défaut */ }
  try {   // ?theme=light|dark|auto : thème de départ imposé par la page hôte (non enregistré)
    const qt = new URLSearchParams(location.search).get('theme');
    if (THEMES.includes(qt) && !localStorage.getItem(KEY)) data.theme = qt;
  } catch (e) { /* ignore */ }

  const listeners = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* mode privé */ } }
  function emit(k) { listeners.forEach((fn) => { try { fn(k, data[k]); } catch (e) { console.error(e); } }); }

  /** Thème de l'interface : « auto » suit le thème du système. */
  const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function resolvedTheme() { return data.theme === 'auto' ? (darkMQ && darkMQ.matches ? 'dark' : 'light') : data.theme; }

  /** Applique les réglages visuels sur <html> (classes CSS). */
  function applyClasses() {
    const h = PG.host.html;
    const th = resolvedTheme();
    h.dataset.ui = th;
    h.dataset.uiPref = data.theme;
    h.style.colorScheme = th;
    const meta = PG.host.embedded ? null : document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = th === 'dark' ? '#0f1226' : '#eef1fb';
    h.classList.toggle('no-anim', !data.anim);
    h.classList.toggle('no-fx', !data.fx);
    h.dataset.touch = data.touchSize;
    h.classList.toggle('left-handed', !!data.leftHanded);
  }
  applyClasses();
  if (darkMQ) {
    const onSys = () => { if (data.theme === 'auto') { applyClasses(); emit('theme'); } };
    darkMQ.addEventListener ? darkMQ.addEventListener('change', onSys) : darkMQ.addListener(onSys);
  }

  /** Vibrations (si l'appareil les gère et si le joueur les a activées). */
  const HAPTIC = { hurt: [60, 40, 60], fall: 120, die: [90, 50, 160], stomp: 25, life: [20, 30, 20], win: [30, 40, 30, 40, 80], spring: 15, click: 8 };
  function haptic(name) {
    if (!data.vibration || !navigator.vibrate || !HAPTIC[name]) return false;
    try { return navigator.vibrate(HAPTIC[name]); } catch (e) { return false; }
  }

  return {
    DEFAULT_KEYS, ALT_KEYS, DIFF, THEMES, haptic,
    get theme() { return resolvedTheme(); },
    speedMul() { return data.speed / 100; },
    sensMul() { return data.sensitivity / 100; },
    /** Thème + langue de l'appareil. */
    useSystem() { data.theme = 'auto'; save(); applyClasses(); emit('theme'); },
    get canVibrate() { return typeof navigator.vibrate === 'function'; },
    get(k) { return data[k]; },
    get all() { return data; },
    set(k, v) {
      if (k === 'difficulty' && !DIFF[v]) return;
      if (k === 'speed') v = clamp(v, 85, 115, 100);
      if (k === 'sensitivity') v = clamp(v, 60, 160, 100);
      if (k === 'theme' && !THEMES.includes(v)) return;
      data[k] = v;
      save(); applyClasses(); emit(k);
    },
    setKey(action, code) {
      // une touche ne peut servir qu'à une action : on échange avec l'ancienne
      const prev = data.keys[action];
      for (const a in data.keys) if (a !== action && data.keys[a] === code) data.keys[a] = prev;
      data.keys[action] = code;
      save(); emit('keys');
    },
    resetKeys() { data.keys = Object.assign({}, DEFAULT_KEYS); save(); emit('keys'); },
    /** Restaure toutes les valeurs par défaut (la langue et la progression sont conservées). */
    reset() { data = defaults(); save(); applyClasses(); Object.keys(data).forEach(emit); },
    diff() { return DIFF[data.difficulty]; },
    onChange(fn) { listeners.push(fn); },
  };
})();
