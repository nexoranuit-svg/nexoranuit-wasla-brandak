/* ==========================================================
   Pingu — personnage dessiné en SVG inline (pas d'image externe)
   et animé avec des classes CSS.
   ========================================================== */
window.PG = window.PG || {};

PG.pinguSVG = function () {
  return `
<svg class="pingu-svg" viewBox="0 0 64 76" aria-hidden="true" overflow="visible">
  <defs>
    <radialGradient id="pgBody" cx="40%" cy="30%" r="75%">
      <stop offset="0" stop-color="#34507f"/>
      <stop offset="1" stop-color="#14203a"/>
    </radialGradient>
    <radialGradient id="pgBelly" cx="45%" cy="35%" r="70%">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#d8ecfa"/>
    </radialGradient>
  </defs>
  <g class="pg-shadow"><ellipse cx="32" cy="74" rx="18" ry="2.6" fill="rgba(0,0,0,.22)"/></g>
  <g class="pg-all">
    <g class="pg-foot pg-foot-b"><ellipse cx="24" cy="70" rx="8" ry="3.6" fill="#ff8a1f"/></g>
    <g class="pg-flip pg-flip-b"><path d="M14 38 C4 44 3 54 7 60 C12 56 15 50 17 44 Z" fill="#14203a"/></g>
    <g class="pg-body">
      <ellipse cx="32" cy="46" rx="21" ry="24" fill="url(#pgBody)"/>
      <circle cx="33" cy="24" r="17" fill="url(#pgBody)"/>
      <ellipse cx="35" cy="50" rx="14" ry="18" fill="url(#pgBelly)"/>
      <path d="M22 26 C22 16 30 13 36 15 C44 13 49 20 47 28 C45 35 38 36 35 34 C31 37 23 34 22 26 Z" fill="url(#pgBelly)"/>
      <g class="pg-eyes">
        <g class="pg-eye"><ellipse cx="31" cy="23" rx="4" ry="4.8" fill="#fff"/><circle class="pg-pupil" cx="32.6" cy="23.6" r="2.4" fill="#0b1530"/><circle cx="33.4" cy="22.4" r=".9" fill="#fff"/></g>
        <g class="pg-eye"><ellipse cx="41" cy="23" rx="3.6" ry="4.4" fill="#fff"/><circle class="pg-pupil" cx="42.4" cy="23.6" r="2.2" fill="#0b1530"/><circle cx="43.1" cy="22.5" r=".8" fill="#fff"/></g>
        <g class="pg-lids"><rect x="26" y="17" width="20" height="0" fill="#24375c"/></g>
      </g>
      <ellipse cx="27" cy="30" rx="3" ry="1.7" fill="#ff9fb2" opacity=".7"/>
      <ellipse cx="45" cy="30" rx="2.4" ry="1.5" fill="#ff9fb2" opacity=".7"/>
      <path class="pg-beak" d="M35 27 L49 29.5 L35 33 Z" fill="#ff8a1f"/>
      <path d="M35 30 L46 30.2" stroke="#d96a0a" stroke-width=".8"/>
      <g class="pg-scarf">
        <path d="M17 38 C26 43 40 43 48 37 L49 42 C40 48 25 48 16 43 Z" fill="#e63946"/>
        <path class="pg-scarf-tail" d="M20 42 L13 55 L19 56 L24 44 Z" fill="#c92a37"/>
        <text x="27" y="44.6" font-size="4.6" font-weight="900" fill="#fff" font-family="Arial, sans-serif">KPS</text>
      </g>
      <!-- tenues secrètes (affichées selon la classe skin-* du parent) -->
      <g class="pg-shades"><path d="M25 19 H48 L47 26 C45 28 41 28 39.5 25.5 L37 22 L35 25.5 C33.5 28 28 28 26.5 26 Z" fill="#0b1530"/><path d="M28 21 L32 21" stroke="#5fa8ff" stroke-width="1.2"/></g>
      <g class="pg-hood"><path d="M14 28 C12 8 30 2 40 6 C50 9 54 18 52 30 C50 22 46 15 38 14 C28 13 20 18 18 34 Z" fill="#1f8f4e"/><text x="29" y="12" font-size="4" font-weight="900" fill="#b8ffcf" font-family="monospace">&lt;/&gt;</text></g>
      <g class="pg-crown"><path d="M22 9 L25 -1 L30 6 L34 -3 L38 6 L43 -1 L45 9 Z" fill="#ffd166" stroke="#e0a100" stroke-width="1"/><circle cx="34" cy="4" r="1.6" fill="#e63946"/></g>
    </g>
    <g class="pg-flip pg-flip-f"><path d="M50 38 C60 44 61 54 57 60 C52 56 49 50 47 44 Z" fill="#14203a"/></g>
    <g class="pg-foot pg-foot-f"><ellipse cx="40" cy="70" rx="8" ry="3.6" fill="#ffa040"/></g>
  </g>
</svg>`;
};

/** Crée l'élément DOM du joueur. */
PG.createPinguElement = function () {
  const el = document.createElement('div');
  el.className = 'pingu idle';
  el.id = 'pingu';
  el.innerHTML = `
    <div class="pingu-flip"><div class="pingu-sprite">${PG.pinguSVG()}</div></div>
    <div class="pingu-hat" aria-hidden="true"></div>
    <div class="pingu-bubble" aria-hidden="true"></div>`;
  return el;
};

/** Petit contrôleur d'apparence : n'écrit dans le DOM que si l'état change. */
PG.PinguView = class {
  constructor(el) {
    this.el = el;
    this.anim = 'idle';
    this.face = 1;
    this.flipEl = el.querySelector('.pingu-flip');
    this.bubbleEl = el.querySelector('.pingu-bubble');
    this.bubbleTimer = 0;
    this.flags = {};
  }
  setAnim(name) {
    if (name === this.anim) return;
    this.el.classList.remove(this.anim);
    this.el.classList.add(name);
    this.anim = name;
  }
  setFace(dir) {
    if (!dir || dir === this.face) return;
    this.face = dir;
    this.el.classList.toggle('left', dir < 0);
  }
  flag(name, on) {
    if (!!this.flags[name] === !!on) return;
    this.flags[name] = !!on;
    this.el.classList.toggle(name, !!on);
  }
  pulse(name, ms = 200) {
    this.el.classList.remove(name);
    void this.el.offsetWidth; // relance l'animation CSS
    this.el.classList.add(name);
    clearTimeout(this['_t' + name]);
    this['_t' + name] = setTimeout(() => this.el.classList.remove(name), ms);
  }
  say(html, ms = 2200) {
    this.bubbleEl.innerHTML = html;
    this.el.classList.add('talking');
    clearTimeout(this.bubbleTimer);
    this.bubbleTimer = setTimeout(() => this.el.classList.remove('talking'), ms);
  }
};
