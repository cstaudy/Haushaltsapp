(() => {
  window.__HAUSHALTSAPP_SQLITE_WASM_URL__ = new URL('__PWA_SQLITE_WASM_URL__', window.location.href).href;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js', {
      scope: './',
      updateViaCache: 'none',
    }).catch(() => {}));
  }
  if (navigator.storage?.persisted) {
    navigator.storage.persisted().then(persistent => {
      window.dispatchEvent(new CustomEvent('haushaltsapp-storage-status', { detail: { persistent } }));
      if (!persistent && navigator.storage.persist) navigator.storage.persist().then(result => window.dispatchEvent(new CustomEvent('haushaltsapp-storage-status', { detail: { persistent: result } }))).catch(() => {});
    }).catch(() => {});
  }
})();
