/* ==========================================================
   Chargement d'un niveau : on clone un <template> HTML, le navigateur
   fait la mise en page, puis on LIT la géométrie réelle des éléments
   (offsetLeft/Top/Width/Height) pour construire les collisions.
   ========================================================== */
window.PG = window.PG || {};

PG.LEVEL_COUNT = 10;

PG.Level = class {
  constructor(n, worldEl) {
    const tpl = PG.host.root.getElementById('level-' + n);
    if (!tpl) throw new Error('Niveau introuvable : ' + n);
    const d = tpl.dataset;
    this.n = n;
    this.W = +d.w;
    this.H = +d.h;
    this.theme = d.theme;
    this.url = d.url;
    this.title = d.title;
    this.sub = d.sub;
    this.par = +d.par || 90;
    this.limit = +d.limit || 0;      // défi chronométré (secondes), 0 = aucun

    this.root = document.createElement('div');
    this.root.className = 'level';
    this.root.style.width = this.W + 'px';
    this.root.style.height = this.H + 'px';
    this.root.appendChild(tpl.content.cloneNode(true));
    // Textes du niveau dans la langue courante AVANT la lecture de la géométrie
    if (PG.i18n) PG.i18n.apply(this.root);
    worldEl.replaceChildren(this.root);

    this.fxLayer = document.createElement('div');
    this.fxLayer.className = 'fx-layer';
    this.root.appendChild(this.fxLayer);

    this.ents = [];
    this.scan(this.root);

    this.totalSecrets = this.ents.filter((e) => e.role === 'secret').length;
    this.letters = this.ents.filter((e) => e.role === 'letter').map((e) => e.letter);
  }

  /** Position d'un élément en coordonnées « monde » (hors transform CSS). */
  worldRect(el) {
    let x = 0, y = 0, n = el;
    while (n && n !== this.root) {
      x += n.offsetLeft;
      y += n.offsetTop;
      const p = n.offsetParent;
      if (p && p !== this.root) { x += p.clientLeft; y += p.clientTop; }
      n = p;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  /** Transforme chaque élément [data-role] (visible) en entité du jeu. */
  scan(container) {
    const list = container.querySelectorAll('[data-role]');
    const added = [];
    list.forEach((el) => {
      if (el._ent) return;
      const det = el.parentElement && el.parentElement.closest('details');
      if (det && !det.open) return;                 // contenu caché : pas encore dans le monde
      if (el.dataset.role === 'passfield') return;  // géré par la zone <form>
      const e = this.make(el);
      if (e) { el._ent = e; this.ents.push(e); added.push(e); }
    });
    return added;
  }

  make(el) {
    const role = el.dataset.role;
    const tag = el.tagName.toLowerCase();
    let r = this.worldRect(el);
    const e = { el, role, tag, x: r.x, y: r.y, w: r.w, h: r.h, solid: null, dx: 0, dy: 0 };

    switch (role) {
      case 'solid':     e.solid = 'full'; break;
      case 'platform':  e.solid = 'oneway'; break;
      case 'crumble':   e.solid = 'oneway'; e.state = 'idle'; e.t = 0; break;
      case 'switch':    e.solid = 'full'; e.target = el.dataset.target; e.pressed = false; break;
      case 'door':      e.solid = 'full'; e.requires = el.dataset.requires || ''; e.open = false; break;
      case 'grow':      e.solid = 'full'; e.targetW = +el.dataset.grow || e.w * 3; e.grown = false; break;
      case 'bounce':    e.solid = 'full'; break;
      case 'coin': case 'gem': case 'life': case 'shield':
        e.pickup = true; break;
      case 'letter':    e.pickup = true; e.letter = el.dataset.letter; break;
      case 'clock':     e.pickup = true; e.bonus = +el.dataset.bonus || 5; break;
      case 'enemy':
        e.alive = true;
        e.baseX = e.x;
        e.min = +el.dataset.min; e.max = +el.dataset.max;
        e.speed = +el.dataset.speed || 60;
        e.dir = -1;
        el.insertAdjacentHTML('afterbegin', '<i class="eyes"></i>');
        el.classList.add('flip');
        break;
      case 'spikes':    e.hazard = true; e.y += 6; e.h -= 6; e.x += 4; e.w -= 8; break;
      case 'portal':    e.id = el.dataset.portal; e.to = el.dataset.to; break;
      case 'ladder': case 'water': case 'checkpoint': case 'exit': case 'zone':
        break;
      case 'secret': {
        const s = el.querySelector('summary');
        r = this.worldRect(s);
        Object.assign(e, { x: r.x, y: r.y, w: r.w, h: r.h });
        e.solid = 'full'; e.opened = false;
        break;
      }
      case 'faller':    e.state = 'wait'; e.baseY = e.y; e.vy = 0; break;
      case 'chaser':    e.edge = -400; e.active = false; break;
      default: return null;
    }

    // Éléments mobiles : data-move="dx,dy,période"
    if (el.dataset.move) {
      const [mx, my, per] = el.dataset.move.split(',').map(Number);
      Object.assign(e, { mover: true, baseX: e.x, baseY: e.y, mdx: mx, mdy: my, period: per, t: 0 });
    }

    // Étiquette du mode inspecteur (comme dans les DevTools)
    const lab = document.createElement('div');
    lab.className = 'inspect-label';
    lab.textContent = e.pickup ? `<${tag}>` : `<${tag}> ${role}`;
    lab.style.left = e.x + 'px';
    lab.style.top = e.y + 'px';
    this.root.appendChild(lab);
    e.label = lab;
    return e;
  }

  byRole(role) { return this.ents.filter((e) => e.role === role); }
};
