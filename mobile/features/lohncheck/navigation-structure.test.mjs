import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('./App.jsx', import.meta.url), 'utf8');

test('LohnCheck keeps salary forecasts grouped and the saved comparison in one place', () => {
  const salaryTab = source.match(/\{tab==='Gehalt'&&([\s\S]*?)\n \{tab==='KV'/)?.[1];
  assert.ok(salaryTab, 'salary tab exists');
  assert.match(salaryTab, /<Disclosure title="Prognosen und Gehaltsverlauf">/);
  assert.match(salaryTab, /<Disclosure title="Netto-Modell \(unverbindlich\)">/);
  assert.doesNotMatch(salaryTab, /<SavedForecast\b/);
  assert.equal((source.match(/<SavedForecast\b/g) ?? []).length, 1, 'saved comparison has one management surface');
});

test('less frequent collective-agreement checks are grouped behind an accessible disclosure', () => {
  const kvTab = source.match(/\{tab==='KV'&&([\s\S]*?)\n \{tab==='Prüfung'/)?.[1];
  assert.ok(kvTab, 'collective-agreement tab exists');
  assert.match(kvTab, /<KvCheck\b/);
  assert.match(kvTab, /<Disclosure title="Weitere Lohn- und Zulagenprüfungen">/);
  for (const component of ['KvAdvance', 'IstRaiseCheck', 'NightCheck', 'DetailedShiftCheck', 'OvertimeCheck', 'TariffCheck']) {
    assert.match(kvTab, new RegExp(`<${component}\\b`), `${component} remains available`);
  }
  assert.match(source, /accessibilityRole="button" accessibilityState=\{\{expanded\}\}/);
});
