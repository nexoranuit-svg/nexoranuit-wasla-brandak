/* ==========================================================
   Écrans de méta-jeu : sélection des niveaux, paramètres,
   succès / récompenses / records. Tout est généré en DOM réel
   (aucun canvas) et retraduit à chaque changement de langue.
   ========================================================== */
window.PG = window.PG || {};

PG.UI = (function () {
  const $ = (id) => PG.host.root.getElementById(id);
  const S = PG.Settings, P = PG.Progress;
  const F = () => PG.flow;
  const t = (k, v) => PG.t(k, v);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const num = (v) => '<bdi dir="ltr">' + v + '</bdi>';
  const fmt = (s) => { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ======================= onglets ======================= */
  function bindTabs(root) {
    const tabs = root.querySelectorAll('[role="tab"]');
    const select = (name) => {
      tabs.forEach((b) => { const on = b.dataset.tab === name; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      root.querySelectorAll('[data-panel]').forEach((p) => { const on = p.dataset.panel === name; p.hidden = !on; p.classList.toggle('active', on); });
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => { PG.Audio.play('click'); select(b.dataset.tab); });
      b.addEventListener('keydown', (e) => {
        const rtl = PG.host.html.dir === 'rtl';
        let d = 0;
        if (e.key === 'ArrowRight') d = rtl ? -1 : 1;
        if (e.key === 'ArrowLeft') d = rtl ? 1 : -1;
        if (!d) return;
        e.preventDefault();
        const nb = tabs[(i + d + tabs.length) % tabs.length];
        select(nb.dataset.tab); nb.focus({ preventScroll: true });
      });
    });
    return select;
  }

  /* ======================= sélection des niveaux ======================= */
  const thumbs = {};   // miniatures mises en cache (clones des templates)
  function thumb(n) {
    if (thumbs[n]) { PG.i18n.apply(thumbs[n]); return thumbs[n]; }   // textes du monde dans la langue courante
    const tpl = $('level-' + n);
    const d = tpl.dataset;
    const box = document.createElement('div');
    box.className = 'game lv-game';
    box.dataset.theme = d.theme;
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<div class="sky"><div class="sky-layer aurora"></div><div class="sky-layer mountains far"></div><div class="sky-layer mountains near"></div></div><div class="lv-world"></div>';
    const lvl = document.createElement('div');
    lvl.className = 'level lv-mini';
    lvl.style.width = d.w + 'px';
    lvl.style.height = d.h + 'px';
    lvl.appendChild(tpl.content.cloneNode(true));
    // miniature inerte : pas d'id dupliqué, pas de focus, pas de clic
    lvl.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    lvl.querySelectorAll('a, button, input, summary, textarea, select').forEach((el) => { el.tabIndex = -1; });
    lvl.inert = true;
    PG.i18n.apply(lvl);
    box.querySelector('.lv-world').appendChild(lvl);
    thumbs[n] = box;
    return box;
  }

  function diffDots(k) {
    let h = '';
    for (let i = 1; i <= 5; i++) h += `<i class="${i <= k ? 'on' : ''}"></i>`;
    return h;
  }

  function renderSelect() {
    const grid = $('level-grid');
    grid.replaceChildren();
    const sm = P.summary();
    $('sel-stars').textContent = sm.stars;
    $('sel-stars-max').textContent = PG.LEVEL_COUNT * 3;
    $('sel-diff').textContent = t('diff.' + S.get('difficulty'));
    $('sel-diff').dataset.diff = S.get('difficulty');
    let current = 0;
    for (let n = 1; n <= PG.LEVEL_COUNT; n++) {
      const tpl = $('level-' + n), d = tpl.dataset;
      const lv = P.level(n);
      const locked = !P.isUnlocked(n);
      if (!locked && !lv.done && !current) current = n;
      const diff = +d.diff || 1;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'lv-card' + (locked ? ' locked' : '') + (lv.done ? ' done' : '');
      card.setAttribute('role', 'listitem');
      card.style.setProperty('--i', n - 1);
      card.dataset.n = n;
      card.setAttribute('aria-label', `${n}. ${t('lvl' + n + '.title')} — ${locked ? t('sel.locked') : (lv.stars + '/3 ★')}`);
      if (locked) card.setAttribute('aria-disabled', 'true');
      const stars = [0, 1, 2].map((i) => `<span class="${i < lv.stars ? 'on' : ''}">★</span>`).join('');
      card.innerHTML = `
        <div class="lv-thumb">
          <span class="lv-num">${n}</span>
          ${d.limit ? `<span class="lv-tag timed">⏱ ${esc(t('sel.timed'))}</span>` : ''}
          ${lv.secret ? `<span class="lv-tag secret" title="${esc(t('sel.secret'))}">🔍</span>` : ''}
          ${locked ? `<span class="lv-lock"><span class="lock-ico" aria-hidden="true">🔒</span><small>${esc(t('sel.lockedHint', { n: n - 1 }))}</small></span>` : ''}
        </div>
        <div class="lv-info">
          <h3>${esc(t('lvl' + n + '.title'))}</h3>
          <p class="lv-file" dir="ltr">${esc(d.url.replace('pingu://', ''))}</p>
          <div class="lv-meta">
            <span class="lv-diff" title="${esc(t('sel.level', { d: diff }))}"><span class="dots">${diffDots(diff)}</span><small>${esc(PG.i18n.list('lvl.diff')[diff - 1])}</small></span>
            <span class="lv-stars" aria-hidden="true">${stars}</span>
          </div>
          <p class="lv-best">${lv.done ? `${esc(t('sel.best'))}${t('sep.colon')}${num(lv.best)} · ${num(fmt(lv.bestTime))}` : (locked ? '&nbsp;' : `<span class="new">${esc(t('sel.new'))}</span>`)}</p>
        </div>`;
      card.querySelector('.lv-thumb').prepend(thumb(n));
      card.addEventListener('click', () => {
        if (locked) {
          PG.Audio.play('denied');
          card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
          return;
        }
        PG.Audio.play('click');
        F().startGame(n);
      });
      grid.appendChild(card);
    }
    if (current) grid.querySelector(`[data-n="${current}"]`).classList.add('current');
  }

  /* ======================= paramètres ======================= */
  let settingsFrom = null;
  function keyName(code) {
    if (!code) return '—';
    const k = 'keyname.' + code;
    const v = PG.t(k);
    if (v !== k) return v;
    const arrows = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
    if (arrows[code]) return arrows[code];
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit\d$/.test(code)) return code.slice(5);
    if (/^Numpad/.test(code)) return 'Num ' + code.slice(6);
    return code.replace(/(Left|Right)$/, '');
  }

  function renderKeybinds() {
    const box = $('keybinds');
    box.replaceChildren();
    const keys = S.get('keys');
    ['left', 'right', 'up', 'down', 'jump', 'pause'].forEach((a) => {
      const row = document.createElement('div');
      row.className = 'keybind';
      row.innerHTML = `<span class="kb-action">${esc(t('key.' + a))}</span><button type="button" class="keycap" data-action="${a}" aria-label="${esc(t('key.' + a))} : ${esc(keyName(keys[a]))}"><kbd>${esc(keyName(keys[a]))}</kbd></button>`;
      const btn = row.querySelector('button');
      btn.addEventListener('click', () => {
        PG.Audio.play('click');
        if (PG.Input.capturing) { PG.Input.cancelCapture(); renderKeybinds(); return; }
        btn.classList.add('listening');
        btn.innerHTML = `<span>${esc(t('set.press'))}</span>`;
        PG.Input.captureNext((code) => {
          if (code !== 'Escape' || a === 'pause') {   // Échap = annuler (sauf pour l'action Pause)
            S.setKey(a, code);
            PG.game.toast(t('toast.keySet', { action: esc(t('key.' + a)), key: esc(keyName(code)) }), 1400);
          }
          renderKeybinds();
          box.querySelector(`[data-action="${a}"]`).focus({ preventScroll: true });
        });
      });
      box.appendChild(row);
    });
  }

  function setRange(id, v, suffix) {
    const el = $(id); el.value = v;
    $(id + '-out').textContent = v + (suffix || ' %');
    paintRange(el);
  }
  /** Remplissage dégradé du curseur (côté logique : suit RTL/LTR). */
  function paintRange(el) {
    const p = ((el.value - el.min) / (el.max - el.min)) * 100;
    el.style.setProperty('--p', p + '%');
  }
  function syncThemeUI() {
    const pref = S.get('theme');
    PG.host.root.querySelectorAll('input[name="uiTheme"]').forEach((r) => { r.checked = r.value === pref; });
    PG.host.root.querySelectorAll('[data-theme-set]').forEach((b) => {
      const on = b.dataset.themeSet === S.theme;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    });
    const h = $('theme-hint');
    if (h) h.textContent = pref === 'auto' ? t('theme.autoHint', { t: t('theme.' + S.theme) }) : t('theme.fixedHint');
  }

  function syncSettings() {
    const snd = PG.Audio.enabled;
    $('set-sound').checked = snd;
    $('set-music').checked = S.get('music');
    setRange('set-master-vol', S.get('masterVol'));
    setRange('set-music-vol', S.get('musicVol'));
    setRange('set-sfx-vol', S.get('sfxVol'));
    setRange('set-speed', S.get('speed'));
    setRange('set-sens', S.get('sensitivity'));
    $('set-music-vol').disabled = !S.get('music') || !snd;
    $('set-music').disabled = !snd;
    $('set-sfx-vol').disabled = !snd;
    $('set-master-vol').disabled = !snd;
    $('set-anim').checked = S.get('anim');
    $('set-fx').checked = S.get('fx');
    $('set-shake').checked = S.get('shake');
    $('set-shake').disabled = !S.get('fx');
    $('set-vibration').checked = S.get('vibration');
    const vh = $('set-vibration').closest('.pg2-row').querySelector('small');
    vh.textContent = t(S.canVibrate ? 'set.vibrationHint' : 'set.vibrationNo');
    $('set-lefty').checked = S.get('leftHanded');
    PG.host.root.querySelectorAll('input[name="difficulty"]').forEach((r) => { r.checked = r.value === S.get('difficulty'); });
    $('diff-hint').textContent = t('diff.' + S.get('difficulty') + 'D') + ' · ' + t('set.diffHint');
    PG.host.root.querySelectorAll('input[name="touchSize"]').forEach((r) => { r.checked = r.value === S.get('touchSize'); });
    syncThemeUI();
    renderKeybinds();
  }

  let savedTimer = 0;
  function saved() {
    const el = $('set-saved');
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => el.classList.remove('flash'), 1400);
  }

  function openSettings(tab) {
    settingsFrom = PG.host.root.activeElement;
    syncSettings();
    const scr = $('screen-settings');
    F().overlay('screen-settings', true);
    const card = tab && scr.querySelector(`[data-card="${tab}"]`);
    scr.scrollTop = 0;
    // défile l'écran Paramètres lui-même (jamais la page du site qui contient le jeu)
    if (card && tab !== 'general') scr.scrollTop = card.getBoundingClientRect().top - scr.getBoundingClientRect().top - 96;
    if (card) { card.classList.remove('pulse'); void card.offsetWidth; card.classList.add('pulse'); }
    $('btn-settings-x').focus({ preventScroll: true });
  }
  function closeSettings() {
    PG.Input.cancelCapture();
    F().overlay('screen-settings', false);
    if ($('screen-select').classList.contains('active')) renderSelect();
    F().refreshMenu();
    if (settingsFrom && PG.host.root.contains(settingsFrom)) settingsFrom.focus({ preventScroll: true });
  }

  const ICONS = {
    warn: '<svg viewBox="0 0 24 24"><path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2h.01"/></svg>',
    quit: '<svg viewBox="0 0 24 24"><path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14"/><path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/></svg>',
    restart: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4.2h4.2"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/></svg>',
    restore: '<svg viewBox="0 0 24 24"><path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/></svg>',
  };
  /**
   * Fenêtre de confirmation (deux boutons : Annuler / Confirmer).
   * opts.ok = clé i18n du bouton de confirmation, opts.tone = 'danger' | 'primary', opts.icon.
   */
  function confirmDialog(titleKey, textKey, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const dlg = $('confirm');
      $('confirm-title').textContent = t(titleKey);
      $('confirm-text').textContent = t(textKey);
      const ok = $('confirm-ok');
      ok.textContent = t(opts.ok || 'dlg.ok');
      ok.className = 'pg2-btn ' + (opts.tone === 'primary' ? 'pg2-primary' : 'pg2-danger');
      dlg.dataset.tone = opts.tone || 'danger';
      $('confirm-icon').innerHTML = ICONS[opts.icon] || ICONS.warn;
      dlg.dataset.icon = opts.icon || 'warn';
      PG.Audio.duck && PG.Audio.duck(true);
      dlg.addEventListener('close', () => { PG.Audio.duck && PG.Audio.duck(false); }, { once: true });
      if (typeof dlg.showModal !== 'function') { resolve(window.confirm(t(titleKey) + '\n\n' + t(textKey))); return; }
      dlg.returnValue = '';
      dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
      if (PG.host.embedded) openInStage(dlg); else dlg.showModal();
      dlg.querySelector('button[value="cancel"]').focus({ preventScroll: true });
    });
  }

  /* Intégré dans un site (shadow DOM) : showModal() placerait la fenêtre dans la « top layer »
     du document, par-dessus tout le site. On l'ouvre donc en non-modal, dans la scène du jeu,
     et on reproduit ce que fait le mode modal : reste du jeu inerte, Échap = annuler. */
  function openInStage(dlg) {
    const others = [...dlg.parentElement.children].filter((e) => e !== dlg && !e.inert);
    others.forEach((e) => { e.inert = true; });
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dlg.close('cancel'); } };
    dlg.addEventListener('keydown', onKey);
    dlg.addEventListener('close', () => { others.forEach((e) => { e.inert = false; }); dlg.removeEventListener('keydown', onKey); }, { once: true });
    dlg.show();
  }

  function bindSettings() {
    $('btn-settings-x').addEventListener('click', () => { PG.Audio.play('click'); closeSettings(); });
    $('btn-settings-done').addEventListener('click', () => { PG.Audio.play('click'); closeSettings(); });

    // thème (paramètres + bouton du menu)
    PG.host.root.querySelectorAll('input[name="uiTheme"]').forEach((r) => r.addEventListener('change', () => {
      S.set('theme', r.value); syncThemeUI(); saved(); PG.Audio.play('click');
    }));
    PG.host.root.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => {
      PG.Audio.play('click');
      S.set('theme', b.dataset.themeSet); syncThemeUI();
      PG.game.toast(t('toast.theme', { t: esc(t('theme.' + b.dataset.themeSet)) }), 1100);
    }));
    S.onChange((k) => { if (k === 'theme') syncThemeUI(); });
    $('btn-use-system').addEventListener('click', () => {
      PG.Audio.play('click');
      S.useSystem();
      const navs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'fr'];
      const lang = navs.map((l) => String(l).toLowerCase().split('-')[0]).find((l) => PG.i18n.langs.includes(l)) || 'fr';
      if (PG.i18n.lang !== lang) PG.i18n.set(lang);
      syncSettings(); saved();
      PG.game.toast(t('toast.system'), 1400);
    });

    $('set-sound').addEventListener('change', (e) => {
      if (e.target.checked !== PG.Audio.enabled) { PG.Audio.toggle(); PG.game.syncSound(); }
      syncSettings(); saved(); PG.Audio.play('click');
    });
    $('set-music').addEventListener('change', (e) => { S.set('music', e.target.checked); syncSettings(); saved(); });
    const vol = (id, key, preview) => {
      $(id).addEventListener('input', (e) => { S.set(key, +e.target.value); $(id + '-out').textContent = e.target.value + ' %'; paintRange(e.target); });
      $(id).addEventListener('change', () => { saved(); if (preview) PG.Audio.play(preview); });
    };
    vol('set-master-vol', 'masterVol', 'coin');
    vol('set-music-vol', 'musicVol');
    vol('set-sfx-vol', 'sfxVol', 'coin');
    vol('set-speed', 'speed');
    vol('set-sens', 'sensitivity');
    $('set-vibration').addEventListener('change', (e) => { S.set('vibration', e.target.checked); saved(); if (e.target.checked) S.haptic('life'); });
    $('set-shake').addEventListener('change', (e) => { S.set('shake', e.target.checked); saved(); });
    $('set-anim').addEventListener('change', (e) => { S.set('anim', e.target.checked); saved(); });
    $('set-fx').addEventListener('change', (e) => { S.set('fx', e.target.checked); syncSettings(); saved(); });
    $('set-lefty').addEventListener('change', (e) => { S.set('leftHanded', e.target.checked); saved(); });
    PG.host.root.querySelectorAll('input[name="difficulty"]').forEach((r) => r.addEventListener('change', () => {
      S.set('difficulty', r.value); saved(); PG.Audio.play('click');
      $('diff-hint').textContent = t('diff.' + r.value + 'D') + ' · ' + t('set.diffHint');
      $('sel-diff').textContent = t('diff.' + r.value);
    }));
    PG.host.root.querySelectorAll('input[name="touchSize"]').forEach((r) => r.addEventListener('change', () => { S.set('touchSize', r.value); saved(); }));
    $('btn-reset-keys').addEventListener('click', () => { PG.Audio.play('click'); S.resetKeys(); renderKeybinds(); saved(); });

    $('btn-reset-progress').addEventListener('click', async () => {
      PG.Audio.play('click');
      if (!(await confirmDialog('dlg.resetTitle', 'dlg.resetText', { ok: 'dlg.reset', icon: 'reset' }))) return;
      P.reset();
      PG.flow.refreshMenu();
      PG.game.toast(t('toast.progressReset'));
      PG.Audio.play('crumble');
      saved();
    });
    $('btn-reset-settings').addEventListener('click', async () => {
      PG.Audio.play('click');
      if (!(await confirmDialog('dlg.defaultsTitle', 'dlg.defaultsText', { ok: 'dlg.restore', tone: 'primary', icon: 'restore' }))) return;
      S.reset();
      if (!PG.Audio.enabled) PG.Audio.toggle();
      PG.game.syncSound && PG.game.syncSound();
      syncSettings();
      PG.game.toast(t('toast.defaults'));
      saved();
    });
  }

  /* ======================= succès & records ======================= */
  let selectAwTab = null;
  function renderAwards() {
    const sm = P.summary();
    // succès
    const ag = $('ach-grid');
    ag.innerHTML = P.ACHIEVEMENTS.map((a) => {
      const got = P.hasAch(a.id);
      const hidden = a.secret && !got;
      return `<div class="ach${got ? ' got' : ''}${hidden ? ' hidden' : ''}" role="listitem">
        <span class="ach-ico" aria-hidden="true">${hidden ? '❔' : a.icon}</span>
        <span class="ach-txt"><b>${esc(hidden ? t('aw.hidden') : t('ach.' + a.id + '.n'))}</b><small>${hidden ? esc(t('aw.hiddenD')) : t('ach.' + a.id + '.d')}</small></span>
        <span class="ach-state" aria-label="${got ? '✓' : esc(t('aw.locked'))}">${got ? '✓' : '🔒'}</span>
      </div>`;
    }).join('');
    ag.setAttribute('role', 'list');

    // tenues
    const avail = P.availableSkins();
    const sg = $('skin-grid');
    sg.replaceChildren();
    P.SKINS.forEach((sk) => {
      const ok = avail.includes(sk.id);
      const on = P.skin === sk.id;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'skin' + (ok ? '' : ' locked') + (on ? ' on' : '');
      card.disabled = !ok;
      const need = sk.need ? P.ACHIEVEMENTS.find((a) => a.id === sk.need) : null;
      const needName = need ? (need.secret && !P.hasAch(need.id) ? t('aw.hidden') : t('ach.' + need.id + '.n')) : '';
      card.innerHTML = `<div class="skin-prev" data-skin="${sk.id}">${PG.pinguSVG()}</div>
        <b>${esc(t('skin.' + sk.id))}</b>
        <small>${ok ? esc(on ? t('aw.equipped') : t('aw.equip')) : '🔒 ' + esc(t('aw.needs', { ach: needName }))}</small>`;
      card.setAttribute('aria-pressed', on);
      card.addEventListener('click', () => {
        P.setSkin(sk.id); PG.Audio.play('check'); PG.flow.applySkin(); renderAwards();
        sg.querySelector('.skin.on') && sg.querySelector('.skin.on').focus({ preventScroll: true });
      });
      sg.appendChild(card);
    });

    // classement
    const dname = (d) => t('diff.' + d);
    $('board-body').innerHTML = P.board.length ? P.board.map((r, i) => `<tr class="${i === 0 ? 'top' : ''}">
        <td>${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td><td>${num(r.score)}</td>
        <td>${num(r.n)} · ${esc(t('lvl' + r.n + '.title'))}</td><td class="stars-cell">${'★'.repeat(r.stars)}<span class="off">${'★'.repeat(3 - r.stars)}</span></td>
        <td>${num(fmt(r.time))}</td><td><span class="diff-tag" data-diff="${r.diff}">${esc(dname(r.diff))}</span></td></tr>`).join('')
      : `<tr><td colspan="6" class="empty">${esc(t('aw.empty'))}</td></tr>`;
    let rows = '';
    for (let n = 1; n <= PG.LEVEL_COUNT; n++) {
      const l = P.level(n);
      rows += `<tr class="${l.done ? '' : 'dim'}"><td>${num(n)} · ${esc(t('lvl' + n + '.title'))}</td><td class="stars-cell">${'★'.repeat(l.stars)}<span class="off">${'★'.repeat(3 - l.stars)}</span></td><td>${l.done ? num(l.best) : '—'}</td><td>${l.done ? num(fmt(l.bestTime)) : '—'}</td></tr>`;
    }
    $('perlevel-body').innerHTML = rows;
    $('aw-totals').innerHTML = t('aw.totals', {
      ach: num(P.achCount()), achMax: num(P.ACHIEVEMENTS.length), stars: num(sm.stars), starsMax: num(PG.LEVEL_COUNT * 3),
      bugs: num(sm.bugs), fish: num(sm.fish), secrets: num(sm.secrets),
    });
  }
  function openAwards() {
    renderAwards();
    F().overlay('screen-awards', true);
    $('screen-awards').querySelector('.tab.active').focus({ preventScroll: true });
  }

  /** Échap : ferme l'écran de méta-jeu ouvert. Renvoie true si quelque chose a été fermé. */
  function escape() {
    if ($('confirm').open) return true;
    if (PG.Input.capturing) return true;
    if ($('screen-settings').classList.contains('active')) { closeSettings(); return true; }
    if ($('screen-awards').classList.contains('active')) { F().overlay('screen-awards', false); return true; }
    if ($('screen-about').classList.contains('active')) { F().overlay('screen-about', false); return true; }
    if ($('screen-howto').classList.contains('active') && !$('screen-pause').classList.contains('active')) { F().overlay('screen-howto', false); return true; }
    return false;
  }

  function onLanguage() {
    if ($('screen-select').classList.contains('active')) renderSelect();
    if ($('screen-settings').classList.contains('active')) syncSettings();
    syncThemeUI();
    if ($('screen-awards').classList.contains('active')) renderAwards();
  }

  // initialisation
  bindSettings();
  selectAwTab = bindTabs($('screen-awards'));
  S.onChange((k) => { if (k === 'keys' && $('screen-settings').classList.contains('active')) renderKeybinds(); });

  syncThemeUI();
  return { renderSelect, openSettings, closeSettings, openAwards, renderAwards, escape, onLanguage, keyName, confirmDialog, syncThemeUI };
})();
