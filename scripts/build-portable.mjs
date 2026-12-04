// Version portable de Wasla : un dossier qui s'ouvre d'un double-clic sur index.html, sans serveur ni installation.
//   npm run build:portable   →   dist-portable/
// Différences avec le build normal (dist/, pour Vercel) :
//  - chemins relatifs (base './') ;
//  - le code est un script ordinaire et non un « module » : les navigateurs refusent les modules ouverts comme fichier ;
//  - les routes passent dans l'adresse après # (index.html#/pingu), voir src/lib/router.tsx ;
//  - le jeu lit ses fichiers dans pingu-files.js (voir le dossier du jeu).
// Les données viennent toujours de Supabase : il faut une connexion internet.
import { build } from 'vite';
import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'dist-portable';
await build({ base: './', logLevel: 'warn', build: { outDir: OUT, emptyOutDir: true } });

const indexPath = join(OUT, 'index.html');
let html = readFileSync(indexPath, 'utf8');
const tag = html.match(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/);
if (!tag) throw new Error('script principal introuvable dans index.html');
const jsPath = join(OUT, tag[1]);
let js = readFileSync(jsPath, 'utf8');
// Un module devient un script ordinaire, isolé dans une fonction (ses noms ne touchent pas ceux du jeu).
js = js.replace(/import\.meta\.url/g, '__waslaSrc');
if (/(?<![.\w$])import(?:\s*[("'*{]|\s+[\w$])|\bimport\.meta\b|^export\b/m.test(js.replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, '""')))
  throw new Error('le code contient encore import/export : il ne peut pas devenir un script ordinaire');
writeFileSync(jsPath, '(function(){"use strict";var __waslaSrc=(document.currentScript&&document.currentScript.src)||location.href;\n' + js + '\n})();\n');
html = html
  .replace(tag[0], `<script defer src="./${tag[1]}"></script>`)
  .replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ')
  .replace(/\s*<link rel="manifest"[^>]*>/, '');
writeFileSync(indexPath, html);

const game = join(OUT, 'games/pingu-html-adventure/pingu-files.js');
if (!existsSync(game)) throw new Error('pingu-files.js manque dans le dossier du jeu : lancer « node outils/empaqueter.mjs » dans le projet du jeu puis recopier le jeu');
rmSync(join(OUT, 'og'), { recursive: true, force: true });   // images d'aperçu des liens : servies par le site en ligne

writeFileSync(join(OUT, 'LISEZMOI.txt'), [
  'Wasla + Pingu Adventure — version portable',
  '',
  'Ouvrir : double-cliquez sur index.html (Chrome, Edge ou Firefox).',
  'Pingu Adventure : menu « Pingu Adventure », ou index.html#/pingu',
  '',
  'Rien à installer. Une connexion internet est nécessaire pour les données (événements, clubs, comptes),',
  'qui sont celles du site en ligne https://wasla-brandak.vercel.app.',
  'Le jeu, lui, marche aussi sans connexion.',
  '',
  'Ce dossier est généré par « npm run build:portable » dans le code source de Wasla : ne pas le modifier à la main.',
  '',
].join('\r\n'));
console.log(`${OUT}/ prêt : ouvrir ${OUT}/index.html`);
