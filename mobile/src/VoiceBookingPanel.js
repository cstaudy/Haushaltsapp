import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import { ThemeText as Text, usePanelStyles } from './ThemeProvider';
import { isExpoGoRuntime } from './expoRuntimeCapabilities.mjs';

const isExpoGo = isExpoGoRuntime(Constants.appOwnership);

export default function VoiceBookingPanel(props) {
  const styles = usePanelStyles();
  const [NativePanel, setNativePanel] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (isExpoGo) return;
    let active = true;
    import('./VoiceBookingPanelNative').then(module => {
      if (active) setNativePanel(() => module.default);
    }).catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => { active = false; };
  }, []);

  if (isExpoGo) return <View style={styles.card} accessibilityLabel="Spracheingabe in Expo Go nicht verfügbar">
    <Text style={styles.title}>Spracheingabe lokal</Text>
    <Text style={styles.note}>Diese Funktion benötigt ein eigenes iPhone-App-Build. Expo Go enthält das benötigte Spracherkennungsmodul nicht.</Text>
  </View>;
  if (NativePanel) return <NativePanel {...props} />;
  return <View style={styles.card} accessibilityLabel="Spracheingabe wird geladen">
    <Text style={styles.note}>{loadFailed ? 'Spracheingabe ist in dieser Testumgebung nicht verfügbar.' : 'Spracheingabe wird geladen …'}</Text>
  </View>;
}
