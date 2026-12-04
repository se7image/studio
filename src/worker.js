// Petit Worker qui ne s'exécute que pour /videos/* et /api/* (voir wrangler.jsonc).
// Toutes les autres pages et images sont servies directement par Cloudflare.
//
// 1. /videos/* : lecture "par morceaux" (requêtes Range / réponses 206),
//    indispensable pour que les vidéos se lisent sur iPhone / Safari
//    et pour pouvoir avancer dans la vidéo sans tout télécharger.
// 2. /api/visites : compteur de visites, stocké chez Cloudflare
//    (Durable Object, inclus dans l'offre gratuite).

import { DurableObject } from "cloudflare:workers";

export class Compteur extends DurableObject {
  async visite(ajouter) {
    let n = (await this.ctx.storage.get("visites")) || 0;
    if (ajouter) {
      n++;
      await this.ctx.storage.put("visites", n);
    }
    return n;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/visites") return compterVisite(request, env);
    if (url.pathname.startsWith("/videos/")) return servirVideo(request, env);
    return env.ASSETS.fetch(request);
  },
};

// GET : lit le nombre de visites. POST : ajoute une visite puis le renvoie.
async function compterVisite(request, env) {
  if (request.method !== "GET" && request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
  }
  const compteur = env.COMPTEUR.get(env.COMPTEUR.idFromName("site"));
  const count = await compteur.visite(request.method === "POST");
  return Response.json({ count }, { headers: { "Cache-Control": "no-store" } });
}

async function servirVideo(request, env) {
  const range = request.headers.get("Range");
  if (!range || (request.method !== "GET" && request.method !== "HEAD")) {
    return env.ASSETS.fetch(request);
  }

  // Si Cloudflare gère déjà le Range lui-même, on renvoie sa réponse telle quelle.
  const res = await env.ASSETS.fetch(new Request(request, { method: "GET" }));
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (res.status !== 200 || !m || (m[1] === "" && m[2] === "")) {
    return request.method === "HEAD" ? new Response(null, res) : res;
  }

  // Taille du fichier : donnée par Cloudflare, sinon on lit la vidéo.
  let size = Number(res.headers.get("Content-Length")) || 0;
  let buffer = null;
  if (!size) {
    buffer = await res.arrayBuffer();
    size = buffer.byteLength;
  }

  let start, end;
  if (m[1] === "") {
    // "bytes=-500" : les 500 derniers octets
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }

  const headers = new Headers(res.headers);
  headers.set("Accept-Ranges", "bytes");
  headers.delete("Content-Length");

  if (start >= size || start > end) {
    if (!buffer) res.body?.cancel();
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }

  const length = end - start + 1;
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(length));

  if (request.method === "HEAD") {
    if (!buffer) res.body?.cancel();
    return new Response(null, { status: 206, headers });
  }

  if (buffer) {
    // Vue sur le morceau demandé, sans copie.
    return new Response(new Uint8Array(buffer, start, length), { status: 206, headers });
  }

  // Découpe le flux sans charger la vidéo entière en mémoire.
  let pos = 0;
  const slice = new TransformStream({
    transform(chunk, controller) {
      const chunkStart = pos;
      pos += chunk.byteLength;
      if (pos <= start || chunkStart > end) return;
      const from = Math.max(0, start - chunkStart);
      const to = Math.min(chunk.byteLength, end - chunkStart + 1);
      controller.enqueue(chunk.subarray(from, to));
      if (pos > end) controller.terminate(); // morceau complet : on arrête la lecture
    },
  });

  return new Response(res.body.pipeThrough(slice), { status: 206, headers });
}
