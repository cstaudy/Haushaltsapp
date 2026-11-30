/* PWA shell only. Financial data and encrypted backups are never cached here. */
const VERSION = 'haushaltsplaner-pwa-v1';
const SHELL = `${VERSION}-shell`;
const ASSETS = ['./', './index.html', './manifest.webmanifest', './pwa-bootstrap.js', './icon.svg', './apple-touch-icon.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== SHELL).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

function isAppAsset(request) {
  const url = new URL(request.url);
  return url.origin === self.location.origin && (url.pathname.includes('/_expo/') || url.pathname.endsWith('.wasm') || url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('.svg') || url.pathname.endsWith('.png'));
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
  if (!isAppAsset(request)) return;
  event.respondWith(caches.match(request).then(cached => {
    const network = fetch(request).then(response => { if (response.ok) caches.open(SHELL).then(cache => cache.put(request, response.clone())); return response; }).catch(() => cached);
    return cached || network;
  }));
});
