# Wasla × Brandak

Projet pour le **défi Brandak** de la Nuit de l'Info 2026 (hub FST – Université de Nouakchott).

**Wasla** est une appli de campus. Son logo a été importé une seule fois dans Brandak (pack « Nuit de l'Info · Défi kit ») : les 200 designs du pack sont sortis aux couleurs de Wasla. Ce site montre l'appli écran par écran, avec, pour chaque écran, le design Brandak utilisé et pourquoi.

- 13 écrans interactifs dans un téléphone : lancement, onboarding, accueil, recherche vide, messages vides, hors ligne, 404, aide, profil, hackathon, QR, partage, confirmation.
- Détournements : la carte « J'y serai » devient la carte de profil, le compte à rebours devient le minuteur de la nuit, la carte QR devient l'écran « Scanne-moi ».
- Icônes à recolorer du pack découpées pour la barre d'onglets ; image Open Graph Brandak pour l'aperçu du lien.
- Français, arabe (RTL) et anglais.

```bash
npm install
npm run dev
```

Designs : `public/kit/` (exportés depuis brandak.app pour la marque Wasla, convertis en WebP par `convert.py`). Logo : `public/brand/`.
