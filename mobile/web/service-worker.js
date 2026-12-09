/* PWA shell only. Financial data and encrypted backups are never cached here. */
const VERSION = 'haushaltsplaner-pwa-__PWA_BUILD_VERSION__';
const SHELL = `${VERSION}-shell`;
const ASSET_ALLOWLIST = new Set(__PWA_ASSET_ALLOWLIST__);
// Heavy OCR runtime/model assets are cached on first use, not during install.
const ASSETS = [...ASSET_ALLOWLIST].filter(asset => !asset.startsWith('ocr/'));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('haushaltsplaner-pwa-') && key !== SHELL).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

function relativePath(request) {
  const url = new URL(request.url);
  return url.origin === self.location.origin ? (url.pathname.replace(/^\/+/, '') || 'index.html') : null;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) caches.open(SHELL).then(cache => cache.put('./index.html', response.clone()));
      return response;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  const asset = relativePath(request);
  if (!asset || !ASSET_ALLOWLIST.has(asset)) return;
  event.respondWith(caches.match(request).then(cached => {
    const network = fetch(request).then(response => { if (response.ok) caches.open(SHELL).then(cache => cache.put(request, response.clone())); return response; }).catch(() => cached);
    return cached || network;
  }));
});
