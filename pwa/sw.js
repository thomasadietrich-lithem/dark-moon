// Appli installable Moon Crown : réseau d'abord (toujours la dernière version publiée), copie locale si hors ligne.
const CACHE = "darkmoon";
const FICHIERS = ["./", "./manifest.webmanifest", "./icone_192.png", "./icone_512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()); });
// C434 : la page envoie les images qu'elle a chargées avant que ce service worker la contrôle (première visite) ;
// elles viennent du cache HTTP du navigateur, presque sans réseau.
self.addEventListener("message", (e) => {
  const urls = e.data && e.data.type === "dm-img" && Array.isArray(e.data.urls) ? e.data.urls : [];
  if (!urls.length) return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.match(u).then((m) => m || fetch(u).then((r) => (r.ok ? c.put(u, r) : null)).catch(() => null))))));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // C426 : les images (img/, nom à empreinte, jamais modifiées) se servent d'abord depuis la copie locale
  if (new URL(e.request.url).pathname.includes("/img/")) {
    e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request).then((r) => { if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); } return r; })));
    return;
  }
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((r) => { if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
