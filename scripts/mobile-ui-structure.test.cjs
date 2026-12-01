'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '../mobile/App.js'), 'utf8');

test('mobile recurring payments render their actual item data', () => {
  const start = app.indexOf('<Heading>Weitere regel');
  const end = app.indexOf('<Heading>{editingCost?', start);
  assert.ok(start >= 0 && end > start, 'mobile fixed-cost section is not structurally present');
  const section = app.slice(start, end);
  assert.match(section, /item\.name/);
  assert.match(section, /item\.day_of_month/);
  assert.match(section, /item\.amount_cents/);
  assert.match(section, /beginEditCost\(item\)/);
  assert.doesNotMatch(section, /Lege Miete, Versicherungen, Abos/);
});
