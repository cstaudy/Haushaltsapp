'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '../mobile/App.js'), 'utf8');

const labelSources = [
  'mobile/App.js',
  'mobile/src/CloudBackupPanel.js',
  'mobile/src/PlanningPanel.js',
  'mobile/src/SharedFinancePanel.js',
  'mobile/src/VoiceBookingPanel.js',
].map(relative => fs.readFileSync(path.join(__dirname, '..', relative), 'utf8'));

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

test('mobile pressable fallbacks expose nested dynamic text as accessibility labels', () => {
  for (const source of labelSources) {
    assert.match(source, /const childLabel/);
    assert.match(source, /React\.Children\.toArray/);
    assert.match(source, /collect\(child\.props\.children\)/);
    assert.match(source, /replace\(\/\\s\+\/g, ' '\)/);
    assert.match(source, /trim\(\) \|\| 'action'/);
  }
});
