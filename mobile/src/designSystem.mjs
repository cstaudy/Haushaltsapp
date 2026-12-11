// Reusable product design tokens for the native and web app shell.
// The values intentionally stay platform-neutral so the same hierarchy can
// be used on Android, iOS and react-native-web.
export const APPEARANCE_OPTIONS = Object.freeze([
  Object.freeze({ id: 'system', label: 'System' }),
  Object.freeze({ id: 'light', label: 'Hell' }),
  Object.freeze({ id: 'dark', label: 'Dunkel' }),
]);

export const ACCENT_OPTIONS = Object.freeze([
  Object.freeze({ id: 'teal', label: 'Teal', value: '#176B51' }),
  Object.freeze({ id: 'blue', label: 'Blau', value: '#2463A5' }),
  Object.freeze({ id: 'violet', label: 'Violett', value: '#7057A8' }),
  Object.freeze({ id: 'coral', label: 'Koralle', value: '#B45545' }),
]);

const ACCENTS = Object.freeze({
  teal: Object.freeze({ primary: '#176B51', primaryStrong: '#0F4F3A', soft: '#D8F1E6', tint: '#EDF5F0' }),
  blue: Object.freeze({ primary: '#2463A5', primaryStrong: '#174875', soft: '#DCEBFA', tint: '#EEF5FC' }),
  violet: Object.freeze({ primary: '#7057A8', primaryStrong: '#503B7D', soft: '#EAE2FA', tint: '#F5F1FC' }),
  coral: Object.freeze({ primary: '#B45545', primaryStrong: '#82372C', soft: '#FBE1DB', tint: '#FFF3F0' }),
});

const DARK_TINTS = Object.freeze({
  teal: '#20352D',
  blue: '#1D2E42',
  violet: '#2D263F',
  coral: '#402723',
});

const DARK_LINK_COLORS = Object.freeze({
  teal: '#73D7B3',
  blue: '#83BCFF',
  violet: '#C2AEFF',
  coral: '#FFAA99',
});

const PALETTES = Object.freeze({
  light: Object.freeze({
    background: '#FFFFFF', surface: '#F4F6F5', surfaceRaised: '#FFFFFF', text: '#17343A', muted: '#5E7066',
    border: '#DDE6E1', divider: '#E7EEEA', warning: '#8A4B08', warningSurface: '#FFF3CF', danger: '#B42318', onPrimary: '#FFFFFF',
    track: '#E5EBE7', shadow: '#17343A18', ...ACCENTS.teal,
  }),
  dark: Object.freeze({
    background: '#121916', surface: '#1D2522', surfaceRaised: '#26302C', text: '#F4F7F5', muted: '#B3C3BA',
    border: '#3A4942', divider: '#34413B', warning: '#F5C06A', warningSurface: '#493914', danger: '#FF8A80', onPrimary: '#FFFFFF',
    track: '#3A4942', shadow: '#00000066', ...ACCENTS.teal,
  }),
});

export function resolvePalette(mode = 'system', systemScheme = 'light', accent = 'teal') {
  const effectiveMode = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
  const base = PALETTES[effectiveMode] || PALETTES.light;
  const accentTokens = effectiveMode === 'dark'
    ? { ...(ACCENTS[accent] || ACCENTS.teal), tint: DARK_TINTS[accent] || DARK_TINTS.teal }
    : (ACCENTS[accent] || ACCENTS.teal);
  return Object.freeze({ ...base, ...accentTokens, link: effectiveMode === 'dark' ? (DARK_LINK_COLORS[accent] || DARK_LINK_COLORS.teal) : accentTokens.primaryStrong, mode: effectiveMode, accent });
}

export function formatEuro(cents) {
  const parts = new Intl.NumberFormat('de-AT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).formatToParts(Number(cents || 0) / 100);
  const number = parts.filter(part => part.type !== 'currency').map(part => part.value).join('').replace(/\u00a0/g, '.');
  return `${number}\u00a0€`;
}
