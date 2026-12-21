/* salve isso — service worker minimo e seguro:
   HTML sempre network-first (nunca serve versao velha travada);
   so icones/manifest entram em cache, com revalidacao em segundo plano.
   Trocar a versao do cache a cada mudanca de icone/manifest. */
const CACHE = "salve-isso-pwa-v1";
const ESTATICOS = ["icone-192.png", "icone-512.png", "icone-maskable-512.png",
  "apple-touch-icon.png", "manifest.webmanifest"];

self.addEventListener("install", (e) => { self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Firebase/previews: rede direta
  const arquivo = url.pathname.split("/").pop();
  if (ESTATICOS.includes(arquivo)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const guardado = await cache.match(req);
      const rede = fetch(req).then((r) => {
        if (r.ok) cache.put(req, r.clone());
        return r;
      }).catch(() => guardado);
      return guardado || rede;
    })());
    return;
  }
  if (req.mode === "navigate" || arquivo === "" || arquivo.endsWith(".html")) {
    e.respondWith((async () => {
      try {
        return await fetch(req); // network-first: HTML sempre o mais novo
      } catch (_) {
        const cache = await caches.open(CACHE);
        return (await cache.match("./")) || Response.error();
      }
    })());
  }
});
