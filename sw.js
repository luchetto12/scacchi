// Fa funzionare l'app anche senza rete quando è installata sul telefono.
// Con la rete prende sempre i file nuovi; senza rete usa l'ultima copia salvata.
const CACHE = 'scacchi-v4';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('scacchi-v') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    try {
      const r = await fetch(e.request, { cache: 'no-cache' });   // chiede sempre al sito se c'è una versione nuova
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (err) {
      const copia = await c.match(e.request, { ignoreSearch: true });
      if (copia) return copia;
      throw err;
    }
  }));
});
