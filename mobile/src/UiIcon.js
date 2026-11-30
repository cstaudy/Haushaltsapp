import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from './ThemeProvider';

const aliases = Object.freeze({
  '⌂': 'home', '▥': 'chart', '＋': 'plus', '◇': 'calendar', '⚷': 'grid',
  '≡': 'journal', '€': 'wallet', '◉': 'target', '▦': 'grid', '▧': 'document',
  '▤': 'loan', '⚙': 'settings', '›': 'chevron-right',
});
const glyphs = Object.freeze({
  home: '⌂', chart: '▥', plus: '＋', calendar: '◇', grid: '▦', journal: '≡',
  wallet: '€', target: '◎', document: '▧', loan: '▤', settings: '⚙',
  microphone: '◉', receipt: '▤', 'chevron-right': '›',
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
