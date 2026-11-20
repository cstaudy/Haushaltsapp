'use strict';
// Cache only static app shell. Personal household data stays in browser storage;
// this demo has no server authentication or cross-device synchronization.
const CACHE = 'haushaltsplaner-public-demo-v17';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './csv-preview.js', './statement-documents.js', './statement-periods.js', './three-month-preview.js', './pdf-statement-text.js', './recurring-suggestions.js', './fixed-schedule.js', './statement-reconciliation.js', './contract-history.js', './contract-payments.js', './fixed-plan-removal.js', './atomic-preview-save.js', './backup-import-commit.js'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('haushaltsplaner-shell-') || key.startsWith('haushaltsplaner-public-demo-')) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  const requestUrl = new URL(event.request.url);
  const staticPaths = new Set(SHELL.map(file => new URL(file, self.registration.scope).pathname));
  if (!staticPaths.has(requestUrl.pathname)) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
    }
    return response;
  }).catch(() => caches.match(event.request)));
});
