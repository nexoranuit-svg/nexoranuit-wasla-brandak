/* ==========================================================
   Sons synthétisés (Web Audio) : aucun fichier externe.
   ========================================================== */
window.PG = window.PG || {};

PG.Audio = (function () {
  let ctx = null;
  let master = null, sfxGain = null, musicGain = null;
  let enabled = localStorage.getItem('pingu.sound') !== 'off';
  const S = () => PG.Settings;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      sfxGain = ctx.createGain();
      sfxGain.connect(master);
      musicGain = ctx.createGain();
      musicGain.connect(master);
      applyVolumes(true);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /** Bip simple avec glissando de fréquence. */
  function tone(f1, f2, dur, type = 'square', vol = 0.5, delay = 0, out = null, at = 0) {
    const c = ensure();
    if (!c) return;
    const t = (at || c.currentTime) + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out || sfxGain);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, vol = 0.3, freq = 1200) {
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(sfxGain);
    src.start();
  }

  const sfx = {
    jump:   () => tone(320, 640, 0.14, 'square', 0.25),
    coin:   () => { tone(988, null, 0.07, 'square', 0.22); tone(1319, null, 0.16, 'square', 0.22, 0.07); },
    gem:    () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, null, 0.12, 'triangle', 0.35, i * 0.06)),
    letter: () => [523, 659, 784].forEach((f, i) => tone(f, null, 0.12, 'triangle', 0.35, i * 0.07)),
    life:   () => [523, 784, 1047, 1319].forEach((f, i) => tone(f, null, 0.14, 'square', 0.2, i * 0.08)),
    stomp:  () => { tone(200, 60, 0.15, 'square', 0.35); noise(0.08, 0.2, 800); },
    hurt:   () => { tone(400, 90, 0.35, 'sawtooth', 0.3); },
    die:    () => [440, 370, 311, 262].forEach((f, i) => tone(f, f * 0.95, 0.2, 'triangle', 0.35, i * 0.16)),
    bounce: () => tone(180, 900, 0.3, 'sine', 0.45),
    switch: () => { tone(600, null, 0.05, 'square', 0.3); tone(900, null, 0.08, 'square', 0.3, 0.06); },
    door:   () => { noise(0.4, 0.25, 500); tone(110, 220, 0.4, 'triangle', 0.3); },
    grow:   () => tone(200, 800, 0.5, 'triangle', 0.35),
    portal: () => { tone(1200, 200, 0.35, 'sine', 0.4); tone(300, 1500, 0.35, 'sine', 0.2, 0.05); },
    splash: () => noise(0.35, 0.35, 1800),
    swim:   () => tone(500, 300, 0.08, 'sine', 0.15),
    crumble:() => noise(0.25, 0.25, 600),
    check:  () => [659, 880].forEach((f, i) => tone(f, null, 0.12, 'triangle', 0.35, i * 0.08)),
    secret: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, null, 0.1, 'square', 0.18, i * 0.07)),
    denied: () => { tone(160, 120, 0.15, 'square', 0.3); tone(160, 120, 0.15, 'square', 0.3, 0.18); },
    win:    () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, null, 0.16, 'square', 0.22, i * 0.1)),
    fall:   () => { noise(0.3, 0.3, 300); tone(160, 60, 0.3, 'square', 0.25); },
    click:  () => tone(700, null, 0.04, 'square', 0.15),
    glitch: () => { noise(0.1, 0.2, 4000); tone(60, 40, 0.1, 'sawtooth', 0.2); },
    victory:() => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, null, 0.22, 'triangle', 0.35, i * 0.14)),
  };

  /* ---------------- volumes ---------------- */
  let duck = 1;
  function applyVolumes(now) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const mst = (S() ? S().get('masterVol') : 90) / 100;
    master.gain.setTargetAtTime(0.32 * mst, t, now ? 0.001 : 0.05);
    const sv = (S() ? S().get('sfxVol') : 80) / 100;
    const mv = S() && !S().get('music') ? 0 : ((S() ? S().get('musicVol') : 55) / 100) * 0.55 * duck;
    sfxGain.gain.setTargetAtTime(sv, t, now ? 0.001 : 0.05);
    musicGain.gain.setTargetAtTime(mv, t, now ? 0.001 : 0.12);
  }

  /* ---------------- musique (séquenceur Web Audio) ----------------
     Une petite boucle générée : arpège + basse, une tonalité et un
     tempo par environnement. Aucun fichier audio. */
  const MAJ = [0, 4, 7, 12], MIN = [0, 3, 7, 12];
  const TRACKS = {
    menu:     { root: 60, bpm: 96,  wave: 'triangle', prog: [[0, MAJ], [9, MIN], [5, MAJ], [7, MAJ]] },
    dawn:     { root: 62, bpm: 100, wave: 'triangle', prog: [[0, MAJ], [7, MAJ], [9, MIN], [5, MAJ]] },
    sky:      { root: 65, bpm: 108, wave: 'triangle', prog: [[0, MAJ], [5, MAJ], [7, MAJ], [5, MAJ]] },
    code:     { root: 57, bpm: 116, wave: 'square',   prog: [[0, MIN], [8, MAJ], [3, MAJ], [10, MAJ]] },
    day:      { root: 64, bpm: 104, wave: 'triangle', prog: [[0, MAJ], [9, MIN], [4, MIN], [5, MAJ]] },
    night:    { root: 55, bpm: 92,  wave: 'sine',     prog: [[0, MIN], [5, MIN], [8, MAJ], [7, MAJ]] },
    puzzle:   { root: 60, bpm: 98,  wave: 'sine',     prog: [[0, MAJ], [2, MIN], [4, MIN], [5, MAJ]] },
    form:     { root: 63, bpm: 110, wave: 'triangle', prog: [[0, MAJ], [5, MAJ], [9, MIN], [7, MAJ]] },
    sunset:   { root: 58, bpm: 120, wave: 'square',   prog: [[0, MAJ], [10, MAJ], [5, MAJ], [7, MAJ]] },
    terminal: { root: 57, bpm: 138, wave: 'square',   prog: [[0, MIN], [0, MIN], [8, MAJ], [10, MAJ]] },
    glitch:   { root: 56, bpm: 128, wave: 'sawtooth', prog: [[0, MIN], [6, MAJ], [3, MAJ], [5, MIN]] },
  };
  const ARP = [0, 1, 2, 3, 2, 1, 2, 1];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let track = null, trackName = '', step = 0, nextT = 0, timer = 0;

  function schedule() {
    if (!ctx || !track) return;
    const spb = 60 / track.bpm / 2;              // croches
    while (nextT < ctx.currentTime + 0.25) {
      const bar = Math.floor(step / 8) % track.prog.length;
      const [deg, chord] = track.prog[bar];
      const i = step % 8;
      const note = track.root + deg + chord[ARP[i]];
      tone(mtof(note), null, spb * 0.9, track.wave, track.wave === 'square' || track.wave === 'sawtooth' ? 0.12 : 0.22, 0, musicGain, nextT);
      if (i === 0 || i === 4) tone(mtof(track.root + deg - 24), null, spb * 3.6, 'triangle', 0.4, 0, musicGain, nextT);
      if (i === 2 || i === 6) tone(mtof(track.root + deg + chord[2] + 12), null, spb * 0.5, 'sine', 0.06, 0, musicGain, nextT);
      nextT += spb;
      step++;
    }
  }

  function music(name) {
    if (name === trackName && timer) return;
    trackName = name;
    clearInterval(timer); timer = 0;
    track = TRACKS[name] || TRACKS.menu;
    if (!name || !enabled || !ctx || (S() && !S().get('music'))) return;
    step = 0; nextT = ctx.currentTime + 0.08;
    timer = setInterval(schedule, 60);
    schedule();
  }
  function stopMusic() { clearInterval(timer); timer = 0; }

  if (window.PG.Settings) {
    PG.Settings.onChange((k) => {
      if (k === 'sfxVol' || k === 'musicVol' || k === 'music' || k === 'masterVol') applyVolumes();
      if (k === 'music') { const n = trackName; trackName = ''; if (S().get('music')) music(n || 'menu'); else stopMusic(); }
    });
  }

  return {
    music(name) { if (!name) { trackName = ''; stopMusic(); return; } if (!ctx) { trackName = name; return; } music(name); },
    duck(on) { duck = on ? 0.35 : 1; applyVolumes(); },
    get track() { return trackName; },
    get playing() { return !!timer; },
    play(name) { if (S() && S().haptic) S().haptic(name); if (enabled && sfx[name]) { try { sfx[name](); } catch (e) { /* audio indisponible */ } } },
    unlock() {
      const had = !!ctx;
      ensure();
      if (ctx && !had && trackName) { const n = trackName; trackName = ''; music(n); }
    },
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      localStorage.setItem('pingu.sound', enabled ? 'on' : 'off');
      if (enabled) { ensure(); const n = trackName; trackName = ''; music(n || 'menu'); }
      else stopMusic();
      return enabled;
    },
  };
})();
