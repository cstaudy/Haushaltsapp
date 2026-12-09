'use strict';

const path = require('node:path');

const candidates = [
  process.env.HAUSHALTSAPP_BROWSER_TEST_NODE_MODULES && path.join(process.env.HAUSHALTSAPP_BROWSER_TEST_NODE_MODULES, 'playwright'),
  path.join(__dirname, 'browser-tools', 'node_modules', 'playwright'),
  'playwright',
].filter(Boolean);

let lastError = null;
let loaded = false;
for (const candidate of candidates) {
  try {
    module.exports = require(candidate);
    loaded = true;
    break;
  } catch (error) {
    lastError = error;
  }
}

if (!loaded) {
  throw new Error('Playwright ist nicht installiert. Installiere den isolierten Runner unter scripts/browser-tools.', { cause: lastError });
}
