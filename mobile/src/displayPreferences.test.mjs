import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDisplayPreferences, normalizeDisplayPreferences, saveDisplayPreferences } from './displayPreferences.mjs';

test('display preferences use localStorage-shaped storage on web', async () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  await saveDisplayPreferences({ appearanceMode: 'dark', accentKey: 'coral' }, { platform: 'web', webStorage: storage });
  assert.deepEqual(await loadDisplayPreferences({ platform: 'web', webStorage: storage }), { appearanceMode: 'dark', accentKey: 'coral' });
});

test('display preferences never require SecureStore on web', async () => {
  const prefs = await loadDisplayPreferences({ platform: 'web', webStorage: { getItem: () => null } });
  assert.deepEqual(prefs, { appearanceMode: 'system', accentKey: 'teal' });
});

test('invalid display preferences fail closed to safe defaults', () => {
  assert.deepEqual(normalizeDisplayPreferences({ appearanceMode: 'secret', accentKey: 'unknown' }), { appearanceMode: 'system', accentKey: 'teal' });
});
