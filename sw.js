/* Le site s'ouvre aussi hors ligne : réseau d'abord, copie locale sinon. config.json et Supabase ne sont jamais mis en cache. */
const CACHE = 'ascension-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('config.json')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request).then(r => r || Response.error())));
});
