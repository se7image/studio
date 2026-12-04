# Site Se7image – déploiement Cloudflare

Site vitrine de Luis Alcobia / Se7image. Aucune compilation : du HTML, des images et des vidéos,
servis par Cloudflare Workers (offre gratuite suffisante).

```
wrangler.jsonc     configuration Cloudflare (nom du Worker : round-firefly-b1bf, le site actuel)
src/worker.js      petit script : lecture des vidéos par morceaux (iPhone/Safari) + compteur de visites
public/            le site
  index.html
  _headers         cache des images et vidéos (7 jours)
  images/
  videos/          demo, condor, mara-pedro, elena-correia, lusibanda, hugo-manuel (.mp4)
```

## Où sont les vidéos

Elles passent toutes dans le « moniteur TV » en haut de la page d'accueil, une chaîne par bouton :

| Chaîne | Fichier | Titre |
|---|---|---|
| CH 01 | `videos/demo.mp4` | Bande démo générale |
| CH 02 | `videos/condor.mp4` | Clip musical |
| CH 03 | `videos/mara-pedro.mp4` | Mara & Pedro : Fado Sorriso |
| CH 04 | `videos/elena-correia.mp4` | Elena Correia : Eu digo adeus |
| CH 05 | `videos/lusibanda.mp4` | Lusibanda : Fête à Neuneu |
| CH 06 | `videos/hugo-manuel.mp4` | Hugo Manuel |
| CH 07 | (live Facebook) | n'apparaît que si l'adresse `fb` est renseignée dans `index.html` |

La liste se modifie dans `public/index.html`, bloc `const channels = [...]`.

## Déployer

### Sans rien installer (PC sans droits administrateur) : Cloudflare Pages

Glisser-déposer un zip dans le navigateur : voir [`cloudflare-pages/LISEZ-MOI.md`](cloudflare-pages/LISEZ-MOI.md).
Le zip contient le contenu de `public/` plus `cloudflare-pages/_worker.js` et `_routes.json`,
tous à la racine du zip (à côté de `index.html`).

### Option A : automatiquement depuis GitHub (Workers)

1. Tableau de bord Cloudflare → **Workers & Pages** → ouvrir le Worker **round-firefly-b1bf**.
2. **Settings → Builds → Connect** → choisir le dépôt GitHub `luissite` et la branche `main`.
3. Commande de build : laisser vide. Commande de déploiement : `npx wrangler deploy`.
4. Enregistrer. Chaque modification poussée sur `main` met le site à jour tout seul.

### Option B : depuis un ordinateur avec Node.js (Workers)

Il faut Node.js (https://nodejs.org, version LTS), puis, dans ce dossier :

```bash
npx wrangler login
```

```bash
npx wrangler deploy
```

Le terminal affiche ensuite l'adresse du site (`https://round-firefly-b1bf.<compte>.workers.dev`).

## À savoir

- **Taille des vidéos** : Cloudflare refuse tout fichier de plus de 25 Mo. Les vidéos actuelles
  font de 3,7 à 19,5 Mo. Pour en ajouter une plus lourde, la compresser d'abord (H.264 + AAC,
  option « web optimisé / fast start »).
- **Compteur de visites** : stocké chez Cloudflare (Durable Object, créé automatiquement au premier
  déploiement, gratuit). Il repart de zéro : l'ancien service counterapi.dev v1 a fermé.
- **Tester en local** : `npx wrangler dev` puis ouvrir http://localhost:8787.
