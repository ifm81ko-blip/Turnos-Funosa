// Mis Turnos FUNOSA · modo sin conexión
// Si algún día cambias iconos u otros archivos, sube también este archivo con el número de versión siguiente (v2, v3...)
const CACHE = 'turnos-funosa-v1';
const BASICOS = ['./', './index.html'];
const EXTRAS = ['./manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
                './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(BASICOS);                                   // sin estos dos no hay modo sin conexión
    await Promise.all(EXTRAS.map((u) => c.add(u).catch(() => {})));   // el resto: si falta alguno, no pasa nada
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // La app (página): primero internet, así siempre se recibe la última versión; sin internet, la copia guardada
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req.url, { cache: 'no-cache' });
        if (res && res.ok) { const c = await caches.open(CACHE); c.put('./index.html', res.clone()); }
        return res;
      } catch (err) {
        return (await caches.match('./index.html')) || (await caches.match('./'));
      }
    })());
    return;
  }

  // Iconos y demás archivos: primero la copia guardada
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
    return res;
  })());
});
