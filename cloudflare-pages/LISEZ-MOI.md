# Mettre le site en ligne sans rien installer (Cloudflare Pages, glisser-déposer)

Il suffit d'un navigateur et d'un compte Cloudflare. Pas de droits administrateur, pas de Node, pas de Git.

Le zip à envoyer (`se7image-pages.zip`) contient le site avec `index.html` à la racine,
plus deux fichiers techniques : `_worker.js` (lecture des vidéos sur iPhone, compteur de visites)
et `_routes.json` (limite ce script aux vidéos et au compteur).

## 1. Première mise en ligne

1. Se connecter sur https://dash.cloudflare.com
2. **Workers & Pages** → **Create** → onglet **Pages** → **Upload assets** (« Use direct upload »).
3. Donner un nom au projet, par exemple `se7image`. L'adresse sera `https://se7image.pages.dev`.
4. Glisser le fichier **se7image-pages.zip** (sans le dézipper) → **Deploy site**.

## 2. Mettre à jour le site plus tard

Projet → **Create a new deployment** → glisser le nouveau zip → **Save and deploy**.
L'ancienne version est remplacée en quelques secondes.

## 3. Activer le compteur de visites (optionnel, 2 minutes)

Sans cette étape, le site marche normalement et le compteur reste simplement caché.

1. **Storage & Databases** → **Workers KV** → **Create** → nom : `se7image-visites`.
2. Ouvrir le projet Pages → **Settings** → **Bindings** → **Add** → **KV namespace**.
   - Nom de la variable : `VISITES` (en majuscules, exactement)
   - Espace KV : `se7image-visites`
3. Refaire une mise à jour (étape 2) avec le même zip pour que le réglage soit pris en compte.

## 4. Nom de domaine (optionnel)

Projet → **Custom domains** → **Set up a custom domain** (ex. `www.se7image.fr`).
