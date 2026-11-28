import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { createHouseholdApi } from './householdApi';

export default function ProfilePanel({ cloudSession }) {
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

  if (!api) return <View style={styles.card}><Text style={styles.heading}>Persoenliches Profil</Text><Text style={styles.note}>Fuer die Profilpflege bitte zuerst eine Entwicklungsanmeldung im gemeinsamen Haushalt herstellen. Ohne Sitzung werden keine Daten uebertragen.</Text></View>;
  return <View style={styles.card}><Text style={styles.heading}>Persoenliches Profil</Text><Text style={styles.note}>Der Anzeigename ist fuer die gemeinsame Haushaltsoberflaeche bestimmt. Das Profil enthaelt keine Finanzwerte.</Text><Text style={styles.label}>Anzeigename</Text><TextInput accessibilityLabel="Anzeigename" style={styles.input} value={displayName} onChangeText={setDisplayName} placeholder="Mein Name" maxLength={80} /><Text style={styles.label}>Sprache</Text><View style={styles.row}>{[['de-DE', 'Deutsch'], ['en-US', 'English']].map(([id, label]) => <Pressable key={id} onPress={() => setLocale(id)} style={[styles.chip, locale === id && styles.selected]} accessibilityRole="button" accessibilityState={{ selected: locale === id }}><Text>{label}</Text></Pressable>)}</View><Pressable style={[styles.button, !loaded && styles.disabled]} disabled={!loaded} onPress={save}><Text style={styles.buttonText}>Profil speichern</Text></Pressable></View>;
}

const styles = StyleSheet.create({ card: { backgroundColor: '#edf5f0', padding: 16, borderRadius: 14, gap: 9 }, heading: { fontSize: 18, fontWeight: '700' }, note: { color: '#667', lineHeight: 20, fontSize: 13 }, label: { fontWeight: '600', color: '#314a3d' }, input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, fontSize: 16, backgroundColor: '#fff' }, row: { flexDirection: 'row', gap: 7 }, chip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: '#e9edeb' }, selected: { backgroundColor: '#bce8d6' }, button: { backgroundColor: '#176b51', padding: 14, borderRadius: 10, alignItems: 'center' }, disabled: { opacity: 0.5 }, buttonText: { color: '#fff', fontWeight: '700' },
});
