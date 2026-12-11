import React from 'react';
import { Text } from 'react-native';
import { useTheme } from './ThemeProvider';

const aliases = Object.freeze({ '⌂': 'home', '▥': 'chart', '＋': 'plus', '◇': 'calendar', '⚷': 'grid', '≡': 'journal', '€': 'wallet', '◉': 'target', '▦': 'grid', '▧': 'document', '▤': 'loan', '⚙': 'settings', '›': 'chevron-right' });
const glyphs = Object.freeze({
  home: '⌂', chart: '▥', plus: '＋', calendar: '◇', grid: '▦', journal: '≡',
  wallet: '€', target: '◉', document: '▧', loan: '▤', settings: '⚙',
  microphone: '♩', receipt: '▤', 'chevron-right': '›',
});

export default function UiIcon({ name, size = 22, color, accessibilityLabel }) {
  const { palette } = useTheme();
  const resolved = aliases[name] || name || 'grid';
  return <Text
    accessible={Boolean(accessibilityLabel)}
    accessibilityRole={accessibilityLabel ? 'image' : undefined}
    accessibilityLabel={accessibilityLabel}
    allowFontScaling={false}
    style={{ color: color || palette.link, fontSize: size, lineHeight: size * 1.15, width: size, height: size * 1.15, textAlign: 'center', textAlignVertical: 'center', includeFontPadding: false }}
  >{glyphs[resolved] || glyphs.grid}</Text>;
}
