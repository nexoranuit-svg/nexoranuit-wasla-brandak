/* ==========================================================
   Progression : niveaux débloqués, étoiles, records, succès,
   récompenses secrètes (tenues de Pingu) et classement personnel.
   Sauvegarde automatique dans localStorage (« pingu.progress »).
   ========================================================== */
window.PG = window.PG || {};

PG.Progress = (function () {
  const KEY = 'pingu.progress';
  const COUNT = () => PG.LEVEL_COUNT || 10;

  /** Succès. `secret: true` = masqué (« ??? ») tant qu'il n'est pas obtenu. */
  const ACHIEVEMENTS = [
    { id: 'first',    icon: '🐧', test: (s) => s.done >= 1 },
    { id: 'perfect',  icon: '⭐', test: (s, r) => r && r.stars === 3 },
    { id: 'stars15',  icon: '🌟', test: (s) => s.stars >= 15 },
    { id: 'stars30',  icon: '💫', test: (s) => s.stars >= 30 },
    { id: 'bugs',     icon: '🐞', test: (s) => s.bugs >= 15 },
    { id: 'fisher',   icon: '🐟', test: (s) => s.fish >= 150 },
    { id: 'explorer', icon: '🔍', test: (s) => s.secrets >= 5 },
    { id: 'nohit',    icon: '🛡️', test: (s, r) => r && r.hits === 0 && r.n >= 3 },
    { id: 'chrono',   icon: '⏱️', test: (s, r) => r && r.n === 9 && r.stars === 3 },
    { id: 'champion', icon: '🏆', test: (s) => s.levels[10] && s.levels[10].done },
    { id: 'hardcore', icon: '🔥', secret: true, test: (s, r) => r && r.n === 10 && r.diff === 'hard' },
    { id: 'disco',    icon: '🪩', secret: true, test: () => false },   // débloqué par le code Konami
    { id: 'curious',  icon: '🖱️', secret: true, test: () => false },   // débloqué en cliquant 5× sur Pingu
  ];

  /** Récompenses secrètes : tenues de Pingu. */
  const SKINS = [
    { id: 'none',   need: null },
    { id: 'gold',   need: 'stars15' },     // écharpe dorée
    { id: 'shades', need: 'explorer' },    // lunettes de soleil
    { id: 'crown',  need: 'champion' },    // couronne
    { id: 'hacker', need: 'hardcore' },    // capuche verte de hacker
  ];

  const fresh = () => ({ v: 1, unlocked: 1, levels: {}, stats: { bugs: 0, fish: 0, secrets: 0 }, ach: {}, skin: 'none', board: [] });
  let data = fresh();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && raw.v === 1) data = Object.assign(fresh(), raw);
    else {
      // migration de l'ancienne sauvegarde (4 pages)
      const old = +localStorage.getItem('pingu.unlocked') || 0;
      if (old > 1) data.unlocked = Math.min(10, old);
    }
  } catch (e) { /* sauvegarde illisible : on repart de zéro */ }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* mode privé */ } }

  function summary() {
    let stars = 0, done = 0;
    for (let n = 1; n <= COUNT(); n++) {
      const l = data.levels[n];
      if (l && l.done) { done++; stars += l.stars || 0; }
    }
    return Object.assign({ stars, done, levels: data.levels }, data.stats);
  }

  function checkAchievements(run) {
    const s = summary();
    const got = [];
    for (const a of ACHIEVEMENTS) {
      if (data.ach[a.id]) continue;
      if (a.test(s, run)) { data.ach[a.id] = Date.now(); got.push(a); }
    }
    return got;
  }

  return {
    ACHIEVEMENTS, SKINS,
    get unlocked() { return data.unlocked; },
    level(n) { return data.levels[n] || { stars: 0, best: 0, bestTime: 0, done: false }; },
    isUnlocked(n) { return n <= data.unlocked; },
    summary,
    get stats() { return data.stats; },
    get board() { return data.board; },
    hasAch(id) { return !!data.ach[id]; },
    achCount() { return Object.keys(data.ach).length; },

    /**
     * Enregistre une partie terminée et renvoie ce qui a changé :
     * { newBest, newBestTime, unlockedNext, achievements: [...], skins: [...], rank }
     */
    recordRun(run) {
      const l = Object.assign({ stars: 0, best: 0, bestTime: 0, done: false, secret: false }, data.levels[run.n]);
      const out = { newBest: run.score > l.best, newBestTime: !l.bestTime || run.time < l.bestTime, unlockedNext: false, achievements: [], skins: [], rank: 0 };
      l.done = true;
      l.stars = Math.max(l.stars, run.stars);
      l.best = Math.max(l.best, run.score);
      l.bestTime = l.bestTime ? Math.min(l.bestTime, run.time) : run.time;
      if (run.secrets > 0) l.secret = true;
      data.levels[run.n] = l;
      if (run.n < COUNT() && data.unlocked < run.n + 1) { data.unlocked = run.n + 1; out.unlockedNext = true; }

      data.stats.bugs += run.bugs;
      data.stats.fish += run.fish;
      data.stats.secrets += run.secrets;

      // classement personnel : 10 meilleurs scores
      const entry = { score: run.score, n: run.n, diff: run.diff, stars: run.stars, time: Math.round(run.time * 10) / 10, date: Date.now() };
      data.board.push(entry);
      data.board.sort((a, b) => b.score - a.score || a.time - b.time);
      data.board = data.board.slice(0, 10);
      out.rank = data.board.indexOf(entry) + 1;   // 0 = hors classement

      const before = new Set(this.availableSkins());
      out.achievements = checkAchievements(run);
      out.skins = this.availableSkins().filter((id) => !before.has(id));
      save();
      return out;
    },

    /** Débloque un succès spécial (Konami, clics…). Renvoie l'objet s'il est nouveau. */
    grant(id) {
      if (data.ach[id]) return null;
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (!a) return null;
      data.ach[id] = Date.now();
      save();
      return a;
    },

    availableSkins() { return SKINS.filter((s) => !s.need || data.ach[s.need]).map((s) => s.id); },
    get skin() { return data.skin; },
    setSkin(id) { if (this.availableSkins().includes(id)) { data.skin = id; save(); } },

    unlockAll() { data.unlocked = COUNT(); save(); },
    reset() {
      data = fresh(); save();
      try { localStorage.removeItem('pingu.unlocked'); localStorage.removeItem('pingu.best'); } catch (e) { /* ignore */ }
    },
  };
})();
