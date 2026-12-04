# Vérification finale — Pingu Adventure dans Wasla

Branche `feature/pingu-adventure`, à jour avec `main` (commit d52f61a fusionné dans la branche, sans conflit).
`main` n'a pas été modifié. Tests faits le 4 décembre 2026 sur la version de production construite en local
(`vite build` + `vite preview`), navigateur Chromium (Playwright).

**Données de production** : toutes les requêtes vers Supabase ont été bloquées pendant les tests
(pour la vidéo de démonstration, seules les lectures reçoivent une réponse vide, simulée localement).
Aucune donnée de production n'a été lue ni modifiée.

## 1. Branche

| Vérification | Résultat |
|---|---|
| `main` fusionné dans la branche | Sans conflit |
| `tsc --noEmit` | OK |
| `npm run build` | OK (seul l'avertissement de taille de paquet, déjà présent sur `main`) |
| Archive de la branche décompressée et reconstruite à neuf | OK |

## 2. Wasla fonctionne comme avant

Chaque page de la branche est comparée à la même page construite depuis `main` : URL finale, titre, texte du
contenu, nombre d'éléments interactifs, liens de l'en-tête et du pied de page, erreurs, débordement horizontal.

21 pages (`/`, `/welcome`, `/search`, `/studio`, `/help`, `/demo`, `/demo/check`, `/events`, `/events/new`,
`/clubs`, `/clubs/new`, `/messages`, `/notifications`, `/people`, `/profile`, `/profile/edit`, `/signin`,
`/signup`, `/reset`, `/check-email`, page inconnue) × FR, EN × ordinateur, iPhone 13 :
**84/84 identiques**. Seules différences : le lien « Pingu Adventure » ajouté (menu, en-tête mobile, pied de page)
et le bandeau de l'accueil.

## 3. Interactions Wasla ↔ Pingu (37/37)

Menu → `/pingu` ; aucune iframe ; jeu dans le DOM de Wasla ; en-tête et pied de page conservés ;
langue Wasla → jeu et jeu → Wasla ; arabe dans le jeu sans changer `lang`/`dir` du site ; réglage enregistré et
conservé après rechargement ; quitter `/pingu` cache le jeu, y revenir le réaffiche sur le même écran ; partie
en cours mise en pause puis reprise ; clavier libre dans les champs du site et sur les autres pages ;
plein écran ; ✕ du jeu → accueil ; aucune fuite CSS (styles calculés de l'accueil identiques) ; aucune erreur ;
aucun débordement : iPhone 13 (portrait, paysage), Galaxy S9+, iPad Mini, 800, 1024 px.

## 4 et 5. Trois langues, dix niveaux

Un robot joue les 10 niveaux **dans la page `/pingu` de Wasla** (en plein écran, 1280 × 860), en français,
en arabe et en anglais : 30/30 niveaux terminés, sans erreur, avec exactement les mêmes étoiles et scores que le
jeu autonome :

| Niveau | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Étoiles | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 3 |
| Score | 1408 | 1511 | 1654 | 2076 | 1988 | 1633 | 1773 | 1107 | 2065 | 1905 |

Même résultat dans le cadre de la page, sans plein écran, en taille tablette (1024 × 768).
Le jeu autonome passe aussi ses tests : interface 48/48, traductions FR/AR/EN complètes, parcours de bout en bout,
tactile, bouclier, page d'exemple d'intégration 13/13 (dont l'ancien mode iframe).

## 6. Mobile et ordinateur

Commandes tactiles réelles (événements tactiles du navigateur) dans Wasla : iPhone 13 paysage, Pixel 7,
iPad Mini portrait et paysage, Galaxy Tab S4 : Pingu avance. Sur téléphone, « Touchez pour jouer » ouvre le
plein écran, la barre d'onglets de Wasla est masquée et la barre Wasla permet de revenir.

**Point déjà présent sur `main`, non lié au jeu** : en français, entre 768 et 800 px de large (iPad Mini en
portrait), l'en-tête de Wasla est trop large de 28 à 60 px ; la page devient plus large que l'écran.
En anglais, aucun débordement. À corriger dans l'en-tête de Wasla si vous le souhaitez.

## 7. Règles officielles du défi KPS

Page relue le 4 décembre 2026 : « Le pingouin prend la page ! », hub ESIEA Paris, Kernel Panic Systems.

| Élément attendu | Dans Pingu Adventure |
|---|---|
| Jeu fonctionnel, jouable directement sur la page du défi principal | 10 niveaux, joués dans la page `/pingu` de Wasla, sans quitter le site |
| Éléments HTML détournés en plateformes, murs, obstacles, objets, protections… | `<div>` sol et murs, `<h1>` plateforme, `<span>` poissons, `<label><input>` point de sauvegarde, `<details>` passage secret, `<fieldset>` bouclier, `<form>`/`<button>` portes et mot de passe, `<ul>` pics et échelles, `<a>` sortie. Relevé : 1 855 éléments dans le shadow root, 0 iframe, 0 canvas |
| Mascotte Pingu de KPS | Héros du jeu, présent dans le menu de Wasla |
| Thèmes HTML / CSS / JavaScript / game design | HTML, CSS et JavaScript sans dépendance pour le jeu |

## 8. Démonstration

- `demo-ordinateur.mp4` (1 min 03) : accueil → menu → page `/pingu` → preuve « pas d'iframe » → langues →
  niveau 1 joué en mode « </> » → plein écran → pause en quittant la page → ✕ retour à l'accueil.
- `demo-telephone.mp4` (21 s) : icône Pingu → « Touchez pour jouer » → plein écran → commandes tactiles.
- Présentation « Pingu Adventure dans Wasla — DOM réel et Shadow DOM » (9 diapositives, notes de l'orateur).
