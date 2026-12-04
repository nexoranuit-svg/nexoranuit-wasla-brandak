/* ==========================================================
   Jeu : machine à états, boucle, HUD, écrans, sauvegarde.
   ========================================================== */
window.PG = window.PG || {};

(function () {
  const $ = (id) => PG.host.root.getElementById(id);
  const STEP = 1 / 120;
  const DIFF = () => PG.Settings.diff();
  const startLives = () => DIFF().lives;
  const maxLives = () => Math.max(5, startLives());

  const game = {
    state: 'menu',         // menu | transition | playing | paused | gameover | victory
    levelN: 1,
    score: 0,
    lives: 3,
    fish: 0,
    secrets: 0,
    totalTime: 0,
    levelStartScore: 0,
    levelStartFish: 0,
    engine: null,
    level: null,
    said: {},
    inspect: false,
    disco: false,
    input: PG.Input,
    worldEl: $('world'),
    gameEl: $('game'),
    hits: 0,              // vies perdues pendant la page
    limit: 0,             // compte à rebours (s), 0 = aucun
    bonusTime: 0,         // secondes gagnées avec les <time>
    timeUpPending: false,
    chaseMul: 1,
    fxOn: true,
  };
  PG.game = game;

  /* ---------------- écrans ---------------- */
  function show(id) {
    PG.host.root.querySelectorAll('.screen.active').forEach((s) => s.classList.remove('active'));
    if (id) $(id).classList.add('active');
    // musique : thème du menu sur tous les écrans hors jeu
    if (id && id !== 'screen-transition') PG.Audio.music('menu');
  }
  function overlay(id, on) { $(id).classList.toggle('active', on); }

  /* ---------------- HUD ---------------- */
  const hud = { score: -1, lives: -1, fish: -1, time: -1, prog: -1 };
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  function renderHUD(force) {
    if (force || hud.score !== game.score) { $('hud-score').textContent = game.score; if (!force) bump($('hud-score')); hud.score = game.score; }
    if (force || hud.fish !== game.fish) { $('hud-fish').textContent = game.fish; if (!force) bump($('hud-fish')); hud.fish = game.fish; }
    if (force || hud.lives !== game.lives) {
      const box = $('hud-lives');
      const n = Math.max(startLives(), game.lives);
      let html = '';
      for (let i = 0; i < n; i++) html += `<span class="heart${i < game.lives ? '' : ' lost'}${!force && i === game.lives - 1 && game.lives > hud.lives ? ' pop' : ''}"></span>`;
      box.innerHTML = html;
      hud.lives = game.lives;
    }
    if (game.engine) {
      const t = game.limit ? Math.max(0, Math.ceil(timeLeft())) : Math.floor(game.engine.time);
      if (force || t !== hud.time) {
        $('hud-time').textContent = fmtTime(t);
        const chip = $('hud-time').parentElement;
        chip.classList.toggle('countdown', !!game.limit);
        chip.classList.toggle('warn', !!game.limit && t <= 10);
        if (game.limit && t <= 5 && t > 0 && t !== hud.time && !force) PG.Audio.play('click');
        hud.time = t;
      }
      const p = Math.round(Math.min(100, (game.engine.P.x / (game.level.W - 60)) * 100));
      if (force || p !== hud.prog) { $('hud-progress').value = p; hud.prog = p; }
    }
  }
  function fmtTime(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function timeLeft() { return game.limit + game.bonusTime - (game.engine ? game.engine.time : 0); }
  // Isole un nombre (score, temps) pour qu'il reste lisible au milieu d'un texte arabe (RTL)
  function num(v) { return '<bdi dir="ltr">' + v + '</bdi>'; }
  function esc(str) { return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // Titre / sous-titre d'une page dans la langue courante
  function levelText(n, part) { return PG.t(`lvl${n}.${part}`); }
  function renderTransitionText() {
    const n = game.levelN;
    $('tr-kicker').textContent = PG.t('tr.kicker', { n: '\u2066' + n, total: PG.LEVEL_COUNT + '\u2069' }) + ' · ' + PG.t('diff.' + PG.Settings.get('difficulty'));
    $('tr-title').textContent = levelText(n, 'title');
    $('tr-sub').textContent = levelText(n, 'sub');
    $('tr-goal').textContent = '🎯 ' + levelText(n, 'goal');
  }

  let toastTimer = 0;
  game.toast = function (html, ms = 2600) {
    const t = $('toast');
    t.innerHTML = html;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  };
  game.flash = function () { if (!game.fxOn) return; const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); };

  /* ---------------- API utilisée par le moteur ---------------- */
  game.addScore = function (n, x, y) {
    game.score += n;
    if (game.engine && x !== undefined) game.engine.fx.popup(x, y, '+' + n);
  };
  game.addFish = function (n) { game.fish += n; };
  game.addLife = function () {
    if (game.lives < maxLives()) game.lives++;
    else game.addScore(500);
    game.toast(PG.t('toast.life'));
  };
  game.loseLife = function () {
    game.lives = Math.max(0, game.lives - 1);
    game.hits++;
    game.gameEl.animate([{ filter: 'saturate(3) hue-rotate(-30deg)' }, { filter: 'none' }], { duration: 400 });
    return game.lives;
  };
  game.secretFound = function (x, y) {
    game.secrets++;
    game.addScore(250, x, y);
    game.toast(PG.t('toast.secret'));
  };
  game.afterDeath = function () {
    if (game.lives <= 0) return gameOver();
    if (game.timeUpPending) { game.timeUpPending = false; return restartLevel(); }
    game.engine.respawn();
  };
  /** Bonus de temps (<time> du niveau chronométré). */
  game.addTime = function (s) {
    if (!game.limit) { game.addScore(50); return; }
    game.bonusTime += s;
    game.addScore(25);
    bump($('hud-time'));
  };
  function timeUp() {
    const e = game.engine;
    if (!e || e.mode !== 'play') return;
    game.loseLife();
    PG.Audio.play('die');
    game.toast(PG.t('toast.timeUp'), 2200);
    e.mode = 'dead'; e.modeT = 1.4; e.respawnPending = false;
    e.view.setAnim('dead');
    game.timeUpPending = game.lives > 0;
  }
  game.levelComplete = function () {
    const e = game.engine, L = game.level, d = DIFF();
    const t = e.time;
    const coins = L.ents.filter((x) => x.role === 'coin');
    const got = coins.filter((x) => x.taken).length;
    const need = Math.ceil(coins.length * 0.7);
    const c2 = got >= need;
    const c3 = t <= L.par;
    const stars = 1 + (c2 ? 1 : 0) + (c3 ? 1 : 0);
    const base = game.score;
    const timeBonus = L.limit ? Math.round(Math.max(0, timeLeft()) * 20) : Math.max(0, Math.round((L.par - t) * 10));
    const livesBonus = game.lives * 100;
    const noHit = game.hits === 0 ? 300 : 0;
    const total = Math.round((base + timeBonus + livesBonus + noHit) * d.score);
    const run = {
      n: game.levelN, score: total, time: t, stars, lives: game.lives, hits: game.hits,
      bugs: e.enemies.filter((x) => !x.alive).length, fish: game.fish, secrets: game.secrets,
      diff: PG.Settings.get('difficulty'),
      coins: got, coinsTotal: coins.length, coinsNeed: need, c2, c3, par: L.par,
      breakdown: { base, timeBonus, livesBonus, noHit, mul: d.score },
    };
    const res = PG.Progress.recordRun(run);
    game.lastRun = { run, res };
    game.toast(PG.t('toast.levelDone', { time: num(fmtTime(t)), bonus: num(timeBonus) }), 1600);
    PG.Audio.duck(true);
    setTimeout(() => {
      if (game.state !== 'playing') return;
      levelEnd(run, res);
    }, 1500);
  };
  game.parallax = function (cx, cy) {
    if (!parallaxEls) return;
    parallaxEls[0].style.transform = `translate3d(${-(cx * 0.04) % 600}px, ${-cy * 0.02}px, 0)`;
    parallaxEls[1].style.transform = `translate3d(${-(cx * 0.08) % 520}px, ${-cy * 0.04}px, 0)`;
    parallaxEls[2].style.transform = `translate3d(${-(cx * 0.18) % 360}px, ${-cy * 0.08}px, 0)`;
  };
  let parallaxEls = null;

  /* ---------------- flux de jeu ---------------- */
  /** Lance une page avec un compteur neuf (score, vies selon la difficulté). */
  function startGame(n = 1) {
    PG.Audio.unlock();
    game.score = 0; game.lives = startLives(); game.fish = 0; game.secrets = 0; game.hits = 0;
    game.said = {};
    goLevel(n);
  }

  function goLevel(n) {
    game.state = 'transition';
    game.levelN = n;
    const tpl = $('level-' + n);
    $('tr-url').textContent = tpl.dataset.url;
    renderTransitionText();
    const prog = $('tr-progress');
    prog.value = 0;
    $('hud').hidden = true;
    $('touch').hidden = true;
    show('screen-transition');
    PG.Audio.duck(false);

    const t0 = performance.now();
    const DUR = PG.Settings.get('anim') ? 1300 : 700;
    let loaded = false;
    (function tick(now) {
      const k = Math.min(1, (now - t0) / DUR);
      prog.value = Math.round(k * 100);
      if (k > 0.4 && !loaded) { loaded = true; loadLevel(n); }
      if (k < 1) requestAnimationFrame(tick);
      else {
        show(null);
        $('hud').hidden = false;
        $('touch').hidden = !game.touchMode;
        game.state = 'playing';
        last = performance.now(); acc = 0;
        PG.Input.clearPressed();
        renderHUD(true);
        PG.Audio.music(game.level.theme);
        setTimeout(() => game.toast(`<b>${esc(levelText(n, 'title'))}</b><br><small>${esc(levelText(n, 'goal'))}</small>`, 3000), 150);
      }
    })(t0);
  }

  function loadLevel(n) {
    game.level = new PG.Level(n, game.worldEl);
    game.engine = new PG.Engine(game, game.level);
    // difficulté : vitesse des bugs, du poursuivant, durée du chrono
    const d = DIFF();
    // (en Difficile, plafond à 150 px/s pour rester jouable : Pingu court à 270 px/s)
    game.engine.enemies.forEach((x) => { x.speed = d.enemy > 1 ? Math.min(x.speed * d.enemy, Math.max(x.speed, 150)) : x.speed * d.enemy; });
    game.chaseMul = d.chase;
    game.limit = game.level.limit ? Math.round(game.level.limit * d.time) : 0;
    game.bonusTime = 0;
    game.timeUpPending = false;
    game.fxOn = PG.Settings.get('fx');
    game.shakeOn = PG.Settings.get('shake');
    game.speedMul = PG.Settings.speedMul();
    game.sensMul = PG.Settings.sensMul();
    // Pingu plus lent : la sélection de la page 10 ralentit d'autant (le niveau reste faisable)
    if (game.speedMul < 1) game.chaseMul *= game.speedMul;
    game.gameEl.dataset.theme = game.level.theme;
    game.gameEl.classList.remove('menu-bg');
    game.levelStartScore = game.score;
    game.levelStartFish = game.fish;
    game.levelStartSecrets = game.secrets;
    game.levelStartHits = game.hits;
    $('hud-url').textContent = game.level.url;
    $('hud-level').textContent = `${n}/${PG.LEVEL_COUNT}`;
    game.engine.render(1, PG.host.width(), PG.host.height(), scale());
  }

  function restartLevel() {
    game.score = game.levelStartScore;
    game.fish = game.levelStartFish;
    game.secrets = game.levelStartSecrets || 0;
    game.hits = game.levelStartHits || 0;
    goLevel(game.levelN);
  }

  function pause(on) {
    if (on && game.state === 'playing') {
      game.state = 'paused';
      PG.Input.releaseAll();
      overlay('screen-pause', true);
      PG.Audio.duck(true);
      $('btn-resume').focus({ preventScroll: true });
    } else if (!on && game.state === 'paused') {
      overlay('screen-pause', false);
      overlay('screen-howto', false);
      overlay('screen-settings', false);
      PG.Audio.duck(false);
      game.state = 'playing';
      last = performance.now(); acc = 0;
      PG.Input.clearPressed();
    }
  }

  function gameOver() {
    game.state = 'gameover';
    $('go-score').textContent = game.score;
    $('go-level').textContent = `${game.levelN} / ${PG.LEVEL_COUNT} (${game.level.url.replace('pingu://', '')})`;  // chiffres + nom de fichier : identiques en FR/AR
    $('hud').hidden = true; $('touch').hidden = true;
    PG.Audio.duck(false);
    show('screen-gameover');
    $('btn-continue').focus({ preventScroll: true });
  }

  /* ---------------- écran de fin de niveau ---------------- */
  function levelEnd(run, res) {
    game.state = 'levelend';
    PG.Audio.duck(false);
    $('hud').hidden = true; $('touch').hidden = true;
    const n = run.n, total = PG.LEVEL_COUNT;
    $('le-kicker').innerHTML = PG.t('le.kicker', { nt: num(n + ' / ' + total) });
    const cg = PG.i18n.list('le.congrats');
    $('le-title').textContent = run.stars === 3 ? PG.t('le.perfect') : cg[Math.floor(Math.random() * cg.length)];
    const stars = $('le-stars').querySelectorAll('.le-star');
    stars.forEach((st, i) => { st.classList.remove('on', 'pop'); st.style.animationDelay = ''; });
    $('le-stars').setAttribute('aria-label', run.stars + ' / 3 ★');
    const order = [0, 1, 2];
    order.slice(0, run.stars).forEach((i, k) => {
      setTimeout(() => {
        if (game.state !== 'levelend') return;
        stars[i].classList.add('on', 'pop');
        PG.Audio.play(k === 2 ? 'gem' : 'coin');
      }, 350 + k * 380);
    });
    $('le-c1').classList.add('ok');
    $('le-c2').classList.toggle('ok', run.c2);
    $('le-c3').classList.toggle('ok', run.c3);
    $('le-c2-text').innerHTML = PG.t('le.c2', { ratio: num(run.coins + '/' + run.coinsTotal) });
    $('le-c3-text').innerHTML = PG.t('le.c3', { par: num(fmtTime(run.par)) });
    $('le-time').innerHTML = num(fmtTime(run.time) + (run.time < 60 ? '.' + Math.floor((run.time % 1) * 10) : ''));
    $('le-lives').innerHTML = Array.from({ length: run.lives }, () => '<span class="heart"></span>').join('') || '0';
    $('le-fish').textContent = run.fish;
    const b = run.breakdown;
    const rows = [['le.b.base', '+' + b.base], ['le.b.time', '+' + b.timeBonus], ['le.b.lives', '+' + b.livesBonus], ['le.b.nohit', '+' + b.noHit], ['le.b.diff', '×' + String(b.mul).replace('.', PG.i18n.lang === 'fr' ? ',' : '.')]];
    $('le-breakdown').innerHTML = rows.map(([k, v]) => `<dt>${esc(PG.t(k))}</dt><dd>${num(v)}</dd>`).join('');
    countUp($('le-score'), run.score);

    const badges = [];
    if (res.newBest) badges.push(PG.t('le.newBest'));
    if (res.rank) badges.push(res.rank === 1 ? PG.t('le.rank1') : PG.t('le.rank', { rank: num(res.rank) }));
    if (res.unlockedNext) badges.push(PG.t('le.unlocked', { n: num(n + 1) }));
    if (run.secrets > 0) badges.push(PG.t('le.secret'));
    res.achievements.forEach((a) => badges.push(`${a.icon} ${esc(PG.t('ach.' + a.id + '.n'))}`));
    res.skins.forEach((id) => badges.push(`🎁 ${esc(PG.t('skin.' + id))}`));
    $('le-badges').innerHTML = badges.map((x, i) => `<span class="badge" style="--i:${i}">${x}</span>`).join('');
    res.achievements.forEach((a, i) => setTimeout(() => game.toast(PG.t('toast.ach', { name: esc(PG.t('ach.' + a.id + '.n')) })), 1400 + i * 2700));

    const next = $('btn-le-next');
    next.dataset.i18n = n < total ? 'le.next' : 'le.end';
    next.textContent = PG.t(next.dataset.i18n);
    show('screen-levelend');
    if (run.stars === 3 && PG.Settings.get('anim')) confetti(36);
    next.focus({ preventScroll: true });
    refreshMenu();
  }

  function countUp(el, to) {
    if (!PG.Settings.get('anim')) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 900;
    (function f(now) {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }

  function victory() {
    game.state = 'victory';
    PG.Audio.play('victory');
    const s = PG.Progress.summary();
    let sum = 0, time = 0, best = 0, secrets = 0;
    for (let n = 1; n <= PG.LEVEL_COUNT; n++) {
      const l = PG.Progress.level(n);
      sum += l.best || 0; time += l.bestTime || 0; best = Math.max(best, l.best || 0); if (l.secret) secrets++;
    }
    $('v-score').textContent = sum;
    $('v-fish').textContent = PG.Progress.stats.fish;
    $('v-stars').textContent = `${s.stars}/${PG.LEVEL_COUNT * 3}`;
    $('v-secrets').textContent = `${secrets}/${PG.LEVEL_COUNT}`;
    $('v-time').textContent = fmtTime(time);
    $('v-best').textContent = best;
    $('hud').hidden = true; $('touch').hidden = true;
    show('screen-victory');
    confetti();
    $('btn-replay').focus({ preventScroll: true });
  }

  function toMenu() {
    game.state = 'menu';
    game.engine = null;
    game.worldEl.replaceChildren();
    game.gameEl.classList.add('menu-bg');
    $('hud').hidden = true; $('touch').hidden = true;
    refreshMenu();
    show('screen-menu');
  }

  function openSelect() {
    if (game.state === 'paused' || game.state === 'playing' || game.state === 'levelend' || game.state === 'gameover' || game.state === 'victory') {
      game.state = 'menu';
      game.engine = null;
      game.worldEl.replaceChildren();
      game.gameEl.classList.add('menu-bg');
      game.gameEl.dataset.theme = '';
      $('hud').hidden = true; $('touch').hidden = true;
      overlay('screen-pause', false);
      PG.Audio.duck(false);
    }
    game.state = 'menu';
    PG.UI.renderSelect();
    show('screen-select');
    const first = PG.host.root.querySelector('#level-grid .lv-card.current') || PG.host.root.querySelector('#level-grid .lv-card:not(.locked)');
    if (first) first.focus({ preventScroll: true });
  }

  function confetti(count = 70) {
    if (!PG.Settings.get('fx')) return;
    const colors = ['#ff6b3d', '#ffd166', '#2ecc71', '#1d72e8', '#e63946', '#b44dff'];
    for (let i = 0; i < count; i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.style.left = Math.random() * 100 + '%';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = 2 + Math.random() * 2.5 + 's';
      c.style.animationDelay = Math.random() * 0.8 + 's';
      PG.host.body.appendChild(c);
      c.addEventListener('animationend', () => c.remove());
    }
  }

  /* ---------------- boucle ---------------- */
  let last = performance.now(), acc = 0;
  function scale() {
    const W = PG.host.width(), H = PG.host.height();
    const portrait = H > W;
    const s = portrait ? Math.min(W / 420, H / 900) : Math.min(H / 560, W / 760);
    // marge basse (en px écran) pour que les commandes tactiles ne masquent pas le sol
    game.camPad = game.touchMode ? (portrait ? 250 : 30) : 0;
    return Math.max(0.42, Math.min(1.6, s));
  }
  function loop(now) {
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.state === 'playing' && game.engine && PG.host.active()) {
      acc += dt;
      while (acc >= STEP) {
        game.engine.step(STEP, PG.Input); acc -= STEP;
        if (game.limit && game.engine.mode === 'play' && timeLeft() <= 0) timeUp();
      }
      game.engine.render(dt, PG.host.width(), PG.host.height(), scale());
      renderHUD(false);
    }
    requestAnimationFrame(loop);
  }

  /* ---------------- menu ---------------- */
  function refreshMenu() {
    const P = PG.Progress, sm = P.summary();
    const best = P.board.length ? P.board[0].score : 0;
    $('best-score').textContent = best;
    $('menu-stars').textContent = sm.stars;
    $('menu-stars-max').textContent = PG.LEVEL_COUNT * 3;
    $('menu-done').textContent = sm.done;
    $('menu-ach').textContent = P.achCount();
    $('menu-ach-max').textContent = P.ACHIEVEMENTS.length;
    applySkin();
  }
  function applySkin() {
    const sk = PG.Progress.skin;
    ['game', 'menu-pingu', 'victory-pingu'].forEach((id) => { $(id).dataset.skin = sk; });
  }
  function grantAch(id) {
    const a = PG.Progress.grant(id);
    if (!a) return;
    setTimeout(() => game.toast(PG.t('toast.ach', { name: esc(PG.t('ach.' + id + '.n')) })), 700);
    refreshMenu();
  }

  function syncSoundLabels() {
    const on = PG.Audio.enabled;
    const label = PG.t(on ? 'sound.on' : 'sound.off');
    $('btn-sound').setAttribute('aria-pressed', on);
    $('btn-sound').setAttribute('aria-label', label);
    $('btn-sound').title = label + ' (M)';
    $('btn-sound').classList.toggle('off', !on);
    $('btn-pause-sound').textContent = label;
    $('btn-sound-hud').classList.toggle('off', !on);
  }
  function toggleSound() { PG.Audio.toggle(); syncSoundLabels(); PG.Audio.play('click'); if ($('screen-settings').classList.contains('active')) $('set-sound').checked = PG.Audio.enabled; }
  game.syncSound = syncSoundLabels;

  function toggleInspect() {
    if (game.state !== 'playing' && game.state !== 'paused') return;
    game.inspect = !game.inspect;
    game.gameEl.classList.toggle('inspect', game.inspect);
    $('btn-inspect').classList.toggle('on', game.inspect);
    game.toast(PG.t(game.inspect ? 'toast.inspectOn' : 'toast.inspectOff'), 2000);
  }

  let menuClicks = 0;
  // Texte actuel de la bulle du menu (rejoué lors d'un changement de langue)
  function menuBubbleKey() {
    return menuClicks >= 5 ? PG.t('menu.secret') : PG.i18n.list('menu.lines')[menuClicks % 5];
  }

  /** Tout ce qui est généré en JS est re-rendu dans la nouvelle langue. */
  function onLanguageChange() {
    syncSoundLabels();
    refreshMenu();
    PG.UI && PG.UI.onLanguage();
    if (game.state === 'levelend' && game.lastRun) {
      const { run, res } = game.lastRun;
      const keep = game.state; levelEnd(run, res); game.state = keep;
    }
    $('menu-bubble').innerHTML = menuBubbleKey();
    if (game.state === 'transition') renderTransitionText();
    // Le niveau vivant est déjà retraduit par i18n.apply(document) ; les cases de
    // sauvegarde ont une largeur qui dépend du texte : on relit leur boîte.
    if (game.level) {
      game.level.ents.forEach((e) => {
        if (e.role === 'checkpoint') { const r = game.level.worldRect(e.el); e.w = r.w; e.h = r.h; }
      });
    }
    if (game.state !== 'menu') game.toast(PG.t('lang.changed'), 1400);
  }

  function bindUI() {
    // menu
    $('menu-pingu').innerHTML = PG.pinguSVG();
    $('victory-pingu').innerHTML = PG.pinguSVG();
    $('about-pingu').innerHTML = PG.pinguSVG();
    $('menu-pingu').addEventListener('click', () => {
      const p = $('menu-pingu');
      p.classList.remove('spin'); void p.offsetWidth; p.classList.add('spin');
      PG.Audio.play('jump');
      menuClicks++;
      if (menuClicks === 5) {
        PG.Progress.unlockAll();
        grantAch('curious');
        refreshMenu();
        PG.Audio.play('secret');
        $('menu-bubble').innerHTML = PG.t('menu.secret');
      } else {
        $('menu-bubble').innerHTML = menuBubbleKey();
      }
    });
    $('btn-play').addEventListener('click', () => { PG.Audio.unlock(); PG.Audio.play('click'); openSelect(); });
    $('btn-settings').addEventListener('click', () => { PG.Audio.unlock(); PG.Audio.play('click'); PG.UI.openSettings(); });
    $('btn-awards').addEventListener('click', () => { PG.Audio.unlock(); PG.Audio.play('click'); PG.UI.openAwards(); });
    $('btn-sel-back').addEventListener('click', () => { PG.Audio.play('click'); toMenu(); });
    $('btn-sel-diff').addEventListener('click', () => { PG.Audio.play('click'); PG.UI.openSettings('general'); });
    $('btn-howto').addEventListener('click', () => { PG.Audio.play('click'); overlay('screen-howto', true); });
    $('btn-about').addEventListener('click', () => { PG.Audio.unlock(); PG.Audio.play('click'); overlay('screen-about', true); $('screen-about').querySelector('[data-close]').focus({ preventScroll: true }); });
    $('btn-sound').addEventListener('click', toggleSound);
    PG.host.root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { PG.Audio.play('click'); overlay(b.dataset.close, false); }));

    // langue : boutons FR / AR (menu + pause), changement instantané
    PG.host.root.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.lang === PG.i18n.lang) return;
      PG.Audio.play('click');
      PG.i18n.set(b.dataset.lang);
    }));
    PG.i18n.onChange(onLanguageChange);

    // HUD
    $('btn-pause').addEventListener('click', () => pause(true));
    $('btn-sound-hud').addEventListener('click', toggleSound);
    $('btn-inspect').addEventListener('click', toggleInspect);

    // pause
    $('btn-resume').addEventListener('click', () => pause(false));
    // confirmations : recommencer / quitter la partie en cours
    const ask = (title, text, ok) => PG.UI.confirmDialog(title, text, { ok, icon: ok === 'dlg.restart' ? 'restart' : 'quit' });
    $('btn-restart-level').addEventListener('click', async () => {
      PG.Audio.play('click');
      if (!(await ask('dlg.restartTitle', 'dlg.restartText', 'dlg.restart'))) { $('btn-restart-level').focus({ preventScroll: true }); return; }
      overlay('screen-pause', false); restartLevel();
    });
    $('btn-pause-sound').addEventListener('click', toggleSound);
    $('btn-pause-howto').addEventListener('click', () => overlay('screen-howto', true));
    $('btn-pause-settings').addEventListener('click', () => { PG.Audio.play('click'); PG.UI.openSettings(); });
    $('btn-pause-select').addEventListener('click', async () => {
      PG.Audio.play('click');
      if (!(await ask('dlg.quitTitle', 'dlg.quitText', 'dlg.quit'))) { $('btn-pause-select').focus({ preventScroll: true }); return; }
      openSelect();
    });
    $('btn-quit').addEventListener('click', async () => {
      PG.Audio.play('click');
      if (!(await ask('dlg.quitTitle', 'dlg.quitText', 'dlg.quit'))) { $('btn-quit').focus({ preventScroll: true }); return; }
      toMenu();
    });

    // game over / victoire
    $('btn-continue').addEventListener('click', () => startGame(game.levelN));
    $('btn-go-select').addEventListener('click', openSelect);
    $('btn-retry').addEventListener('click', () => startGame(1));
    $('btn-go-menu').addEventListener('click', toMenu);
    $('btn-replay').addEventListener('click', () => startGame(1));
    $('btn-v-select').addEventListener('click', openSelect);
    $('btn-v-menu').addEventListener('click', toMenu);

    // fin de niveau
    $('btn-le-next').addEventListener('click', () => {
      PG.Audio.play('click');
      if (game.levelN < PG.LEVEL_COUNT) startGame(game.levelN + 1);
      else victory();
    });
    $('btn-le-replay').addEventListener('click', () => { PG.Audio.play('click'); startGame(game.levelN); });
    $('btn-le-select').addEventListener('click', () => { PG.Audio.play('click'); openSelect(); });

    // Les vrais <button>/<a> du monde réagissent aussi à la souris
    game.worldEl.addEventListener('click', (e) => {
      const t = e.target.closest('button, a, summary');
      if (!t) return;
      e.preventDefault();
      if (game.state !== 'playing') return;
      t.classList.remove('nudge'); void t.offsetWidth; t.classList.add('nudge');
      PG.Audio.play('denied');
      const tag = t.tagName.toLowerCase();
      game.engine && game.engine.view.say(PG.t('say.mouse', { tag }), 1800);
    });

    // clavier global
    PG.Input.on('isPlaying', () => game.state === 'playing');
    PG.Input.on('pause', () => {
      if (game.state !== 'playing' && PG.UI && PG.UI.escape()) return;   // ferme d'abord l'écran ouvert (paramètres, succès…)
      if (game.state === 'playing') pause(true);
      else if (game.state === 'paused') {
        if ($('screen-howto').classList.contains('active')) overlay('screen-howto', false);
        else pause(false);
      } else if ($('screen-howto').classList.contains('active')) overlay('screen-howto', false);
      else if (game.state === 'menu' && $('screen-select').classList.contains('active')) toMenu();
    });
    PG.Input.on('mute', toggleSound);
    PG.Input.on('inspect', toggleInspect);
    PG.Input.on('blur', () => pause(true));
    PG.Input.on('konami', () => {
      game.disco = !game.disco;
      if (game.engine) game.engine.view.flag('disco', game.disco);
      PG.Audio.play('secret');
      grantAch('disco');
      game.toast(PG.t(game.disco ? 'toast.discoOn' : 'toast.discoOff'));
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

    PG.Input.bindTouch($('touch'));

    // tactile : on affiche les commandes dès qu'un doigt touche l'écran
    // paramètres en direct
    PG.Settings.onChange((k) => {
      if (k === 'fx') game.fxOn = PG.Settings.get('fx');
      if (k === 'shake') game.shakeOn = PG.Settings.get('shake');
      if (k === 'speed') game.speedMul = PG.Settings.speedMul();
      if (k === 'sensitivity') game.sensMul = PG.Settings.sensMul();
    });

    const coarse = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    game.touchMode = coarse;
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && !game.touchMode) {
        game.touchMode = true;
        if (game.state === 'playing') $('touch').hidden = false;
      }
    });
    const checkRotate = () => {
      $('rotate-hint').hidden = !(game.touchMode && PG.host.height() > PG.host.width() && game.state === 'playing');
    };
    window.addEventListener('resize', checkRotate);
    setInterval(checkRotate, 1000);
  }

  /* ---------------- démarrage ---------------- */
  parallaxEls = [PG.host.root.querySelector('.mountains.far'), PG.host.root.querySelector('.mountains.near'), PG.host.root.querySelector('.snowfall')];
  game.gameEl.classList.add('menu-bg');
  bindUI();
  syncSoundLabels();
  refreshMenu();
  $('menu-bubble').innerHTML = menuBubbleKey();
  requestAnimationFrame(loop);

  // Intégré dans un site (pingu-embed.js) : bouton « revenir au site » dans le menu.
  // Shadow DOM : le site fournit PG.host.onExit ; iframe (?embed=1) : message à la page parente.
  const exitGame = typeof PG.host.onExit === 'function' ? () => PG.host.onExit()
    : (/[?&]embed=1\b/.test(location.search) && window.parent !== window) ? () => window.parent.postMessage('pingu:close', '*') : null;
  if (exitGame) {
    PG.host.html.classList.add('pg-embedded');
    const x = document.createElement('button');
    x.type = 'button'; x.id = 'btn-embed-close'; x.className = 'pg2-icon-btn pg2-embed-close';
    x.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
    const lbl = () => { x.setAttribute('aria-label', PG.t('embed.close')); x.title = PG.t('embed.close'); };
    lbl(); PG.i18n.onChange(lbl);
    x.addEventListener('click', () => { PG.Audio.play('click'); exitGame(); });
    const card = PG.host.root.querySelector('#screen-menu .pg2-menu-main');
    if (card) card.appendChild(x);   // coin supérieur de la carte du menu
  }

  // Petit accès pour les tests automatisés et le débogage
  PG.flow = { show, overlay, startGame, toMenu, openSelect, refreshMenu, applySkin, esc, num, fmtTime, levelText };
  PG.debug = { startGame, goLevel, pause, toMenu, gameOver, victory, levelEnd, openSelect, timeLeft };
})();
