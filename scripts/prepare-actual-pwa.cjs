'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'mobile', 'dist');
const web = path.join(root, 'mobile', 'web');
if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('Zuerst `npx expo export --platform web` ausführen.');

for (const file of ['manifest.webmanifest', 'service-worker.js', 'pwa-bootstrap.js', 'icon.svg', 'apple-touch-icon.png']) {
  fs.copyFileSync(path.join(web, file), path.join(dist, file));
}

const indexPath = path.join(dist, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace('<html lang="en">', '<html lang="de-AT">');
html = html.replace('<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no" />');
const marker = '<!-- Haushaltsplaner PWA shell -->';
if (!html.includes(marker)) {
  html = html.replace('</head>', `  ${marker}\n  <link rel="manifest" href="./manifest.webmanifest" />\n  <link rel="icon" href="./icon.svg" type="image/svg+xml" />\n  <link rel="apple-touch-icon" href="./apple-touch-icon.png" />\n  <meta name="theme-color" content="#0b6e69" />\n  <meta name="apple-mobile-web-app-capable" content="yes" />\n  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n  <meta name="apple-mobile-web-app-title" content="Haushalt" />\n  <style id="haushaltsplaner-pwa-safe-area">html,body,#root{min-height:100%;}body{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);}</style>\n  <script src="./pwa-bootstrap.js" defer></script>\n</head>`);
}
fs.writeFileSync(indexPath, html, 'utf8');
console.log(`Prepared actual Expo web export as PWA: ${dist}`);
