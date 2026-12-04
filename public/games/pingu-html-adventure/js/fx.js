/* ==========================================================
   Effets visuels : particules DOM, popups de score, tremblement.
   ========================================================== */
window.PG = window.PG || {};

PG.FX = class {
  constructor(layer) {
    this.layer = layer;
    this.count = 0;
  }
  spawn(cls, x, y, dx = 0, dy = 0, text = '') {
    if (this.count > 90) return; // garde-fou performance
    // « Effets visuels » désactivés : on ne garde que les popups de score (information utile)
    if (cls !== 'popup' && PG.Settings && !PG.Settings.get('fx')) return;
    const el = document.createElement('div');
    el.className = 'fx ' + cls;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.setProperty('--dx', dx + 'px');
    el.style.setProperty('--dy', dy + 'px');
    if (text) el.textContent = text;
    this.count++;
    el.addEventListener('animationend', () => { el.remove(); this.count--; }, { once: true });
    this.layer.appendChild(el);
  }
  burst(cls, x, y, n = 6, spread = 30, up = 20) {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
      this.spawn(cls, x, y, Math.cos(a) * spread * (0.6 + Math.random() * 0.6), Math.sin(a) * spread * 0.7 - up);
    }
  }
  popup(x, y, text) { this.spawn('popup', x, y, 0, 0, text); }
  dust(x, y, n = 5) {
    for (let i = 0; i < n; i++) this.spawn('puff', x - 6, y - 6, (Math.random() - 0.5) * 50, -Math.random() * 18);
  }
  bubbles(x, y, n = 3) {
    for (let i = 0; i < n; i++) this.spawn('bubble', x + (Math.random() - 0.5) * 20, y, (Math.random() - 0.5) * 20, 0);
  }
};
