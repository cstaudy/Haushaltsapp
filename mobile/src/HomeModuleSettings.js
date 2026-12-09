import React, { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { ThemeText, usePanelStyles, useStyles } from './ThemeProvider';
import { HOME_MODULES } from './homeModuleLayout.mjs';

export default function HomeModuleSettings({ order, enabled, onToggle, onMove, onDrop, onReset }) {
  const styles = { ...useStyles(), ...usePanelStyles() };
  const [draggedKey, setDraggedKey] = useState(null);
  const modules = order.map(key => HOME_MODULES.find(module => module.key === key)).filter(Boolean);
  return <View style={styles.card} accessibilityLabel="Startseite anpassen">
    <ThemeText style={styles.heading}>Startseite anpassen</ThemeText>
    <ThemeText style={styles.note}>Blende Module aus oder ändere ihre Reihenfolge. Diese Einstellung verändert keine Buchungen, Kontostände oder Berechnungen.</ThemeText>
    {modules.map((module, index) => {
      const isEnabled = enabled[module.key] ?? module.defaultEnabled;
      const dragProps = Platform.OS === 'web' ? {
        draggable: true,
        onDragStart: () => setDraggedKey(module.key),
        onDragOver: event => event.preventDefault?.(),
        onDrop: () => { if (draggedKey) onDrop(draggedKey, module.key); setDraggedKey(null); },
      } : {};
      return <View key={module.key} testID={`home-module-${module.key}`} style={styles.menuCard} {...dragProps}>
        <View style={styles.flex}>
          <ThemeText style={styles.strong}>{module.label}</ThemeText>
          <ThemeText style={styles.note}>{module.description}</ThemeText>
        </View>
        <View style={styles.row}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${module.label} nach oben`} accessibilityState={{ disabled: index === 0 }} disabled={index === 0} testID={`home-module-${module.key}-up`} onPress={() => onMove(module.key, 'up')} style={[styles.secondary, index === 0 && styles.disabled]}><ThemeText>↑</ThemeText></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`${module.label} nach unten`} accessibilityState={{ disabled: index === modules.length - 1 }} disabled={index === modules.length - 1} testID={`home-module-${module.key}-down`} onPress={() => onMove(module.key, 'down')} style={[styles.secondary, index === modules.length - 1 && styles.disabled]}><ThemeText>↓</ThemeText></Pressable>
          <Pressable accessibilityRole="switch" accessibilityLabel={`${module.label} ${isEnabled ? 'ausblenden' : 'einblenden'}`} accessibilityState={{ checked: isEnabled }} testID={`home-module-${module.key}-toggle`} onPress={() => onToggle(module.key)} style={[styles.scopeChoice, isEnabled && styles.scopeSelected]}><ThemeText style={[styles.scopeChoiceText,isEnabled&&styles.scopeChoiceSelectedText]}>{isEnabled ? 'An' : 'Aus'}</ThemeText></Pressable>
        </View>
      </View>;
    })}
    <Pressable accessibilityRole="button" accessibilityLabel="Startseitenansicht zurücksetzen" testID="home-modules-reset" onPress={onReset} style={styles.secondary}><ThemeText style={styles.strong}>Standardansicht wiederherstellen</ThemeText></Pressable>
    {Platform.OS === 'web' && <ThemeText style={styles.note}>Am Desktop kannst du ein Modul zusätzlich mit der Maus auf eine andere Position ziehen. Die Auf-/Ab-Schaltflächen bleiben für Tastatur und Touch verfügbar.</ThemeText>}
  </View>;
}
