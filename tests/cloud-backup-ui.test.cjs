'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createCloudBackupUi } = require('../public-demo/cloud-backup-ui.js');

class FakeNode {
  constructor(tag = 'div') { this.tagName = tag; this.parentNode = null; this.children = []; this.listeners = {}; this.disabled = false; this.textContent = ''; this.className = ''; }
  set innerHTML(value) { this.html = value; }
  querySelector(selector) { if (!this.childrenBySelector) this.childrenBySelector = new Map(); if (!this.childrenBySelector.has(selector)) this.childrenBySelector.set(selector, new FakeNode()); return this.childrenBySelector.get(selector); }
  querySelectorAll() { if (!this.allNodes) this.allNodes = [new FakeNode('button'), new FakeNode('select'), new FakeNode('input')]; return this.allNodes; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  appendChild(child) { this.children.push(child); child.parentNode = this; return child; }
  insertBefore(child) { this.children.unshift(child); child.parentNode = this; return child; }
  insertAdjacentHTML() {}
  replaceChildren(...children) { this.children = children; }
  setAttribute() {}
}

function fakeDocument() {
  const view = new FakeNode();
  const parent = new FakeNode();
  view.parentNode = parent;
  return { view, createElement: tag => new FakeNode(tag), getElementById: id => id === 'view' ? view : null };
}

test('browser cloud-backup UI is present but inert while the feature flag is off', () => {
  const document = fakeDocument();
  let calls = 0;
  const ui = createCloudBackupUi({ document, featureEnabled: false, feature: { enabled: () => false, async createNow() { calls += 1; } } });
  assert.equal(ui.enabled, false);
  assert.equal(calls, 0);
  assert.equal(ui.panel.querySelector('[data-cloud-status]').textContent, 'Deaktiviert');
  assert.equal(ui.panel.querySelectorAll()[0].disabled, true);
});

test('browser UI exposes the requested controls and stays behind an explicit flag', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'public-demo', 'cloud-backup-ui.js'), 'utf8');
  for (const label of ['Sicherung jetzt erstellen', 'Automatische Sicherung', 'Nur über WLAN', 'Speicherverbrauch', 'Wiederherstellung vorbereiten', 'Wiederherstellungsschlüssel']) assert.match(source, new RegExp(label));
  assert.match(source, /featureEnabled === true/);
  assert.doesNotMatch(source, /actor:\s*['"]browser-user/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'public-demo', 'index.html'), 'utf8'), /cloud-backup-ui\.js/);
});
