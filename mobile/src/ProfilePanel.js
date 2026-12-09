import React, { useEffect, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { createHouseholdApi } from './householdApi';
import { ThemeText as Text, usePanelStyles } from './ThemeProvider';

export default function ProfilePanel({ cloudSession }) {
  const styles = usePanelStyles();
  const [displayName, setDisplayName] = useState('');
  const [locale, setLocale] = useState('de-DE');
  const [loaded, setLoaded] = useState(false);
  const baseUrl = process.env.EXPO_PUBLIC_API_URL || '';
  const api = cloudSession && baseUrl ? createHouseholdApi(baseUrl, async () => cloudSession.token) : null;

  useEffect(() => {
    let active = true;
    if (!api) { setLoaded(false); return () => { active = false; }; }
    api.getProfile().then(profile => { if (active) { setDisplayName(profile.display_name || ''); setLocale(profile.locale || 'de-DE'); setLoaded(true); } }).catch(error => Alert.alert('Profil', error.message || 'Profil konnte nicht geladen werden.'));
    return () => { active = false; };
  }, [cloudSession?.token, baseUrl]);

  async function save() {
    if (!api) return;
    try { await api.updateProfile({ display_name: displayName, locale }); Alert.alert('Profil', 'Profil gespeichert.'); } catch (error) { Alert.alert('Profil', error.message || 'Profil konnte nicht gespeichert werden.'); }
}
  if (!api) return <View style={styles.card}><Text style={styles.heading}>Persönliches Profil</Text><Text style={styles.note}>Für die Profilpflege bitte zuerst eine Entwicklungsanmeldung im gemeinsamen Haushalt herstellen. Ohne Sitzung werden keine Daten übertragen.</Text></View>;
  return <View style={styles.card}><Text style={styles.heading}>Persönliches Profil</Text><Text style={styles.note}>Der Anzeigename ist für die gemeinsame Haushaltsoberfläche bestimmt. Das Profil enthält keine Finanzwerte.</Text><Text style={styles.label}>Anzeigename</Text><TextInput accessibilityLabel="Anzeigename" style={styles.input} value={displayName} onChangeText={setDisplayName} placeholder="Mein Name" maxLength={80} /><Text style={styles.label}>Sprache</Text><View style={styles.row}>{[['de-DE', 'Deutsch'], ['en-US', 'English']].map(([id, label]) => <Pressable key={id} accessibilityLabel={label} onPress={() => setLocale(id)} style={[styles.chip, locale === id && styles.selected]} accessibilityRole="button" accessibilityState={{ selected: locale === id }}><Text style={locale === id ? styles.selectedText : undefined}>{label}</Text></Pressable>)}</View><Pressable accessibilityLabel="Profil speichern" style={[styles.button, !loaded && styles.disabled]} disabled={!loaded} onPress={save}><Text style={styles.buttonText}>Profil speichern</Text></Pressable></View>;
}
