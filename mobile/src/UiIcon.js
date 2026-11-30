import React from 'react';
import { Circle, Path, Rect, Svg } from 'react-native-svg';
import { useTheme } from './ThemeProvider';

const aliases = Object.freeze({
  '\u2302': 'home', '\u25a5': 'chart', '\uff0b': 'plus', '\u25c7': 'calendar', '\u2697': 'grid',
  '\u2261': 'journal', '\u20ac': 'wallet', '\u25c9': 'target', '\u25a6': 'grid', '\u25a7': 'document',
  '\u25a4': 'loan', '\u2699': 'settings', '\u203a': 'chevron-right',
});
const paths = {
  home: <Path d="M3 11.5 12 4l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  chart: <><Path d="M4 19V5M4 19h17" /><Path d="m7 15 3-4 3 2 5-7" /></>,
  plus: <Path d="M12 5v14M5 12h14" />,
  calendar: <><Rect x="3" y="5" width="18" height="16" rx="2" /><Path d="M16 3v4M8 3v4M3 10h18" /></>,
  grid: <><Rect x="4" y="4" width="6" height="6" rx="1" /><Rect x="14" y="4" width="6" height="6" rx="1" /><Rect x="4" y="14" width="6" height="6" rx="1" /><Rect x="14" y="14" width="6" height="6" rx="1" /></>,
  journal: <><Path d="M6 4h13M6 10h13M6 16h13M3 4h.01M3 10h.01M3 16h.01" /></>,
  wallet: <><Path d="M4 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3h13" /><Path d="M16 13h5" /><Circle cx="16" cy="13" r=".7" fill="currentColor" stroke="none" /></>,
  target: <><Circle cx="12" cy="12" r="8" /><Circle cx="12" cy="12" r="4" /><Path d="m17 7 4-4M21 3h-4M21 3v4" /></>,
  document: <><Path d="M6 3h8l4 4v14H6z" /><Path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  loan: <><Path d="M4 6h16v13H4zM8 3v6M16 3v6M7 13h10M7 17h6" /></>,
  settings: <><Path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1-2.1" /><Circle cx="12" cy="12" r="4" /></>,
  microphone: <><Rect x="8" y="3" width="8" height="12" rx="4" /><Path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" /></>,
  receipt: <><Path d="M5 3h14v18l-3-2-4 2-4-2-3 2z" /><Path d="M8 8h8M8 12h8M8 16h5" /></>,
  'chevron-right': <Path d="m9 5 7 7-7 7" />,
};

export default function UiIcon({ name, size = 22, color, strokeWidth = 1.8, accessibilityLabel }) {
  const { palette } = useTheme();
  const resolved = aliases[name] || name || 'grid';
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color || palette.primary} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>{paths[resolved] || paths.grid}</Svg>;
}
