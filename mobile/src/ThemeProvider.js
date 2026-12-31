import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, Text as NativeText, useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { loadDisplayPreferences, saveDisplayPreferences } from './displayPreferences.mjs';
import { resolvePalette } from './designSystem.mjs';

const ThemeContext = createContext(null);

const styleDefinitions = {
  root: { flex: 1 }, scroll: { flex: 1 }, container: { padding: 16, gap: 10, paddingBottom: 28 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, paddingHorizontal: 5, paddingTop: 8, paddingBottom: 8 },
  desktopTabBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 196, flexDirection: 'column', justifyContent: 'flex-start', borderTopWidth: 0, borderRightWidth: 1, paddingHorizontal: 14, paddingTop: 28, paddingBottom: 24, gap: 10 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 54, borderRadius: 12, gap: 2 },
  desktopTab: { flex: 0, width: '100%', minHeight: 64, alignItems: 'flex-start', flexDirection: 'row', paddingHorizontal: 14, gap: 10 },
  tabSelected: {}, tabIcon: { fontSize: 22 }, tabLabel: { fontSize: 11, fontWeight: '600', flexShrink: 1, textAlign: 'center' }, tabTextSelected: {},
  title: { fontSize: 24, fontWeight: '700', marginTop: 0 }, heading: { fontSize: 18, fontWeight: '700', marginTop: 8 }, desktopScroll: { marginLeft: 196 }, desktopContainer: { paddingTop: 32, paddingHorizontal: 32 },
  balance: { fontSize: 32, fontWeight: '700', marginTop: 8 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { paddingHorizontal: 11, paddingVertical: 9, minHeight: 44, justifyContent: 'center', borderRadius: 10, borderWidth: 1 }, active: {}, chipText: { fontSize: 13 }, activeText: {},
  input: { borderWidth: 1, borderRadius: 10, padding: 13, fontSize: 16 }, button: { padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { flexShrink: 1, textAlign: 'center' }, link: { paddingVertical: 12, minHeight: 44, justifyContent: 'center', flexShrink: 1 }, note: { lineHeight: 21, fontSize: 13, flexShrink: 1 }, card: { padding: 16, borderRadius: 12, gap: 7 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 9, borderBottomWidth: 1, minWidth: 0 }, lineName: { flex: 1, minWidth: 0, flexShrink: 1 }, strong: { fontWeight: '700', flexShrink: 1 },
  hero: { borderRadius: 18, padding: 18, gap: 7 }, heroEyebrow: { fontSize: 13, fontWeight: '600', flexShrink: 1 }, heroAmount: { fontSize: 32, fontWeight: '800', flexShrink: 1 }, heroNote: { fontSize: 12, flexShrink: 1 }, heroLink: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingVertical: 8 }, heroLinkText: { fontWeight: '700', flexShrink: 1 }, disclosureLinkText: { fontWeight: '700', flexShrink: 1 },
  infoCard: { padding: 16, borderRadius: 14, gap: 9 }, summaryRow: { flexDirection: 'row', gap: 10, minWidth: 0 }, summaryTile: { flex: 1, minWidth: 0, padding: 14, borderRadius: 14, gap: 9 }, tileLabel: { fontSize: 12, flexShrink: 1 }, tileAmount: { fontSize: 20, fontWeight: '700', flexShrink: 1, minWidth: 0, textAlign: 'right' }, summaryAmount: { fontSize: 18, fontWeight: '700', flexShrink: 1, minWidth: 0, textAlign: 'right' },
  categoryRow: { gap: 4, marginBottom: 8 }, progressTrack: { height: 7, borderRadius: 6, overflow: 'hidden' }, progressFill: { height: 7, borderRadius: 6 },
  menuCard: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 16, borderRadius: 14, minHeight: 78, minWidth: 0 }, menuSymbol: { fontSize: 25, width: 30, textAlign: 'center' }, menuChevron: { fontSize: 27 }, fieldLabel: { fontWeight: '600', fontSize: 14, flexShrink: 1 },
  scopeSwitch: { padding: 12, borderRadius: 14 }, scopeChoice: { paddingHorizontal: 12, paddingVertical: 10, minHeight: 44, justifyContent: 'center', borderRadius: 10, borderWidth: 1 }, scopeSelected: {}, scopeChoiceText: { fontWeight: '700' }, scopeChoiceSelectedText: {},
  colorChoice: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, borderWidth: 2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 }, colorDot: { width: 14, height: 14, borderRadius: 7 }, colorChoiceText: { fontWeight: '700' },
  startupError: { margin: 20, padding: 18, borderRadius: 14, gap: 10 }, startupErrorTitle: { fontSize: 19, fontWeight: '700' },
};

export function createStyles(p) {
  const themed = {
    root: { backgroundColor: p.background }, tabBar: { backgroundColor: p.surfaceRaised, borderTopColor: p.divider }, desktopTabBar: { borderRightColor: p.divider }, tabSelected: { backgroundColor: p.soft }, tabIcon: { color: p.muted }, tabLabel: { color: p.muted }, tabTextSelected: { color: p.link },
  title: { color: p.text }, heading: { color: p.text }, balance: { color: p.text }, chip: { backgroundColor: p.surfaceRaised, borderColor: p.border }, active: { backgroundColor: p.primary, borderColor: p.primary }, chipText: { color: p.text }, activeText: { color: p.onPrimary }, input: { backgroundColor: p.surfaceRaised, borderColor: p.border, color: p.text }, button: { backgroundColor: p.primary }, buttonText: { color: p.onPrimary }, link: { color: p.link }, note: { color: p.muted }, card: { backgroundColor: p.surface }, line: { borderColor: p.divider }, strong: { color: p.text }, hero: { backgroundColor: p.primary }, heroEyebrow: { color: p.onPrimary }, heroAmount: { color: p.onPrimary }, heroNote: { color: p.onPrimary }, heroLinkText: { color: p.onPrimary }, disclosureLinkText: { color: p.link }, infoCard: { backgroundColor: p.tint }, summaryTile: { backgroundColor: p.surface }, tileLabel: { color: p.muted }, tileAmount: { color: p.text }, summaryAmount: { color: p.text }, progressTrack: { backgroundColor: p.track }, progressFill: { backgroundColor: p.primary }, menuCard: { backgroundColor: p.surface }, menuSymbol: { color: p.link }, menuChevron: { color: p.muted }, fieldLabel: { color: p.text }, scopeSwitch: { backgroundColor: p.tint }, scopeChoice: { borderColor: p.border, backgroundColor: p.surfaceRaised }, scopeSelected: { backgroundColor: p.tint, borderColor: p.primary }, scopeChoiceText: { color: p.text }, scopeChoiceSelectedText: { color: p.onPrimary }, colorChoiceText: { color: p.text }, startupError: { backgroundColor: p.warningSurface }, startupErrorTitle: { color: p.text },
  };
  return Object.fromEntries(Object.keys(styleDefinitions).map(key => [key, { ...styleDefinitions[key], ...(themed[key] || {}) }]));
}

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme() || 'light';
  const [preferences, setPreferences] = useState({ appearanceMode: 'system', accentKey: 'teal' });
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { loadDisplayPreferences({ platform: Platform.OS, secureStore: SecureStore, webStorage: globalThis?.localStorage }).then(value => { setPreferences(value); setHydrated(true); }); }, []);
  useEffect(() => { if (hydrated) saveDisplayPreferences(preferences, { platform: Platform.OS, secureStore: SecureStore, webStorage: globalThis?.localStorage }); }, [hydrated, preferences]);
  const palette = useMemo(() => resolvePalette(preferences.appearanceMode, systemScheme, preferences.accentKey), [preferences, systemScheme]);
  const value = useMemo(() => ({ palette, appearanceMode: preferences.appearanceMode, accentKey: preferences.accentKey, setAppearanceMode: value => setPreferences(current => ({ ...current, appearanceMode: value })), setAccentKey: value => setPreferences(current => ({ ...current, accentKey: value })) }), [palette, preferences]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('ThemeProvider fehlt');
  return value;
}

export function useStyles({ desktop = false } = {}) {
  const { palette } = useTheme();
  return useMemo(() => {
    const styles = createStyles(palette);
    if (!desktop) return styles;
    return {
      ...styles,
      scroll: { ...styles.scroll, marginLeft: 196 },
      container: { ...styles.container, paddingTop: 32, paddingHorizontal: 32 },
      tabBar: { ...styles.tabBar, ...styles.desktopTabBar },
      tab: { ...styles.tab, ...styles.desktopTab },
    };
  }, [desktop, palette]);
}

export function usePanelStyles() {
  const { palette } = useTheme();
  return useMemo(() => ({
    root: { flex: 1, backgroundColor: palette.background, gap: 13 },
    card: { backgroundColor: palette.surface, padding: 16, borderRadius: 14, gap: 9 },
    info: { backgroundColor: palette.tint, padding: 14, borderRadius: 12, gap: 8 },
    input: { backgroundColor: palette.surfaceRaised, borderWidth: 1, borderColor: palette.border, color: palette.text, borderRadius: 10, padding: 12, fontSize: 16 },
    button: { backgroundColor: palette.primary, padding: 14, borderRadius: 12, marginVertical: 6, alignItems: 'center' },
    buttonText: { color: palette.onPrimary, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
    secondary: { backgroundColor: palette.surfaceRaised, borderColor: palette.border, borderWidth: 1, borderRadius: 10, padding: 11, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    danger: { backgroundColor: palette.danger, padding: 11, borderRadius: 10, marginVertical: 5 },
    disabled: { opacity: 0.5 },
    note: { color: palette.muted, fontSize: 13, lineHeight: 20, flexShrink: 1 },
    title: { color: palette.text, fontSize: 19, fontWeight: '700', marginTop: 12, flexShrink: 1 },
    heading: { color: palette.text, fontSize: 19, fontWeight: '700', marginTop: 12, flexShrink: 1 },
    headingSmall: { color: palette.text, fontSize: 16, fontWeight: '700', marginTop: 10 },
    strong: { color: palette.text, fontWeight: '700' },
    label: { color: palette.text, fontWeight: '600', fontSize: 14, flexShrink: 1 },
    eyebrow: { color: palette.link, fontSize: 12, fontWeight: '700' },
    badge: { color: palette.link, fontWeight: '700' },
    row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
    chip: { backgroundColor: palette.surfaceRaised, borderColor: palette.border, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 9, minHeight: 44, justifyContent: 'center', borderRadius: 10 },
    selected: { backgroundColor: palette.primary, borderColor: palette.primary }, selectedText: { color: palette.onPrimary },
    field: { flex: 1, gap: 4, minWidth: 0 },
    flex: { flex: 1 },
    link: { color: palette.link, paddingVertical: 8, flexShrink: 1 },
    warning: { backgroundColor: palette.warningSurface, color: palette.warning, borderRadius: 12, padding: 12, fontWeight: '600', flexShrink: 1 },
  }), [palette]);
}

const repairMojibake = value => typeof value === 'string' ? value.replaceAll('Â·', '·').replaceAll('Ã¤', 'ä').replaceAll('Ã¶', 'ö').replaceAll('Ã¼', 'ü').replaceAll('Ã„', 'Ä').replaceAll('Ã–', 'Ö').replaceAll('Ãœ', 'Ü').replaceAll('ÃŸ', 'ß').replaceAll('â‚¬', '€').replaceAll('â€º', '›').replaceAll('â€“', '–') : value;

export function ThemeText({ style, children, ...props }) {
  const { palette } = useTheme();
  return <NativeText {...props} style={[{ color: palette.text }, style]}>{typeof children === 'string' ? repairMojibake(children) : children}</NativeText>;
}
