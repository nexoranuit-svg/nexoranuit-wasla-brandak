# Pingu Adventure dans Wasla — documentation d'intégration

Le jeu de l'équipe pour la Nuit de l'Info 2026 (défi KPS « Le pingouin prend la page ! »)
est une fonctionnalité de Wasla : on y joue à l'adresse **`/pingu`**, sans quitter le site.

## 1. Ce que voit l'utilisateur

| Où | Quoi |
|---|---|
| Menu principal (ordinateur) | Entrée **Pingu Adventure** (le pingouin seul entre 768 et 1024 px). |
| En-tête (téléphone) | Icône du pingouin, à côté de la recherche. |
| Accueil | Bandeau « Pingu Adventure » avant « Ce que tu peux faire ». |
| Pied de page | Lien **Pingu Adventure**. |
| Page `/pingu` | En-tête et pied de page de Wasla, présentation, le jeu dans un cadre aux couleurs de Wasla, boutons **← Retour à Wasla** et **Plein écran**, puis deux cartes : quel élément HTML joue quel rôle, et « Bon à savoir ». |
| Téléphone | Le cadre affiche « Touchez pour jouer » : le jeu passe en plein écran, avec une barre Wasla (logo, ← Retour à Wasla, ✕ pour sortir du plein écran). |
| Dans le jeu | Le menu du jeu a un bouton **✕** qui ramène à l'accueil de Wasla. |

## 2. Architecture

```
public/games/pingu-html-adventure/     ← le jeu, dossier indépendant (copie du projet du jeu)
  index.html, css/, js/                 ← le jeu lui-même (aucune modification propre à Wasla)
  pingu-embed.js                        ← script d'intégration fourni par le jeu
src/lib/pingu.ts                        ← charge pingu-embed.js une seule fois (mode data-manual)
src/pages/Pingu.tsx                     ← la page /pingu (cadre, plein écran, langue, retour)
src/components/PinguMark.tsx            ← le pingouin en SVG pour le menu et la page
src/lib/i18n.ts                         ← textes « nav.pingu » et « pingu.* » (EN/FR)
src/components/Layout.tsx, App.tsx, pages/Home.tsx   ← entrée de menu, route, bandeau
```

Vite copie `public/` tel quel : le jeu est servi à `/games/pingu-html-adventure/`. Sur Vercel, les fichiers
statiques passent avant la réécriture vers `index.html` (`vercel.json`), donc aucune configuration en plus.
`src/index.css` exclut ce dossier de l'analyse Tailwind (`@source not "../public/games"`).

### Sans iframe : un shadow root dans le DOM de Wasla

`pingu-embed.js` :

1. télécharge `index.html` du jeu et en lit le `<body>` ;
2. crée dans l'élément fourni par Wasla un `<div class="pingu-embed-stage">` muni d'un **shadow root**, et y
   place les éléments du jeu (`<div>`, `<p>`, `<ul>`, `<form>`, `<fieldset>`, `<button>`…) dans deux enveloppes
   `.pg-html` / `.pg-body` qui jouent le rôle de `<html>` et `<body>` ;
3. télécharge les fichiers CSS du jeu et les adapte en mémoire : `html`, `body`, `:root` → `.pg-html`, `.pg-body` ;
   `vw`/`vh` → `cqw`/`cqh` (unités de la zone de jeu) ; `@media` de taille → `@container` ;
4. charge les scripts du jeu (une fois) après avoir donné au jeu son **hôte** (`PG.hostConfig`) :
   la racine où chercher ses éléments, la taille de la zone de jeu, la langue, `onExit`.

Le jeu passe par `PG.host` (fichier `js/host.js`) au lieu de `document` : la même base de code tourne seule
(`index.html` ouvert directement) ou intégrée.

Pourquoi ce choix :

- **Défi respecté** : les éléments HTML du jeu sont de vrais nœuds du DOM de la page Wasla (visibles dans
  l'inspecteur sous `#main > … > .pingu-embed-stage > #shadow-root`), et ce sont eux qui forment le monde :
  plateformes, portes, échelles, pièges, bouclier `<fieldset>`… Aucun `<canvas>`, aucune `<iframe>`.
- **Aucun conflit CSS** : le shadow root isole dans les deux sens. Les classes Tailwind de Wasla ne touchent pas
  le jeu (dont la physique dépend de la taille réelle des éléments), et le CSS du jeu ne touche pas Wasla.
  Seule une petite feuille préfixée `.pingu-embed-*` est ajoutée à la page (cadre et lanceur).
- **Aucun conflit JS** : le jeu tient dans `window.PG` et `window.PinguEmbed` ; le clavier n'est capté que
  quand le jeu est affiché, et jamais quand on écrit dans un champ du site.
- **Pas de doublon** : le jeu est chargé depuis son dossier, une seule fois ; quitter `/pingu` cache le jeu
  sans le détruire (la partie est mise en pause, la musique coupée) et y revenir le réaffiche tel quel.
- **Le jeu reste le même** : le dossier est une copie exacte du projet du jeu ; Wasla n'y change rien.

Le mode « contenu » (`contain: layout paint`) de la zone de jeu fait que les éléments `position: fixed` du jeu
restent dans le cadre. Les fenêtres de confirmation du jeu (`<dialog>`) s'ouvrent aussi dans le cadre, et non
par-dessus tout le site.

## 3. Langue, réglages, progression

| | |
|---|---|
| Wasla → jeu | La langue de Wasla (EN/FR) est donnée au montage et à chaque changement (`setLang`). |
| Jeu → Wasla | Si le joueur choisit English ou Français dans le jeu, Wasla suit (`onLang`). |
| Arabe | Disponible dans le jeu (de droite à gauche, dans le cadre seulement) ; Wasla reste dans sa langue, car le site n'existe qu'en anglais et en français. |
| Réglages et progression | Enregistrés par le jeu dans le `localStorage` du site (`pingu.settings`, `pingu.progress`, `pingu.lang`) : ils sont conservés d'une visite à l'autre, et sont les mêmes que sur la version autonome du jeu servie par le même domaine. |

La page ne modifie ni `lang`, ni `dir`, ni le `<meta name="theme-color">` de Wasla.

## 4. API de `pingu-embed.js`

```js
// src/lib/pingu.ts charge le script avec data-manual (API seule)
const game = await window.PinguEmbed.mount(element, {
  lang: 'fr',                          // 'fr' | 'en' | 'ar'
  onExit: () => navigate('/'),         // affiche le ✕ du menu du jeu
  onLang: (l) => setLang(l),           // le joueur change de langue dans le jeu
});
game.setLang('en');                    // changer la langue du jeu
game.hide();                           // cacher (pause + musique coupée + clavier rendu au site)
game.show(otherElement);               // réafficher, éventuellement ailleurs
game.lang; game.mounted; game.element; // état
```

Une seule instance par page : un second `mount` réutilise le jeu déjà chargé.

Le même script sert aussi hors de Wasla, sans code : `data-inline="#id"` (jeu dans un élément),
rien (Pingu se promène en bas de la page et ouvre le jeu par-dessus), `data-mode="iframe"` (ancienne méthode).

## 5. Mettre le jeu à jour

Le projet du jeu reste la source. Pour livrer une nouvelle version dans Wasla :

```bash
GAME=../pingu-html-adventure   # dossier du projet du jeu
DEST=public/games/pingu-html-adventure
rm -rf "$DEST" && mkdir -p "$DEST"
node "$GAME/outils/empaqueter.mjs" "$GAME"   # régénère pingu-files.js (version file:// du jeu)
cp -r "$GAME/index.html" "$GAME/pingu-embed.js" "$GAME/pingu-files.js" "$GAME/README.md" "$GAME/css" "$GAME/js" "$DEST/"
npm run build
```

On ne copie que ce qui sert à jouer (pas les captures d'écran, ni l'archive, ni la page d'exemple).
Aucun fichier de Wasla n'est à modifier, tant que l'API ci-dessus ne change pas.

### Version portable (sans serveur)

`npm run build:portable` crée `dist-portable/`, qui s'ouvre par un double-clic sur `index.html` (`file://`).
Chrome interdit en `file://` les scripts `type="module"` et `fetch()` : le script de construction
(`scripts/build-portable.mjs`) transforme le code de Wasla en script ordinaire, le routeur utilise alors des
adresses `index.html#/pingu`, et `pingu-embed.js` lit le HTML et le CSS du jeu dans `pingu-files.js`
(un seul fichier, généré par `outils/empaqueter.mjs` dans le projet du jeu). Le montage reste le même :
shadow root, aucune iframe. En http(s), rien ne change. Testé : toutes les pages, `/pingu`, les 10 niveaux
dans les trois langues, ordinateur et iPhone 13, sans erreur.

## 6. Tests réalisés

Navigateur Chromium (Playwright), version de production (`vite build` + `vite preview`) :

- entrée du menu → `/pingu`, aucune iframe, éléments du jeu dans le DOM de Wasla, en-tête et pied de page conservés ;
- langue : Wasla EN → jeu EN, jeu FR → Wasla FR, jeu AR → Wasla reste en FR et garde `dir="ltr"` ;
- réglage modifié → enregistré, et toujours là après rechargement ;
- quitter `/pingu` cache le jeu ; au retour, même écran ; en pleine partie, le niveau est mis en pause puis repris ;
- clavier : libre dans les champs du site et sur les autres pages (les flèches n'y bougent pas Pingu) ;
- plein écran (ordinateur et téléphone) : couvre tout l'écran, barre d'onglets de Wasla masquée ;
- ✕ du jeu → accueil de Wasla ; « ← Retour à Wasla » ;
- styles calculés de l'accueil identiques avant et après le chargement du jeu (aucune fuite CSS) ;
- pas de débordement horizontal : iPhone 13 (portrait et paysage), Galaxy S9+, iPad Mini, 800, 1024 et 1280 px ;
- les 10 niveaux finis par un robot dans les trois langues en mode intégré (shadow DOM, avec un CSS de site
  volontairement agressif) : mêmes scores et étoiles qu'en version autonome.
