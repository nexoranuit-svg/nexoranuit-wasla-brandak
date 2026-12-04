/* ==========================================================
   Moteur : physique de Pingu, collisions avec les éléments HTML,
   ennemis, interactions, caméra.
   Pas de <canvas> : on ne fait que lire/déplacer de vrais éléments.
   ========================================================== */
window.PG = window.PG || {};

const PHYS = {
  G: 2100,          // gravité (px/s²)
  JUMP: 800,        // vitesse de saut  → ~150 px de haut
  MOVE: 270,        // vitesse de marche
  ACC_GROUND: 2600,
  ACC_AIR: 1600,
  FRICTION: 2400,
  MAX_FALL: 1000,
  BOUNCE: 1150,     // bouton « Envoyer » → ~315 px
  STOMP: 520,
  COYOTE: 0.1,
  BUFFER: 0.13,
};

// Bulles de Pingu : textes fournis par le système i18n (js/i18n.js)
const SAY = {
  solid: (t) => PG.t('say.solid', { tag: t }),
  platform: (t) => PG.t('say.platform', { tag: t }),
  crumble: () => PG.t('say.crumble'),
  switch: () => PG.t('say.switch'),
  bounce: () => PG.t('say.bounce'),
  grow: () => PG.t('say.grow'),
  water: () => PG.t('say.water'),
  portal: () => PG.t('say.portal'),
  ladder: () => PG.t('say.ladder'),
  checkpoint: () => PG.t('say.checkpoint'),
  secret: () => PG.t('say.secret'),
  door: () => PG.t('say.door'),
  mover: () => PG.t('say.mover'),
};

PG.Engine = class {
  constructor(game, level) {
    this.g = game;
    this.L = level;
    this.fx = new PG.FX(level.fxLayer);
    this.el = PG.createPinguElement();
    level.root.appendChild(this.el);
    this.view = new PG.PinguView(this.el);
    if (game.disco) this.view.flag('disco', true);

    // Catégories pré-calculées
    const E = level.ents;
    this.movers = E.filter((e) => e.mover);
    this.enemies = E.filter((e) => e.role === 'enemy');
    this.fallers = E.filter((e) => e.role === 'faller');
    this.chaser = E.find((e) => e.role === 'chaser') || null;
    this.ladders = E.filter((e) => e.role === 'ladder');
    this.ladders.forEach((l) => { l.rungs = Array.from(l.el.children); l.lit = -1; });
    this.solids = [];
    this.refreshSolids();

    const sx = 70;
    const sy = this.groundBelow(sx + 17, 120) - 46;
    this.P = {
      x: sx, y: sy, w: 34, h: 46, vx: 0, vy: 0,
      onGround: false, standing: null, coyote: 0, jumpBuf: 0,
      climb: null, inWater: null, inv: 0, dropT: 0, portalCd: 0, inPortal: false,
      lastBottom: sy + 46,
    };
    this.checkpoint = { x: sx, y: sy };
    this.mode = 'play';    // play | dead | win
    this.modeT = 0;
    this.time = 0;
    this.letters = new Set();
    this.cam = { x: 0, y: 0, init: false };
    this.shakeT = 0;
    this.sayCd = 0;
    this.doorSayCd = 0;
    this.chaseT = 0;
    this.timers = [];
  }

  /** Minuteur en temps de jeu (respecte la pause, contrairement à setTimeout). */
  later(sec, fn) { this.timers.push({ t: sec, fn }); }

  /* ---------- utilitaires ---------- */
  refreshSolids() { this.solids = this.L.ents.filter((e) => e.solid); }

  groundBelow(x, minY) {
    let best = this.L.H;
    for (const s of this.solids) {
      if (x >= s.x && x <= s.x + s.w && s.y >= minY && s.y < best) best = s.y;
    }
    return best;
  }

  static overlap(a, b, pad = 0) {
    return a.x + a.w > b.x - pad + 0.01 && a.x < b.x + b.w + pad - 0.01 &&
           a.y + a.h > b.y - pad + 0.01 && a.y < b.y + b.h + pad - 0.01;
  }

  sayOnce(key, html) {
    if (this.g.said[key]) return;
    this.g.said[key] = true;
    this.view.say(html, 2600);
  }

  shake(t = 0.25) { if (this.g.fxOn === false || this.g.shakeOn === false) return; this.shakeT = Math.max(this.shakeT, t); }

  /** Mot de passe du <form> du niveau (data-word), PINGU par défaut. */
  word() {
    const z = this.L.ents.find((e) => e.role === 'zone');
    return (z && z.el.dataset.word) || 'PINGU';
  }

  pulseEl(el, cls, ms = 300) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(el['_t' + cls]);
    el['_t' + cls] = setTimeout(() => el.classList.remove(cls), ms);
  }

  /* ========================================================
     Boucle de simulation (pas fixe : 1/120 s)
     ======================================================== */
  step(dt, input) {
    this.time += this.mode === 'play' ? dt : 0;
    this.sayCd -= dt;
    this.doorSayCd -= dt;
    if (this.timers.length) {
      for (const tm of this.timers) tm.t -= dt;
      const due = this.timers.filter((tm) => tm.t <= 0);
      this.timers = this.timers.filter((tm) => tm.t > 0);
      due.forEach((tm) => tm.fn());
    }
    this.updateMovers(dt);
    this.updateEnemies(dt);
    this.updateCrumbles(dt);
    this.updateGrow(dt);
    this.updateFallers(dt);
    this.updateChaser(dt);

    if (this.mode === 'dead') {
      this.modeT -= dt;
      this.P.vy += PHYS.G * dt * 0.5;
      if (this.modeT <= 0) this.g.afterDeath();
      return;
    }
    if (this.mode === 'win') {             // Pingu retombe et danse
      this.P.vx = 0;
      this.P.vy = Math.min(this.P.vy + PHYS.G * dt, PHYS.MAX_FALL);
      this.moveY(this.P.vy * dt);
      return;
    }
    this.updatePlayer(dt, input);
    this.interact(dt);
  }

  /* ---------- éléments mobiles ---------- */
  updateMovers(dt) {
    for (const e of this.movers) {
      e.t += dt;
      const k = (1 - Math.cos((2 * Math.PI * e.t) / e.period)) / 2;
      const nx = e.baseX + e.mdx * k, ny = e.baseY + e.mdy * k;
      e.dx = nx - e.x; e.dy = ny - e.y;
      e.x = nx; e.y = ny;
    }
  }

  updateEnemies(dt) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.x += e.dir * e.speed * dt;
      if (e.x < e.min) { e.x = e.min; e.dir = 1; e.el.classList.remove('flip'); }
      if (e.x + e.w > e.max) { e.x = e.max - e.w; e.dir = -1; e.el.classList.add('flip'); }
    }
  }

  updateCrumbles(dt) {
    for (const e of this.L.ents) {
      if (e.role !== 'crumble' || e.state === 'idle') continue;
      e.t -= dt;
      if (e.state === 'shaking' && e.t <= 0) {
        e.state = 'broken'; e.t = 3.2; e.solid = null; this.refreshSolids();
        e.el.classList.remove('shaking'); e.el.classList.add('broken');
        PG.Audio.play('crumble');
        this.fx.dust(e.x + e.w / 2, e.y + e.h, 6);
      } else if (e.state === 'broken' && e.t <= 0) {
        e.state = 'idle'; e.solid = 'oneway'; this.refreshSolids();
        e.el.classList.remove('broken');
        this.pulseEl(e.el, 'respawn', 400);
      }
    }
  }

  updateGrow(dt) {
    for (const e of this.L.ents) {
      if (e.role !== 'grow' || !e.grown || e.w >= e.targetW) continue;
      e.w = Math.min(e.targetW, e.w + 900 * dt);
      e.el.style.width = e.w + 'px';
    }
  }

  updateFallers(dt) {
    const P = this.P;
    for (const e of this.fallers) {
      if (e.state === 'wait') {
        if (this.mode === 'play' && P.x + P.w > e.x - 250 && P.x < e.x + e.w + 40) {
          e.state = 'shake'; e.t = 0.35; e.el.classList.add('shaking');
          PG.Audio.play('glitch');
        }
      } else if (e.state === 'shake') {
        e.t -= dt;
        if (e.t <= 0) { e.state = 'fall'; e.el.classList.remove('shaking'); }
      } else if (e.state === 'fall') {
        const prevB = e.y + e.h;
        e.vy = Math.min(e.vy + PHYS.G * dt, 1200);
        e.y += e.vy * dt;
        for (const s of this.solids) {
          if (s === e || s.solid !== 'full') continue;
          if (e.x + e.w > s.x && e.x < s.x + s.w && prevB <= s.y + 1 && e.y + e.h >= s.y) {
            e.y = s.y - e.h; e.state = 'landed'; e.solid = 'full'; this.refreshSolids();
            e.el.classList.add('landed');
            PG.Audio.play('stomp'); this.shake(0.2);
            this.fx.dust(e.x + e.w / 2, e.y + e.h, 8);
            if (PG.Engine.overlap(P, e)) {   // ne jamais enfermer Pingu
              P.x = (P.x + P.w / 2 < e.x + e.w / 2) ? e.x - P.w : e.x + e.w;
            }
            break;
          }
        }
        if (e.state === 'fall') {
          if (this.mode === 'play' && PG.Engine.overlap(P, e)) this.hurt(e.x + e.w / 2);
          if (e.y > this.L.H + 200) { e.state = 'gone'; e.el.style.visibility = 'hidden'; }
        }
      }
    }
  }

  updateChaser(dt) {
    const c = this.chaser;
    if (!c) return;
    if (!c.active) {
      if (this.P.x > 260 && this.mode === 'play') { c.active = true; this.chaseT = 0; c.edge = -60; this.g.toast(PG.t('toast.chaser')); }
      return;
    }
    if (this.mode !== 'play') return;
    this.chaseT += dt;
    const speed = Math.min(140, 95 + this.chaseT * 1.5) * (this.g.chaseMul || 1);   // difficulté
    c.edge += speed * dt;
    if (this.P.x + 6 < c.edge) this.pitDeath(PG.t('toast.deleted'));
  }

  /* ---------- joueur ---------- */
  updatePlayer(dt, input) {
    const P = this.P, I = input.held;
    const dir = (I.right ? 1 : 0) - (I.left ? 1 : 0);
    const upPressed = input.consume('up');
    const downPressed = input.consume('down');
    let jumpPressed = input.consume('jump');

    P.inv = Math.max(0, P.inv - dt);
    P.dropT -= dt;
    P.portalCd -= dt;
    P.lastBottom = P.y + P.h;

    // --- eau (<textarea>)
    const cx = P.x + P.w / 2, cy = P.y + P.h * 0.6;
    let water = null;
    for (const e of this.L.ents) if (e.role === 'water' && cx > e.x && cx < e.x + e.w && cy > e.y && cy < e.y + e.h) { water = e; break; }
    if (water && !P.inWater) {
      PG.Audio.play('splash');
      this.fx.bubbles(cx, water.y + 6, 6);
      this.pulseEl(water.el, 'splash', 300);
      this.sayOnce('water', SAY.water());
      P.vy *= 0.35;
    }
    P.inWater = water;

    // --- échelles (<ul>)
    let lad = null;
    for (const l of this.ladders) {
      if (cx > l.x - 4 && cx < l.x + l.w + 4 && P.y + P.h > l.y - 8 && P.y < l.y + l.h) { lad = l; break; }
    }
    if (!P.climb && lad) {
      if (I.up && P.y + P.h > lad.y + 2) { P.climb = lad; }
      else if ((I.down || downPressed) && P.y + P.h <= lad.y + 8 && P.onGround) { P.climb = lad; P.y += 8; }
      if (P.climb) { P.vx = 0; this.sayOnce('ladder', SAY.ladder()); }
    }
    if (P.climb && !lad) P.climb = null;
    if (!lad && upPressed) jumpPressed = true;          // ↑ = sauter hors échelle

    // --- traverser une plateforme fine
    if (downPressed && !P.climb && P.onGround && P.standing && P.standing.solid === 'oneway' && !(lad && P.y + P.h <= lad.y + 8)) {
      P.dropT = 0.25;
    }

    if (P.climb) {
      const l = P.climb;
      P.vx = dir * 110;
      P.vy = I.up ? -190 : I.down ? 190 : 0;
      if (!dir) P.x += ((l.x + l.w / 2 - P.w / 2) - P.x) * Math.min(1, dt * 12);
      if (jumpPressed) { P.climb = null; P.vy = -PHYS.JUMP * 0.75; PG.Audio.play('jump'); }
      else if (P.y + P.h + P.vy * dt < l.y) {        // sommet : on se pose sur la plateforme
        P.y = l.y - P.h; P.vy = 0; P.climb = null;
      }
      // barreau éclairé
      if (P.climb) {
        const idx = Math.max(0, Math.min(l.rungs.length - 1, Math.floor(((P.y + P.h - l.y) / l.h) * l.rungs.length)));
        if (idx !== l.lit) {
          if (l.rungs[l.lit]) l.rungs[l.lit].classList.remove('rung-on');
          if (l.rungs[idx]) l.rungs[idx].classList.add('rung-on');
          l.lit = idx;
        }
      }
    } else {
      for (const l of this.ladders) if (l.lit >= 0) { l.rungs[l.lit] && l.rungs[l.lit].classList.remove('rung-on'); l.lit = -1; }

      if (P.inWater) {
        const target = dir * PHYS.MOVE * 0.6;
        P.vx += Math.sign(target - P.vx) * Math.min(Math.abs(target - P.vx), 900 * dt);
        P.vy = Math.min(P.vy + 700 * dt, 150);
        if (jumpPressed) {
          const nearSurface = P.y < P.inWater.y + 16;
          P.vy = nearSurface ? -740 : -340;
          PG.Audio.play(nearSurface ? 'jump' : 'swim');
          this.fx.bubbles(P.x + P.w / 2, P.y + P.h / 2, 3);
        }
        if (Math.random() < dt * 3) this.fx.bubbles(P.x + P.w / 2, P.y + 8, 1);
      } else {
        // Paramètres « vitesse du personnage » et « sensibilité » :
        // en l'air, la vitesse ne descend jamais sous la normale pour que
        // la portée des sauts (et donc la jouabilité des niveaux) soit conservée.
        const sm = this.g.speedMul || 1, sens = this.g.sensMul || 1;
        const target = dir * PHYS.MOVE * (P.onGround ? sm : Math.max(1, sm));
        if (dir) {
          const acc = (P.onGround ? PHYS.ACC_GROUND : PHYS.ACC_AIR) * sens;
          P.vx += Math.sign(target - P.vx) * Math.min(Math.abs(target - P.vx), acc * dt);
        } else {
          const fr = (P.onGround ? PHYS.FRICTION : 900) * sens;
          P.vx -= Math.sign(P.vx) * Math.min(Math.abs(P.vx), fr * dt);
        }
        P.coyote = P.onGround ? PHYS.COYOTE : P.coyote - dt;
        P.jumpBuf = jumpPressed ? PHYS.BUFFER : P.jumpBuf - dt;
        if (P.jumpBuf > 0 && P.coyote > 0) {
          P.vy = -PHYS.JUMP; P.coyote = 0; P.jumpBuf = 0; P.onGround = false;
          P.jumping = true;                      // saut « volontaire » : hauteur variable
          // on garde l'élan de la plateforme mobile
          if (P.standing && P.standing.mover) P.boostVx = P.standing.dx / dt;
          PG.Audio.play('jump');
          this.fx.dust(P.x + P.w / 2, P.y + P.h, 4);
        }
        const holding = I.jump || I.up;
        if (P.vy >= 0) P.jumping = false;
        // relâcher le saut le raccourcit (mais pas les propulsions : ressort, stomp…)
        const g = (P.vy < 0 && P.jumping && !holding) ? PHYS.G * 2.3 : PHYS.G;
        P.vy = Math.min(P.vy + g * dt, PHYS.MAX_FALL);
      }
    }

    // --- transport par une plateforme mobile
    let carryX = 0;
    // (y compris l'image du saut : sinon une plateforme qui monte « éjecte » Pingu sur le côté)
    if (P.standing && P.standing.mover && !P.climb) { carryX = P.standing.dx; P.y += P.standing.dy; }

    this.moveX((P.vx + (P.boostVx || 0)) * dt + carryX);
    const wasGround = P.onGround;
    const fallSpeed = P.vy;
    this.moveY(P.vy * dt);

    if (P.onGround || P.climb || P.inWater) P.boostVx = 0;
    if (P.onGround && !wasGround) {
      this.view.pulse('land', 200);
      if (fallSpeed > 500) this.fx.dust(P.x + P.w / 2, P.y + P.h, 5);
    }
    if (P.onGround && P.climb && I.down) P.climb = null;

    if (dir) this.view.setFace(dir);
  }

  moveX(dx) {
    const P = this.P;
    P.x += dx;
    for (const s of this.solids) {
      if (s.solid !== 'full' || !PG.Engine.overlap(P, s)) continue;
      if (dx > 0) P.x = s.x - P.w;
      else if (dx < 0) P.x = s.x + s.w;
      else P.x = (P.x + P.w / 2 < s.x + s.w / 2) ? s.x - P.w : s.x + s.w;
      P.vx = 0; P.boostVx = 0;
      this.touch(s, 'side');
    }
    if (P.x < 0) { P.x = 0; P.vx = 0; }
    if (P.x > this.L.W - P.w) { P.x = this.L.W - P.w; P.vx = 0; }
  }

  moveY(dy) {
    const P = this.P;
    const prevB = P.y + P.h, prevT = P.y;
    P.y += dy;
    let landed = null;
    for (const s of this.solids) {
      if (!(P.x + P.w > s.x + 0.01 && P.x < s.x + s.w - 0.01)) continue;
      if (s.solid === 'full') {
        if (P.y + P.h > s.y + 0.01 && P.y < s.y + s.h - 0.01) {
          if (dy >= 0 && prevB <= s.y + 12) { P.y = s.y - P.h; landed = s; }
          else if (dy < 0 && prevT >= s.y + s.h - 12) { P.y = s.y + s.h; P.vy = 0; this.touch(s, 'head'); }
        }
      } else if (s.solid === 'oneway' && !P.climb && P.dropT <= 0) {
        const tol = 0.5 + Math.max(0, -(s.dy || 0));
        if (dy >= 0 && prevB <= s.y + tol && P.y + P.h >= s.y) { P.y = s.y - P.h; landed = s; }
      }
    }
    const was = P.onGround;
    P.onGround = !!landed;
    const prevStanding = P.standing;
    P.standing = landed;
    if (landed) {
      P.vy = 0;
      if (!P.inWater) P.coyote = PHYS.COYOTE;
      this.stand(landed, !was || prevStanding !== landed);
    }
  }

  /* ---------- réactions des éléments ---------- */
  stand(s, justLanded) {
    const P = this.P;
    if (justLanded && s.role !== 'crumble') this.pulseEl(s.el, 'stepped', 260);
    switch (s.role) {
      case 'solid':
        if (justLanded) this.sayOnce(s.mover ? 'mover' : 'solid', s.mover ? SAY.mover() : SAY.solid(s.tag));
        break;
      case 'platform':
        if (justLanded) this.sayOnce('platform-' + s.tag, SAY.platform(s.tag));
        break;
      case 'crumble':
        if (s.state === 'idle') {
          s.state = 'shaking'; s.t = 0.45; s.el.classList.add('shaking');
          this.sayOnce('crumble', SAY.crumble());
        }
        break;
      case 'bounce':
        P.vy = -PHYS.BOUNCE; P.onGround = false; P.standing = null; P.jumping = false;
        this.pulseEl(s.el, 'boing', 360);
        PG.Audio.play('bounce');
        this.fx.burst('star', P.x + P.w / 2, P.y + P.h, 6, 30, 10);
        this.sayOnce('bounce', SAY.bounce());
        break;
      case 'grow':
        if (!s.grown) {
          s.grown = true; s.el.classList.add('grown'); s.el.dataset.i18n = 'w.grow.done'; s.el.textContent = PG.t('w.grow.done');
          PG.Audio.play('grow');
          this.sayOnce('grow', SAY.grow());
        }
        break;
      default:
        this.touch(s, 'top');
    }
  }

  touch(s, side) {
    switch (s.role) {
      case 'switch':
        if (side !== 'side' && !s.pressed) this.pressSwitch(s);
        break;
      case 'secret':
        if (!s.opened) this.openSecret(s);
        break;
      case 'door':
        if (!s.open && this.doorSayCd <= 0) {
          this.doorSayCd = 2.5;
          if (s.requires) {
            const missing = s.requires.split('').filter((l) => !this.letters.has(l));
            this.view.say(PG.t('say.formRefuses', { missing: missing.join(' ') }), 2400);
            this.pulseEl(s.el, 'denied', 450);
            PG.Audio.play('denied');
          } else {
            this.view.say(SAY.door(), 2200);
          }
        }
        break;
    }
  }

  pressSwitch(s) {
    s.pressed = true;
    s.el.classList.add('pressed');
    s.el.dataset.i18n = 'w.switch.ok'; s.el.textContent = PG.t('w.switch.ok');
    PG.Audio.play('switch');
    const door = this.L.ents.find((e) => e.el.id === s.target);
    if (door) this.later(0.25, () => this.openDoor(door));
    this.sayOnce('switch', SAY.switch());
  }

  openDoor(d) {
    if (d.open) return;
    d.open = true; d.solid = null; this.refreshSolids();
    d.el.classList.add('open');
    PG.Audio.play('door');
    this.shake(0.3);
  }

  openSecret(s) {
    s.opened = true;
    s.el.open = true;               // vrai <details> ouvert
    const added = this.L.scan(s.el);
    PG.Audio.play('secret');
    this.fx.burst('star', s.x + s.w / 2, s.y, 10, 50, 20);
    this.g.secretFound(s.x + s.w / 2, s.y - 20);
    this.sayOnce('secret', SAY.secret());
    if (added.some((e) => e.solid)) this.refreshSolids();
  }

  /* ---------- interactions par chevauchement ---------- */
  interact() {
    const P = this.P;
    const O = PG.Engine.overlap;
    let inPortal = false;

    for (const e of this.L.ents) {
      switch (e.role) {
        case 'coin': case 'gem': case 'life': case 'letter': case 'clock': case 'shield':
          if (!e.taken && O(P, e, 4)) this.collect(e);
          break;
        case 'enemy':
          if (e.alive && O(P, e)) {
            if (P.vy > 0 && P.lastBottom <= e.y + 14) this.stomp(e);
            else this.hurt(e.x + e.w / 2);
          }
          break;
        case 'spikes':
          if (O(P, e)) { this.hurt(P.x + P.w / 2 + (P.vx > 0 ? 1 : -1)); P.vy = -620; P.onGround = false; }
          break;
        case 'portal':
          if (O(P, e)) {
            inPortal = true;
            if (!P.inPortal && P.portalCd <= 0) this.teleport(e);
          }
          break;
        case 'checkpoint':
          if (!e.on && O(P, e)) this.setCheckpoint(e);
          break;
        case 'zone':
          if (O(P, e)) {
            if (!e.inside) {
              e.inside = true; e.el.classList.add('active');
              const missing = this.word().split('').filter((l) => !this.letters.has(l));
              if (missing.length) this.view.say(PG.t('say.zoneMissing', { missing: missing.join(' ') }), 2600);
            }
          } else if (e.inside) { e.inside = false; e.el.classList.remove('active'); }
          break;
        case 'exit':
          if (O(P, e)) this.reachExit(e);
          break;
      }
      if (this.mode !== 'play') return;
    }
    P.inPortal = inPortal;

    if (P.y > this.L.H + 60) this.pitDeath(PG.t('toast.fell'));
  }

  collect(e) {
    e.taken = true;
    e.el.classList.add('collected');
    setTimeout(() => { e.el.style.visibility = 'hidden'; }, 460);
    const cx = e.x + e.w / 2, cy = e.y;
    this.fx.burst('spark', cx, cy + e.h / 2, 6, 24, 6);
    if (e.role === 'coin') { this.g.addFish(1); this.g.addScore(10, cx, cy); PG.Audio.play('coin'); }
    else if (e.role === 'gem') { this.g.addFish(5); this.g.addScore(250, cx, cy); PG.Audio.play('gem'); }
    else if (e.role === 'life') { this.g.addLife(); PG.Audio.play('life'); this.fx.popup(cx, cy, PG.t('pop.life')); }
    else if (e.role === 'letter') { this.collectLetter(e.letter); this.g.addScore(50, cx, cy); PG.Audio.play('letter'); }
    else if (e.role === 'shield') {
      // <fieldset> = protection : absorbe le prochain coup (bug, stalactite, lettre qui tombe)
      this.P.shield = true; this.view.flag('shielded', true);
      this.fx.popup(cx, cy, PG.t('pop.shield')); PG.Audio.play('check');
      this.view.say(PG.t('say.shield'), 1800);
    }
    else if (e.role === 'clock') { const s = e.bonus || 5; this.g.addTime && this.g.addTime(s); this.fx.popup(cx, cy, '+' + s + 's'); PG.Audio.play('check'); }
  }

  collectLetter(letter) {
    this.letters.add(letter);
    const field = this.L.root.querySelector('[data-role="passfield"]');
    const word = this.word();
    if (field) {
      field.value = word.split('').map((l) => (this.letters.has(l) ? l : '_')).join(' ');
      this.pulseEl(field, 'typed', 300);
    }
    const missing = word.split('').filter((l) => !this.letters.has(l));
    if (!missing.length) {
      if (field) field.classList.add('filled');
      const zone = this.L.ents.find((e) => e.role === 'zone');
      if (zone) zone.el.classList.add('valid');
      this.L.ents.filter((e) => e.role === 'door' && e.requires).forEach((d) => this.later(0.3, () => this.openDoor(d)));
      this.g.toast(PG.t('toast.formOk', { word }));
    } else {
      this.view.say(PG.t('say.letter', { letter, word: field ? field.value : '' }), 1800);
    }
  }

  stomp(e) {
    const P = this.P;
    e.alive = false;
    e.el.classList.add('squashed');
    e.el.textContent = 'fixed';
    setTimeout(() => { e.el.style.visibility = 'hidden'; }, 520);
    P.vy = -PHYS.STOMP; P.onGround = false; P.jumping = false;
    if (this.g.input.held.jump) P.vy = -PHYS.JUMP;
    PG.Audio.play('stomp');
    this.fx.burst('star', e.x + e.w / 2, e.y, 7, 34, 10);
    this.g.addScore(100, e.x + e.w / 2, e.y - 10);
    this.sayOnce('stomp', PG.t('say.stomp'));
  }

  teleport(src) {
    const dst = this.L.ents.find((e) => e.role === 'portal' && e.id === src.to);
    if (!dst) return;
    const P = this.P;
    PG.Audio.play('portal');
    this.fx.burst('spark', P.x + P.w / 2, P.y + P.h / 2, 10, 40, 0);
    P.x = dst.x + dst.w / 2 - P.w / 2;
    P.y = dst.y + dst.h - P.h - 2;
    P.vx = 0; P.vy = 0;
    P.portalCd = 0.5; P.inPortal = true;
    P.climb = null;
    this.pulseEl(src.el, 'warp', 500);
    this.pulseEl(dst.el, 'warp', 500);
    const v = dst.el.value;
    dst.el.value = 'Pingu ✓';
    setTimeout(() => { dst.el.value = v; }, 900);
    this.fx.burst('spark', P.x + P.w / 2, P.y + P.h / 2, 10, 40, 0);
    this.g.flash();
    this.cam.init = false;
    this.sayOnce('portal', SAY.portal());
  }

  setCheckpoint(e) {
    e.on = true;
    const box = e.el.querySelector('input');
    if (box) box.checked = true;
    e.el.classList.add('on');
    this.checkpoint = { x: e.x + 4, y: e.y + e.h - this.P.h };
    PG.Audio.play('check');
    this.fx.popup(e.x + e.w / 2, e.y - 10, PG.t('pop.saved'));
    this.sayOnce('checkpoint', SAY.checkpoint());
  }

  reachExit() {
    this.mode = 'win';
    this.view.setAnim('win');
    PG.Audio.play('win');
    this.fx.burst('star', this.P.x + this.P.w / 2, this.P.y, 12, 60, 30);
    this.g.levelComplete();
  }

  /* ---------- dégâts & mort ---------- */
  hurt(srcX) {
    const P = this.P;
    if (P.inv > 0 || this.mode !== 'play') return;
    if (P.shield) {                       // le bouclier <fieldset> encaisse le coup à la place d'une vie
      P.shield = false; this.view.flag('shielded', false);
      P.inv = 1.2;
      P.vx = (P.x + P.w / 2 < srcX ? -1 : 1) * 260;
      P.vy = -360; P.onGround = false; P.climb = null;
      PG.Audio.play('stomp'); this.shake(0.15);
      this.fx.popup(P.x + P.w / 2, P.y - 6, PG.t('pop.shieldBreak'));
      return;
    }
    const left = this.g.loseLife();
    PG.Audio.play('hurt');
    this.shake(0.3);
    if (left <= 0) { this.kill(); return; }
    P.inv = 1.6;
    P.vx = (P.x + P.w / 2 < srcX ? -1 : 1) * 320;
    P.vy = -420; P.onGround = false; P.climb = null;
    this.view.say(PG.i18n.list('say.hurt')[Math.floor(Math.random() * 3)], 900);
  }

  pitDeath(msg) {
    if (this.mode !== 'play') return;
    const left = this.g.loseLife();
    PG.Audio.play('fall');
    this.shake(0.3);
    this.g.toast(msg);
    if (left <= 0) { this.kill(); return; }
    this.mode = 'dead';
    this.modeT = 0.7;
    this.respawnPending = true;
    this.view.setAnim('dead');
  }

  kill() {
    this.mode = 'dead';
    this.modeT = 1.1;
    this.respawnPending = false;
    this.view.setAnim('dead');
    PG.Audio.play('die');
  }

  respawn() {
    const P = this.P;
    Object.assign(P, { x: this.checkpoint.x, y: this.checkpoint.y, vx: 0, vy: 0, inv: 1.6, climb: null, inWater: null, onGround: false, standing: null });
    this.mode = 'play';
    this.cam.init = false;
    if (this.chaser) { this.chaser.edge = Math.max(-60, this.checkpoint.x - 420); this.chaseT = 0; }
    this.fx.burst('puff', P.x + P.w / 2, P.y + P.h / 2, 8, 30, 0);
  }

  /* ========================================================
     Rendu : on ne touche qu'à des transform / width.
     ======================================================== */
  render(dt, vw, vh, scale) {
    const P = this.P, L = this.L;
    const viewW = vw / scale, viewH = vh / scale;

    // caméra
    let tx = P.x + P.w / 2 - viewW / 2 + this.view.face * viewW * 0.08;
    let ty = P.y + P.h / 2 - viewH * 0.55;
    const pad = (this.g.camPad || 0) / scale;
    tx = L.W <= viewW ? (L.W - viewW) / 2 : Math.max(0, Math.min(L.W - viewW, tx));
    ty = L.H + pad <= viewH ? L.H + pad - viewH : Math.max(0, Math.min(L.H + pad - viewH, ty));
    if (!this.cam.init) { this.cam.x = tx; this.cam.y = ty; this.cam.init = true; }
    const k = Math.min(1, dt * 7);
    this.cam.x += (tx - this.cam.x) * k;
    this.cam.y += (ty - this.cam.y) * k;
    let sx = 0, sy = 0;
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      sx = (Math.random() - 0.5) * 10; sy = (Math.random() - 0.5) * 10;
    }
    const wx = Math.round((-this.cam.x + sx) * scale), wy = Math.round((-this.cam.y + sy) * scale);
    this.g.worldEl.style.transform = `translate3d(${wx}px, ${wy}px, 0) scale(${scale})`;
    this.g.parallax(this.cam.x, this.cam.y);

    // joueur
    this.el.style.transform = `translate3d(${P.x.toFixed(2)}px, ${P.y.toFixed(2)}px, 0)`;
    let anim;
    if (this.mode === 'dead') anim = 'dead';
    else if (this.mode === 'win') anim = 'win';
    else if (P.climb) anim = 'climb';
    else if (P.inWater) anim = 'swim';
    else if (!P.onGround) anim = P.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(P.vx) > 20) anim = 'walk';
    else anim = 'idle';
    this.view.setAnim(anim);
    this.view.flag('still', !!P.climb && P.vy === 0);
    this.view.flag('hurt', P.inv > 0 && this.mode === 'play');

    // entités mobiles
    for (const e of this.enemies) if (e.alive) e.el.style.transform = `translate3d(${(e.x - e.baseX).toFixed(1)}px,0,0)`;
    for (const e of this.movers) {
      e.el.style.transform = `translate3d(${(e.x - e.baseX).toFixed(1)}px, ${(e.y - e.baseY).toFixed(1)}px, 0)`;
      if (this.g.inspect) { e.label.style.left = e.x + 'px'; e.label.style.top = e.y + 'px'; }
    }
    for (const e of this.fallers) if (e.state === 'fall' || e.state === 'landed') e.el.style.transform = `translate3d(0, ${(e.y - e.baseY).toFixed(1)}px, 0)`;
    if (this.chaser && this.chaser.active) this.chaser.el.style.width = Math.max(0, this.chaser.edge) + 'px';
    if (this.g.inspect) for (const e of this.enemies) { e.label.style.left = e.x + 'px'; }
  }
};
