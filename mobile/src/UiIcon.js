import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from './ThemeProvider';

const aliases = Object.freeze({
  '\u2302': 'home', '\u25a5': 'chart', '\uff0b': 'plus', '\u25c7': 'calendar', '\u2697': 'grid',
  '\u2261': 'journal', '\u20ac': 'wallet', '\u25c9': 'target', '\u25a6': 'grid', '\u25a7': 'document',
  '\u25a4': 'loan', '\u2699': 'settings', '\u203a': 'chevron-right',
});

const glyphs = Object.freeze({
  home: '\u2302', chart: '\u25a5', plus: '\uff0b', calendar: '\u25c7', grid: '\u25a6', journal: '\u2261',
  wallet: '\u20ac', target: '\u25c9', document: '\u25a7', loan: '\u25a4', settings: '\u2699',
  microphone: '\u25c9', receipt: '\u25a4', 'chevron-right': '\u203a',
});

export default function UiIcon({ name, size = 22, color, accessibilityLabel }) {
  const { palette } = useTheme();
  const resolved = aliases[name] || name || 'grid';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: color || palette.primary, fontSize: Math.max(14, size - 2), lineHeight: size, textAlign: 'center' }}>{glyphs[resolved] || glyphs.grid}</Text>
    </View>
  );
}
