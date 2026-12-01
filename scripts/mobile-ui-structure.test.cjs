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

const homeOverview = fs.readFileSync(path.join(__dirname, '../mobile/src/HomeOverview.js'), 'utf8');
const profilePanel = fs.readFileSync(path.join(__dirname, '../mobile/src/ProfilePanel.js'), 'utf8');
const sharedHouseholds = fs.readFileSync(path.join(__dirname, '../mobile/src/SharedHouseholds.js'), 'utf8');
const rawPressableSources = [
  'mobile/src/HomeModuleSettings.js',
  'mobile/src/HomeOverview.js',
  'mobile/src/ProfilePanel.js',
  'mobile/src/SharedAccountsPanel.js',
  'mobile/src/SharedHouseholds.js',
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

test('mobile raw pressables expose labels and selected state', () => {
  assert.match(homeOverview, /accessibilityLabel="Fixkosten ansehen"/);
  assert.match(homeOverview, /accessibilityLabel=\{label\}/);
  assert.match(homeOverview, /accessibilityLabel=\{detailsOpen \? 'Berechnung ausblenden' : 'Wie wird das berechnet\?'\}/);
  assert.match(profilePanel, /accessibilityLabel=\{label\}/);
  assert.match(profilePanel, /accessibilityLabel="Profil speichern"/);
  assert.match(sharedHouseholds, /accessibilityLabel=\{`\$\{h\.name\}, \$\{h\.role\}`\}/);
  assert.match(sharedHouseholds, /accessibilityState=\{\{selected:selected===h\.id\}\}/);
});

test('all raw mobile pressables carry explicit accessibility labels', () => {
  for (const source of rawPressableSources) {
    const pressables = [...source.matchAll(/<Pressable\b([^>]*)>/g)].map(match => match[1]);
    assert.ok(pressables.length > 0, 'expected at least one raw Pressable');
    for (const props of pressables) assert.match(props, /\baccessibilityLabel=/);
  }
});

test('mobile display surfaces use theme palette roles for contrast colors', () => {
  assert.match(app, /palette\.onPrimary/);
  assert.doesNotMatch(app, /color:'#[0-9A-Fa-f]{3,8}'/);
  assert.match(sharedHouseholds, /const \{palette\}=useTheme\(\);/);
  assert.match(sharedHouseholds, /borderColor:palette\.divider/);
  assert.doesNotMatch(sharedHouseholds, /borderColor:'#ddd'/);
});
