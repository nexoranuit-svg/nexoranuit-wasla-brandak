# Pingu: HTML Adventure

> Nuit de l'Info 2026 · Défi **« Le pingouin prend la page ! »** proposé par KPS (Kernel Panic Systems, ESIEA Paris)

Pingu, la mascotte de KPS, envahit un site web de **10 pages**. **Le monde du jeu, ce sont les éléments HTML de la page eux‑mêmes** : le navigateur les met en page, le moteur lit leur géométrie réelle (`offsetLeft/Top/Width/Height`) et en fait des plateformes, des portes, des échelles, de l'eau, des ennemis…

Aucun `<canvas>`, aucune image : Pingu est dessiné en SVG inline et animé en CSS, et les sons sont synthétisés avec Web Audio.

## Lancer le jeu

**Rien à installer.** Il suffit de décompresser le ZIP puis de double‑cliquer sur `index.html`. Le jeu fonctionne directement en `file://` dans Chrome, Edge, Firefox ou Safari récents, et ne fait aucun appel réseau.

Pour le servir sur un réseau local (téléphone, démo), au choix :

```bash
python3 -m http.server 8000
```

```bash
npx serve .
```

Puis ouvrir <http://localhost:8000> (ou l'adresse affichée).

## Langues : العربية / Français / English

Le jeu est **entièrement trilingue** (arabe, français, anglais) : menus, aide, HUD, boutons, textes des niveaux (panneaux, `<h1>`, `<nav>`, boutons du monde, cases à cocher, `<details>`…), bulles de Pingu, notifications, pause, game over et victoire.

- Sélecteur **العربية / Français / English** en bas du menu principal, dans la page Paramètres et dans l'écran de pause : on peut changer de langue en pleine partie.
- Le changement est **instantané, sans rechargement**. Même le niveau en cours est retraduit, en gardant son état (pont déplié, porte ouverte…).
- **Arabe :** l'interface passe en RTL (`<html dir="rtl">`), avec des alignements et une disposition miroir et une police adaptée (Noto Sans Arabic, Segoe UI, Tahoma, Geeza Pro… selon le système). Les scores, temps, balises `<code>` et touches `<kbd>` restent isolés en LTR pour rester lisibles.
- **Français et anglais :** LTR. Les noms de fichiers des pages (`bienvenue.html`, `formulaire.html`…) restent ceux du site dans les trois langues, comme dans la barre d'adresse du jeu.
- Sur les petits téléphones (≤ 420 px), le sélecteur du menu affiche « ع · FR · EN » pour tenir sur une ligne ; les noms complets restent dans les Paramètres et la pause.
- Le **monde du jeu reste en LTR** : la physique, les commandes tactiles et le sens de la course ne changent pas.
- La langue choisie est enregistrée dans `localStorage` (`pingu.lang`). À la première visite, la langue du navigateur est détectée (arabe → العربية, français → Français, anglais → English, autre → Français). Le bouton « Utiliser la langue et le thème de l'appareil » des Paramètres refait cette détection.
- Une seule page HTML : les textes portent `data-i18n="clé"` et les traductions sont centralisées dans `js/i18n.js`, `js/i18n-game.js` (français et arabe) et `js/i18n-en.js` (anglais). Aucun texte d'interface n'est écrit en dur dans le JavaScript. Un test vérifie que les trois dictionnaires ont exactement les mêmes clés (≈ 480), les mêmes variables `{x}`, et qu'aucun mot français ou arabe n'apparaît à l'écran en anglais (menu, paramètres, aide, confirmations, sélection, 10 niveaux, fin de niveau, game over, victoire).

## Contrôles

| Action | Clavier | Mobile |
|---|---|---|
| Se déplacer | `←` `→` (ou `Q`/`A`, `D`) | ◀ ▶ |
| Sauter / nager | `Espace` (ou `↑`, `Z`, `W`) | SAUT |
| Grimper / descendre une `<ul>` | `↑` `↓` | ▲ ▼ |
| Traverser une plateforme fine | `↓` | ▼ |
| Pause | `Échap` / `P` | ❚❚ |
| Son | `M` | ♪ |
| Mode inspecteur (voir les balises) | `I` | `</>` |

Les touches **Gauche, Droite, Haut, Bas, Saut et Pause sont réassignables** dans *Paramètres → Commandes* : on clique sur une touche puis on appuie sur la nouvelle. Si elle était déjà utilisée, les deux actions échangent leurs touches. `Échap` met toujours en pause. Sur mobile, on peut aussi régler la taille des boutons tactiles et passer en mode gaucher.

## Intégrer le jeu dans la page du défi principal

Le défi demande un jeu **jouable directement sur la page du défi principal**. Le jeu est livré avec un script d'intégration, `pingu-embed.js`. Copiez le dossier du jeu à côté de la page principale (par exemple dans `pingu/`), puis choisissez **un** des modes ci-dessous (le jeu n'existe qu'une fois par page).

**Sans iframe.** `pingu-embed.js` ajoute les éléments HTML du jeu (`<div>`, `<p>`, `<ul>`, `<form>`, `<fieldset>`, `<button>`…) au DOM de la page hôte, dans un *shadow root* posé sur un élément de la page. Ce sont donc de vrais éléments de la page principale qui forment le monde du jeu. Le shadow root isole les styles dans les deux sens : le CSS du site ne déforme pas les plateformes (la physique lit leur taille réelle), et le CSS du jeu ne touche pas le site. Les fichiers du jeu sont chargés depuis son dossier, sans copie. Le jeu passe par `PG.host` (`js/host.js`) au lieu de `document` : le même code tourne seul ou intégré.

Fonctionne en http(s) comme en `file://` (page ouverte par un double-clic) : en `file://`, où `fetch()` est interdit, `pingu-embed.js` lit le HTML et le CSS du jeu dans `pingu-files.js`. Après une modification de `index.html` ou de `css/`, relancer `node outils/empaqueter.mjs`.

**Mode 1 — le jeu dans un élément de la page** (une section dédiée) :

```html
<div id="pingu-game" style="height: 80vh"></div>
<script src="pingu/pingu-embed.js" data-inline="#pingu-game" defer></script>
```

**Mode 2 — Pingu se promène en bas de la page** ; un clic ouvre le jeu par‑dessus la page, sans la quitter. La croix, ou le bouton ✕ du menu du jeu, le referme et rend la page telle qu'elle était :

```html
<script src="pingu/pingu-embed.js" defer></script>
```

**Mode 3 — depuis le code du site** (React, Vue, routeur…), avec `data-manual` : le script ne fait qu'exposer l'API, le site décide où et quand le jeu s'affiche.

```html
<script src="pingu/pingu-embed.js" data-manual></script>
```
```js
const game = await PinguEmbed.mount(element, {
  lang: 'fr',                      // 'fr' | 'ar' | 'en'
  onExit: () => router.go('/'),    // affiche un ✕ « revenir au site » dans le menu du jeu
  onLang: (l) => site.setLang(l),  // le joueur a changé de langue dans le jeu
});
game.setLang('en');   // le site change de langue
game.hide();          // le site quitte la page du jeu : pause, musique coupée, clavier rendu au site
game.show(element);   // retour : la partie reprend là où elle en était
```

C'est ce mode qu'utilise le site de l'équipe, Wasla (page `/pingu`).

| Attribut du `<script>` | Effet |
|---|---|
| `data-inline="#id"` | Jeu affiché dans cet élément (au lieu du lanceur flottant) |
| `data-manual` | API seule (`window.PinguEmbed`), rien n'est affiché automatiquement |
| `data-lang="fr"` / `"ar"` / `"en"` | Langue de départ. Par défaut, c'est la langue `lang` de la page hôte |
| `data-theme="auto"` / `"light"` / `"dark"` | Thème de départ |
| `data-position="left"` | Lanceur à gauche (à droite par défaut) |
| `data-label="…"` | Texte de la bulle du lanceur |
| `data-mode="iframe"` | Ancienne intégration dans une `<iframe>` (fonctionne aussi en `file://`) |

Le jeu intégré ne modifie ni `lang`, ni `dir`, ni le `theme-color` de la page hôte ; il ne capte le clavier que quand il est affiché, et jamais dans un champ du site. Ses fenêtres de confirmation s'ouvrent dans la zone de jeu. Les styles ajoutés à la page hôte sont tous préfixés `.pingu-embed-`. Le fichier `exemple-page-principale.html` montre les modes 1 et 2 (`?lanceur`), à servir avec `python3 -m http.server`.

## Conformité au défi

| Exigence du défi | Dans le jeu |
|---|---|
| Jeu fonctionnel, jouable directement sur la page du défi principal | 10 niveaux complets ; `pingu-embed.js` ajoute les éléments du jeu au DOM de la page principale (sans iframe) : dans une section, par‑dessus la page, ou dans une page du site (Wasla, `/pingu`) |
| Éléments HTML comme **plateformes** | `<div>`, `<section>`, `<h1>`, `<p>`, `<li>` de `<nav>` |
| … comme **murs** et **obstacles** | `<main>` et blocs pleins, `<button disabled>` (portes), `<ul class="spikes">`, `<code>bug</code>`, lettres de `<h1>404</h1>` |
| … comme **objets** | `<span>` (poissons, lettres, cœurs), `<time>`, `<details>` |
| … comme **protections** | `<fieldset>` (bouclier), `<label><input type=checkbox>` (points de sauvegarde) |
| Mécaniques avec `<form>`, `<button>`, `<ul>`, `<input>` | Mot de passe P‑I‑N‑G‑U, interrupteurs, ressorts, échelles, téléporteurs |
| Mascotte Pingu de KPS | Personnage principal, présent sur la page principale grâce au lanceur |
| HTML / CSS / JavaScript | Vanilla, sans `<canvas>` ni dépendance |

## Ce que devient chaque élément HTML

| Élément | Rôle dans le jeu |
|---|---|
| `<div>`, `<main>`, `<section>`… | Banquise solide (plateformes, sol) |
| `<div data-move>` | Plateforme mobile (Pingu garde son élan en sautant) |
| `<h1>`, `<li>` d'un `<nav>`, `<p>` | Plateformes fines (on passe dessous, `↓` pour descendre) |
| `<p>` fragile | S'effrite 0,45 s après qu'on s'y pose, puis se reforme |
| `<button>` « Ouvrir » | Interrupteur : ouvre une porte |
| `<button disabled>` | Porte verrouillée |
| `<button>` « Afficher plus » | S'allonge et devient un pont |
| `<button>` « Envoyer » | Ressort (saut de 315 px) |
| `<input>` | Portails de téléportation A ↔ B |
| `<ul>` + `<li>` | Échelles (chaque `<li>` est un barreau qui s'allume) |
| `<ul class="spikes">` | Stalactites (dégâts) |
| `<textarea>` | Eau glacée : Pingu nage |
| `<form>` | Zone spéciale : il faut réunir P‑I‑N‑G‑U dans le champ mot de passe pour ouvrir le `submit` |
| `<span>` | Poissons, lettres, cœurs à collecter |
| `<label><input type=checkbox>` | Point de sauvegarde (la case se coche vraiment) |
| `<details>` / `<summary>` | Secret : toucher le `summary` ouvre vraiment le `<details>` |
| `<fieldset>` | Bouclier (pages 3, 7, 8 et 10) : il « encadre » Pingu d'une bulle et absorbe le prochain coup |
| `<code>bug</code>` | Ennemis (on les « corrige » en sautant dessus) |
| `<h1>404</h1>` (page 10) | Les lettres tombent et deviennent des blocs |
| Sélection « Ctrl+A → Suppr » | Poursuivant de la page 10 |
| `<time datetime="PT5S">` | Horloge de la page 9 : +5 s au compte à rebours |
| `<a href>` | Sortie vers la page suivante |

## Les 10 niveaux

Chaque niveau est une « page » du site, avec son propre décor, sa musique, ses obstacles et son objectif. La difficulté monte progressivement :

| # | Page | Ce qu'on apprend | Difficulté | Temps de référence |
|---|---|---|---|---|
| 1 | **Premiers pas** · `bienvenue.html` | Les contrôles : marcher, sauter par-dessus les `<div>`, toucher la sortie | ●○○○○ | 0:30 |
| 2 | **Le blog dans les nuages** · `blog.html` | Sauts et plateformes : `<p>` fins, `<div>` mobile, descendre avec `↓` | ●○○○○ | 0:40 |
| 3 | **Chasse aux bugs** · `debug.html` | Obstacles et ennemis : écraser les `bug`, éviter les `<ul>` piquants | ●●○○○ | 0:45 |
| 4 | **Les boutons de la page** · `index.html` | Éléments HTML interactifs : interrupteur, bouton-pont, porte | ●●○○○ | 1:10 |
| 5 | **Formulaire d'inscription** · `formulaire.html` | Portails `<input>`, nage dans un `<textarea>`, ressort, mot de passe PINGU | ●●●○○ | 1:50 |
| 6 | **L'énigme du mot de passe** · `enigme.html` | Casse-tête : 4 énigmes cachent les lettres H‑T‑M‑L qui ouvrent la porte | ●●●○○ | 1:10 |
| 7 | **La grande liste** · `liste.html` | Mécanismes combinés : échelles `<ul>`, `<p>` qui s'effritent, stalactites, bugs | ●●●●○ | 2:00 |
| 8 | **Parcours expert** · `expert.css` | Parcours avancé : plateformes fragiles, `<div>` mobiles et ressorts à enchaîner | ●●●●○ | 0:55 |
| 9 | **Contre la montre** · `chrono.html` | Défi chronométré : 40 s de compte à rebours, chaque `<time>` donne +5 s | ●●●●○ | 0:25 |
| 10 | **Erreur 404 : la page se casse !** · `404.html` | Défi final : le « 404 » tombe et la sélection « Ctrl+A → Suppr » poursuit Pingu | ●●●●● | 1:20 |

Avant chaque niveau, l'écran de transition rappelle **l'objectif** de la page.

### Sélection des niveaux

Le bouton **Jouer** ouvre la grille des 10 pages. Chaque carte affiche :

- le numéro et le nom de la page ;
- un aperçu miniature (une vraie copie réduite du niveau) ;
- la difficulté, les étoiles obtenues et le record (score et temps).

Une page n'est **débloquée qu'après avoir terminé la précédente**. Les pages verrouillées affichent un cadenas et la page à finir.

## Règles du jeu

- **But :** amener Pingu jusqu'au lien de sortie de chaque page. La dernière sortie, `sudo restore page`, restaure le site et termine la campagne.
- **Vies :** elles dépendent de la difficulté (voir plus bas).
  - Pingu perd une vie s'il touche un `bug` de côté, une stalactite ou une lettre qui tombe, s'il tombe hors de la page, s'il se fait rattraper par la sélection, ou si le chrono de la page 9 arrive à zéro.
  - Après une chute, il réapparaît au dernier point de sauvegarde coché.
  - Après un coup, il est invulnérable pendant 1,6 s (il clignote).
- **Game over :** à 0 vie. On peut réessayer la page, recommencer depuis la page 1 ou revenir à la sélection.

### Difficulté

À choisir dans les paramètres ou directement depuis la sélection des niveaux :

| | Facile | Normal | Difficile |
|---|---|---|---|
| Vies au départ | 5 | 3 | 2 |
| Vitesse des `bug` | ×0,75 | ×1 | ×1,3 |
| Vitesse de la sélection (page 10) | ×0,85 | ×1 | ×1,08 |
| Chrono de la page 9 | ×1,4 | ×1 | ×0,85 |
| Multiplicateur de score | ×0,75 | ×1 | ×1,5 |

### Étoiles

Chaque page rapporte de 1 à 3 étoiles, soit 30 au total :

- ★ page terminée ;
- ★ au moins 70 % des poissons ramassés ;
- ★ temps inférieur ou égal au temps de référence.

### Points

| Action | Points |
|---|---|
| Poisson `<span>` | +10 |
| Lettre du mot de passe | +50 |
| `bug` écrasé (en lui sautant dessus) | +100 |
| Gros poisson doré / secret `<details>` | +250 |
| Cœur quand on a déjà le maximum de vies | +500 |
| Fin de page : bonus de temps | 10 pts par seconde gagnée sur le temps de référence (page 9 : 20 pts par seconde restante) |
| Fin de page : vies restantes | +100 par vie |
| Fin de page : aucune vie perdue | +300 |

Le total de la page est ensuite multiplié selon la difficulté.

### Fin de niveau

L'écran de fin de niveau affiche :

- les félicitations et les étoiles, qui s'allument une à une, avec les trois critères cochés ;
- le score (avec le détail des points), le temps, les vies restantes et les poissons ;
- les badges : nouveau record, page suivante débloquée, rang au classement, succès et tenues obtenus.

Trois boutons : **Niveau suivant**, **Rejouer**, **Retour à la sélection**.

### Succès, récompenses secrètes et classement

L'écran **Succès** (depuis le menu) a trois onglets :

- **Succès :** 13 succès, par exemple :
  - *Premier pas*, *Perfectionniste* (3 étoiles), *Étoile montante* (15 étoiles), *Constellation* (30 étoiles) ;
  - *Chasseur de bugs*, *Pêcheur*, *Explorateur du DOM*, *Intouchable*, *Maître du chrono*, *Page restaurée*.

  Trois succès sont **secrets** (affichés « ??? » tant qu'ils ne sont pas trouvés).
- **Tenues :** des récompenses secrètes pour Pingu, débloquées par certains succès : écharpe dorée, lunettes de soleil, couronne et capuche de hacker. La tenue choisie est visible en jeu et dans le menu.
- **Records :** le **classement personnel** des 10 meilleurs scores (page, difficulté, étoiles, temps) et le record de chaque page.

## Interface

L'interface (v2) a un style minimaliste et lumineux :

- un fond très clair, avec de grandes formes géométriques discrètes (hexagones, carrés arrondis) ;
- des cartes légèrement translucides (flou d'arrière-plan) et des ombres douces ;
- des boutons arrondis, avec des dégradés bleu → violet pour les actions principales ;
- des animations discrètes au survol et au clic.

**Thème clair et thème sombre** : le mode « Système » suit automatiquement le thème de l'appareil, même s'il change pendant la partie.

Le **menu principal** comprend :

- au centre, le logo *&lt;PINGU&gt; HTML ADVENTURE* avec l'emblème de Pingu dans un hexagone de glace ;
- les boutons Jouer, Comment jouer, Paramètres et À propos ;
- le meilleur score, et une pastille étoiles / succès / pages qui ouvre l'écran Succès & records ;
- en bas, le bouton de thème (soleil / lune), le choix de langue العربية / Français / English et le bouton son.

Les **fenêtres de confirmation** (vrais `<dialog>`) ont deux boutons clairs, *Annuler* (sélectionné par défaut, et `Échap` annule) et *Confirmer*. Elles sont demandées pour :

- quitter la partie (depuis la pause : Menu principal ou Sélection des niveaux) ;
- recommencer la page ;
- réinitialiser la progression ;
- restaurer les paramètres par défaut.

Tout est responsive, sans défilement horizontal : MacBook et ordinateurs, tablettes, iPhone et Android, en portrait comme en paysage.

## Paramètres

Une vraie page, organisée en cartes. On y accède depuis le menu, la pause ou la sélection. Chaque changement est **appliqué immédiatement et sauvegardé automatiquement** dans `localStorage`.

| Carte | Réglages |
|---|---|
| Apparence | Thème Clair / Sombre / Système, animations |
| Langue | العربية / Français / English (changement instantané, RTL pour l'arabe et LTR pour le français et l'anglais), bouton « Utiliser la langue et le thème de l'appareil » |
| Audio | Volume général, volume des effets sonores, volume de la musique, musique activée / désactivée, tous les sons activés / désactivés |
| Gameplay | Difficulté (Facile / Normal / Difficile), vitesse du personnage (85 à 115 %), sensibilité des commandes (60 à 160 %), vibrations, effets visuels, tremblement de l'écran |
| Contrôles | Réassignation des touches, taille des boutons tactiles, mode gaucher |
| Données | Réinitialiser la progression, restaurer les paramètres par défaut (avec confirmation) |

Ce que fait chaque réglage de gameplay :

- **Vitesse du personnage** : change la vitesse de marche de Pingu.
  - En l'air, il ne descend jamais sous la vitesse normale, si bien que la portée des sauts, et donc la faisabilité de chaque page, est conservée.
  - Si Pingu est plus lent, la sélection « Ctrl+A » de la page 10 ralentit d'autant.
- **Sensibilité des commandes** : règle l'accélération et le freinage de Pingu. Plus elle est haute, plus il est réactif ; plus elle est basse, plus il glisse.
- **Vibrations** : utilise `navigator.vibrate` (chocs, chutes, victoire, rebonds sur les bugs). Elles fonctionnent sur Android ; iPhone et ordinateurs ne gèrent pas les vibrations web, et le réglage l'indique.

Chaque environnement a sa propre boucle musicale, synthétisée en direct avec Web Audio. Si le système demande de réduire les animations, elles sont désactivées par défaut.

### Sauvegarde

Tout est enregistré dans le navigateur (`localStorage`) :

- `pingu.settings` : les paramètres ;
- `pingu.progress` : les pages débloquées, les étoiles, les records, les succès, la tenue et le classement ;
- `pingu.lang` : la langue.

## Captures d'écran

| | |
|---|---|
| ![Menu](screenshots/01-menu.png) Menu principal (thème clair) | ![Menu sombre](screenshots/37-menu-sombre.png) Menu principal (thème sombre) |
| ![Menu AR](screenshots/14-menu-arabe.png) Menu en arabe (RTL) | ![Menu AR sombre](screenshots/38-menu-arabe-sombre.png) Menu en arabe, thème sombre |
| ![Paramètres](screenshots/20-parametres.png) Paramètres en cartes : apparence, langue, gameplay | ![Gameplay sombre](screenshots/21-parametres-gameplay-sombre.png) Paramètres : vitesse, sensibilité, vibrations (sombre) |
| ![Touches](screenshots/22-parametres-touches.png) Paramètres : touches réassignables | ![Paramètres AR](screenshots/32-parametres-arabe.png) Paramètres audio en arabe (sombre) |
| ![Quitter](screenshots/36-confirmation-quitter.png) Confirmation : quitter la partie | ![Recommencer AR](screenshots/39-confirmation-arabe-sombre.png) Confirmation : recommencer la page (arabe, sombre) |
| ![À propos](screenshots/35-a-propos.png) À propos | ![Sélection](screenshots/19-selection-niveaux.png) Sélection des 10 pages (étoiles, records, cadenas) |
| ![Sélection AR](screenshots/31-selection-arabe.png) Sélection des pages en arabe | ![Objectif](screenshots/25-transition-objectif.png) Transition : l'objectif de la page |
| ![Fin de niveau](screenshots/30-fin-de-niveau.png) Fin de niveau : étoiles, score, temps, vies | ![Victoire](screenshots/12-victoire.png) Fin de la campagne |
| ![Succès](screenshots/23-succes.png) Succès (dont des succès secrets) | ![Records](screenshots/24-records.png) Classement personnel et records par page |
| ![Comment jouer](screenshots/02-comment-jouer.png) Comment jouer : la légende des éléments HTML | ![Aide AR](screenshots/15-comment-jouer-arabe.png) Comment jouer, en arabe |
| ![Pause](screenshots/11-pause.png) Pause | ![Pause langue](screenshots/17-pause-choix-langue.png) Changer de langue depuis la pause |
| ![Page 5 AR](screenshots/16-page2-arabe.png) Page 5 en arabe | ![Inspecteur](screenshots/10-mode-inspecteur.png) Mode inspecteur (touche `I`) |
| ![Page 1](screenshots/26-page1-tutoriel.png) Page 1 : tutoriel des contrôles | ![Page 6](screenshots/28-page6-enigme.png) Page 6 : l'énigme H‑T‑M‑L |
| ![Page 8](screenshots/29-page8-expert.png) Page 8 : parcours expert | ![Page 9](screenshots/27-page9-chrono.png) Page 9 : contre la montre |
| ![Page 4](screenshots/03-page1-index.png) Page 4 : saut au-dessus du `<h1>` | ![Pont](screenshots/04-page1-bouton-pont.png) Page 4 : le `<button>` « Afficher plus » devient un pont |
| ![Nage](screenshots/05-page2-nage-textarea.png) Page 5 : Pingu nage dans un `<textarea>` | ![Form](screenshots/06-page2-form-pingu.png) Page 5 : le `<form>` est validé avec PINGU |
| ![Échelle](screenshots/07-page3-echelle-ul.png) Page 7 : grimper dans une `<ul>` | ![Paragraphes](screenshots/08-page3-paragraphes-fragiles.png) Page 7 : les `<p>` qui s'effritent |
| ![404](screenshots/09-page4-404-ctrl-a.png) Page 10 : le « 404 » tombe, la sélection poursuit Pingu | |
| ![Mobile menu](screenshots/33-mobile-menu.png) iPhone : menu principal | ![Mobile sélection](screenshots/40-mobile-selection.png) iPhone : sélection des pages |
| ![Mobile paramètres AR](screenshots/34-mobile-parametres-arabe.png) Android : paramètres en arabe (sombre) | ![Tablette](screenshots/41-tablette-menu-arabe.png) Tablette : menu en arabe |
| ![Menu EN](screenshots/44-menu-anglais.png) Menu principal en anglais | ![Paramètres EN](screenshots/45-parametres-anglais.png) Paramètres en anglais (sélecteur à 3 langues) |
| ![Page 1 EN](screenshots/46-page1-anglais.png) Page 1 en anglais : panneaux, objectif, bulle de Pingu | ![Sélection EN](screenshots/47-selection-anglais.png) Sélection des niveaux en anglais |
| ![Fin EN](screenshots/48-fin-de-niveau-anglais.png) Fin de niveau en anglais | ![Mobile EN](screenshots/49-mobile-menu-anglais.png) iPhone : menu en anglais |
| ![Confirmation EN](screenshots/50-confirmation-anglais.png) Confirmation « Quit the game? » | |
| ![Intégration](screenshots/42-integration-page-principale.png) Page principale : Pingu se promène en bas et le jeu est intégré dans la page | ![Jeu ouvert](screenshots/43-integration-jeu-ouvert.png) Clic sur Pingu : le jeu s'ouvre par-dessus la page |
| ![Mobile](screenshots/13-mobile-tactile.png) Mobile : commandes tactiles | ![Mobile AR](screenshots/18-mobile-arabe.png) Mobile en arabe |

## Surprises cachées

- Des `<details>` secrets cachés dans les pages (gros poisson, cœur, +250).
- Code Konami `↑↑↓↓←→←→BA` : mode **Pingu Disco** (et un succès secret).
- Cliquer 5 fois sur Pingu dans le menu débloque toutes les pages (et un succès secret).
- Finir la page 10 en Difficile débloque le succès secret *Hardcore* et la capuche de hacker.
- Cliquer sur un `<button>` du monde avec la souris : Pingu proteste, c'est à lui d'appuyer !
- À chaque nouvel élément, Pingu commente la balise qu'il vient de toucher.

## Structure

```
index.html          écrans, HUD, contrôles tactiles et les 10 niveaux en <template>
css/base.css        mise en page, HUD, tactile
css/pingu.css       animations du personnage et de ses tenues
css/world.css       apparence de chaque élément-monde, thèmes, effets
css/levels.css      décors et éléments propres aux nouveaux niveaux
css/screens.css     menu, pause, game over, victoire, transitions
css/ui.css          sélection des niveaux, paramètres, fin de niveau, succès, responsive
css/i18n.css        sélecteur de langue, police arabe, adaptations RTL
pingu-embed.js      intégration dans la page du défi principal, sans iframe (shadow root) : section, lanceur flottant ou API
pingu-files.js      index.html + CSS du jeu dans un seul script, pour l'intégration en file:// (généré)
outils/empaqueter.mjs   régénère pingu-files.js : node outils/empaqueter.mjs (après toute modification de index.html ou css/)
exemple-page-principale.html   exemple d'intégration (mode dans la page, ou ?lanceur)
css/redesign.css    refonte v2 : menu, À propos, paramètres en cartes, modales, thèmes clair/sombre
                    (styles isolés : préfixe .pg2- et html[data-ui], le monde du jeu n'est pas touché)
js/host.js          hôte du jeu : le document (jeu autonome) ou le shadow root (jeu intégré)
js/i18n.js          traductions FR/AR de base, détection, RTL, bascule instantanée
js/i18n-game.js     traductions FR/AR des 10 niveaux, paramètres, succès, fin de niveau
js/i18n-en.js       traduction anglaise complète (toutes les clés FR)
js/settings.js      paramètres du joueur (sauvegarde automatique), thème, difficulté, vitesse, vibrations
js/progress.js      déblocage, étoiles, records, succès, tenues, classement personnel
js/audio.js         effets et musiques synthétisés (Web Audio), volumes séparés
js/input.js         clavier (touches réassignables) + multi-touch + code secret
js/pingu.js         Pingu en SVG inline (avec ses tenues) + contrôleur d'animation
js/fx.js            particules et popups en DOM
js/level.js         clone un <template> et lit la géométrie réelle des éléments
js/engine.js        physique (pas fixe 1/120 s), collisions, interactions, caméra
js/game.js          machine à états, boucle, HUD, étoiles, score, fin de niveau
js/menus.js         sélection des niveaux, page Paramètres, succès, fenêtres de confirmation
screenshots/        captures d'écran
```

HTML5, CSS3 et JavaScript vanilla : aucune dépendance, aucun build.

## بالعربية : التشغيل السريع

1. فك ضغط الملف `Pingu-HTML-Adventure.zip`.
2. افتح `index.html` بنقرة مزدوجة في متصفح حديث. لا يحتاج إلى تثبيت أي مكتبة أو خادم أو اتصال بالإنترنت.
3. التحكم على الحاسوب:
   - `←` `→` للحركة.
   - `Space` للقفز والسباحة.
   - `↑` `↓` لتسلق قوائم `<ul>`.
   - `Esc` للإيقاف المؤقت.
   - `M` لتشغيل الصوت أو إيقافه.
   - `I` لوضع المفتش الذي يعرض وسوم HTML.
4. اللغة: زر **العربية / Français / English** في أسفل القائمة الرئيسية (وأيضًا في صفحة الإعدادات وشاشة الإيقاف المؤقت). تنتقل الواجهة كاملة إلى العربية من اليمين إلى اليسار فورًا ودون إعادة تحميل، ويُحفظ اختيارك.
5. على الهاتف تظهر أزرار لمس على الشاشة، والوضع الأفقي هو الأنسب.
6. الهدف هو الوصول إلى رابط الخروج في كل صفحة من **الصفحات العشر**. تتصاعد الصعوبة تدريجيًا، ولا تُفتح الصفحة التالية إلا بعد إنهاء السابقة. اجمع الأسماك، واقفز فوق الـ `bug` لتصحيحها، وتجنب الجليد المدبب والسقوط من الصفحة.
7. تمنحك كل صفحة من نجمة إلى ثلاث نجوم:
   - نجمة لإنهاء الصفحة؛
   - نجمة لجمع 70٪ من الأسماك على الأقل؛
   - نجمة للوصول في الوقت المرجعي.

   تحصل أيضًا على نقاط وإنجازات وأزياء سرّية لبينغو، ولوحة لأفضل نتائجك.
8. **الإعدادات** (من القائمة أو الإيقاف المؤقت):
   - السمة: فاتح / داكن / النظام (تتبع سمة الجهاز تلقائيًا)؛
   - اللغة والصعوبة (سهل / عادي / صعب)؛
   - مستوى الصوت العام والمؤثرات الصوتية والموسيقى، وتشغيل الموسيقى أو كل الأصوات وإيقافها؛
   - سرعة الشخصية وحساسية التحكم والاهتزاز؛
   - الحركات والمؤثرات البصرية واهتزاز الشاشة؛
   - تخصيص المفاتيح؛
   - إعادة تعيين التقدم واستعادة الإعدادات الافتراضية.

   يُحفظ كل شيء تلقائيًا في المتصفح.
9. **الدمج في صفحة التحدي الرئيسية:** يكفي إضافة سطر واحد إلى الصفحة الرئيسية للفريق:

   ```html
   <script src="pingu/pingu-embed.js" defer></script>
   ```

   يظهر بينغو أسفل الصفحة ويتجول فيها، وبنقرة واحدة تُفتح اللعبة فوق الصفحة دون مغادرتها. ولعرض اللعبة داخل عنصر من الصفحة أضف `data-inline="#pingu-game"`. تُضاف عناصر HTML الخاصة باللعبة إلى DOM الصفحة نفسها (داخل shadow root، بدون iframe)، فلا تتأثر أنماط الموقع ولا أنماط اللعبة. انظر الملف `exemple-page-principale.html`.
10. **الدرع `<fieldset>`** (الصفحات 3 و7 و8 و10): يحيط ببينغو بفقاعة تمتص الضربة التالية.

## English: quick start

1. Unzip `Pingu-HTML-Adventure.zip` and double-click `index.html`. No install, no server and no internet connection are needed.
2. Controls: `←` `→` to move, `Space` to jump and swim, `↑` `↓` to climb `<ul>` lists, `Esc` to pause, `M` for sound, `I` for the inspector. On phones, on-screen touch buttons appear (landscape works best).
3. Language: the **العربية / Français / English** switch at the bottom of the main menu, in Settings and on the pause screen. The switch is instant, with no reload, and your choice is saved. On your first visit the game uses your browser's language.
4. Goal: reach the exit link on each of the **10 pages**. Earn 1 to 3 stars per page: finish it, collect 70% of the fish, and beat the target time.
5. To put the game on your team's main challenge page, add `<script src="pingu/pingu-embed.js" data-lang="en" defer></script>` The game's HTML elements are added to the host page's own DOM (in a shadow root, no iframe), so site and game styles never mix. A site can also drive it from code with `data-manual` and `PinguEmbed.mount(element, { lang, onExit, onLang })`, as the team's site Wasla does on its `/pingu` page (see “Intégrer le jeu dans la page du défi principal” above).
