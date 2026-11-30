// Non-secret display preferences use a platform-appropriate store.
// Native uses SecureStore only where it is supported; web uses localStorage.
const DEFAULTS = Object.freeze({ appearanceMode: 'system', accentKey: 'teal' });

function validMode(value) {
  return ['system', 'light', 'dark'].includes(value);
}

function validAccent(value) {
  return ['teal', 'blue', 'violet', 'coral'].includes(value);
}

export function normalizeDisplayPreferences(value = {}) {
  return Object.freeze({
    appearanceMode: validMode(value.appearanceMode) ? value.appearanceMode : DEFAULTS.appearanceMode,
    accentKey: validAccent(value.accentKey) ? value.accentKey : DEFAULTS.accentKey,
  });
}

export async function loadDisplayPreferences({ platform = 'web', secureStore = null, webStorage = null } = {}) {
  try {
    if (platform === 'web') {
      const raw = webStorage?.getItem?.('haushaltsapp_display_preferences_v1');
      return normalizeDisplayPreferences(raw ? JSON.parse(raw) : DEFAULTS);
    }
    if (!secureStore?.getItemAsync) return normalizeDisplayPreferences(DEFAULTS);
    const [appearanceMode, accentKey] = await Promise.all([
      secureStore.getItemAsync('haushaltsapp_appearance_mode_v1'),
      secureStore.getItemAsync('haushaltsapp_accent_v1'),
    ]);
    return normalizeDisplayPreferences({ appearanceMode, accentKey });
  } catch {
    return normalizeDisplayPreferences(DEFAULTS);
  }
}

export async function saveDisplayPreferences(value, { platform = 'web', secureStore = null, webStorage = null } = {}) {
  const normalized = normalizeDisplayPreferences(value);
  try {
    if (platform === 'web') {
      webStorage?.setItem?.('haushaltsapp_display_preferences_v1', JSON.stringify(normalized));
    } else if (secureStore?.setItemAsync) {
      await Promise.all([
        secureStore.setItemAsync('haushaltsapp_appearance_mode_v1', normalized.appearanceMode),
        secureStore.setItemAsync('haushaltsapp_accent_v1', normalized.accentKey),
      ]);
    }
  } catch {
    // Preferences are optional and never block the financial database.
  }
  return normalized;
}
