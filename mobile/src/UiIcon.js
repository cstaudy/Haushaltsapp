import React from 'react';
import { Text } from 'react-native';
import { useTheme } from './ThemeProvider';

const aliases = Object.freeze({
  '⌂': 'home', '▥': 'chart', '＋': 'plus', '◇': 'calendar', '⚷': 'grid', '≡': 'journal',
  '€': 'wallet', '◉': 'target', '▦': 'grid', '▧': 'document', '▤': 'loan', '⚙': 'settings',
  '›': 'chevron-right', '☷': 'more',
});
const glyphs = Object.freeze({
  home: '⌂', chart: '▥', plus: '＋', calendar: '▦', grid: '▦', journal: '≡', wallet: '€',
  target: '◉', document: '▧', loan: '▤', settings: '⚙', microphone: '◉', receipt: '▧',
  'chevron-right': '›', 'chevron-down': '⌄', more: '☷',
});

export default function UiIcon({ name, size = 22, color, strokeWidth = 1.8, accessibilityLabel }) {
  const { palette } = useTheme();
  const resolved = aliases[name] || name || 'grid';
  return <Text accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} allowFontScaling={false} style={{ width: size, height: size, color: color || palette.link, fontSize: size * 0.9, lineHeight: size, textAlign: 'center', textAlignVertical: 'center', includeFontPadding: false }}>{glyphs[resolved] || glyphs.grid}</Text>;
}
