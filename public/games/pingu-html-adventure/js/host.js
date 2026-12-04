/* ==========================================================
   Hôte du jeu : où vivent ses éléments HTML.
   - Page autonome (index.html)   : le document lui-même.
   - Intégré dans un site          : un shadow root posé sur un élément
     de la page du site (voir pingu-embed.js). Les <div>, <button>, <ul>,
     <form>… du jeu sont alors de vrais nœuds du DOM de la page principale,
     sans iframe, et leurs styles restent isolés de ceux du site.
   Tout le code du jeu passe par PG.host au lieu de `document`.
   ========================================================== */
window.PG = window.PG || {};

PG.host = (function () {
  const cfg = PG.hostConfig;   // fourni par pingu-embed.js avant le chargement des scripts
  if (!cfg) {
    return {
      embedded: false,
      root: document,                    // getElementById / querySelector / activeElement
      html: document.documentElement,    // porte lang, dir, data-ui, classes de réglages
      body: document.body,               // reçoit les éléments flottants (confettis)
      lang: null,                        // langue imposée par l'hôte (sinon détection)
      active: () => true,                // le jeu est-il affiché et doit-il capter le clavier ?
      width: () => innerWidth,
      height: () => innerHeight,
    };
  }
  // marque l'hôte : les fenêtres modales restent alors dans la scène du jeu (voir menus.js)
  if (cfg.html) cfg.html.classList.add('pg-shadow');
  return Object.assign({ embedded: true, lang: null, active: () => true }, cfg);
})();
