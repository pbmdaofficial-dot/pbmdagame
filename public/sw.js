// Serves the saved copy of the game when there is no internet. It is only installed after someone presses Download.
// Game files carry the build in their address, so a saved file always belongs to the page that asks for it.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const saved = async (request) => {
  for (const name of await caches.keys()) {
    if (!name.startsWith('khi-')) continue;
    const hit = await (await caches.open(name)).match(request, { ignoreVary: true });
    if (hit) return hit;
  }
};

async function page(request) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 4000); // a very weak signal counts as offline
  try {
    const fresh = await fetch(request.url, { signal: abort.signal, credentials: 'same-origin', redirect: 'manual' });
    if (fresh.ok) return fresh;
    throw new Error('page not available');
  } catch {
    return (await saved('/')) || fetch(request);
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    if (url.pathname === '/') event.respondWith(page(request));
    return;
  }
  event.respondWith(saved(request).then((hit) => hit || fetch(request)));
});
