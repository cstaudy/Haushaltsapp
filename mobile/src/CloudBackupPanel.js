import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { isCloudBackupEnabled } from './cloudBackupConfig.mjs';

const intervals = [[0, 'Deaktiviert'], [60, 'Stündlich'], [360, 'Alle 6 Stunden'], [1440, 'Täglich'], [10080, 'Wöchentlich']];

export default function CloudBackupPanel({ controller = null }) {
  const enabled = isCloudBackupEnabled({ production: !__DEV__ });
  const [interval, setInterval] = useState(0);
  const [wifiOnly, setWifiOnly] = useState(true);
  const [status, setStatus] = useState(enabled ? 'Bereit' : 'Deaktiviert');
  const [progress, setProgress] = useState(null);
  const [last, setLast] = useState(null);
  const [usage, setUsage] = useState(null);
  const [backups, setBackups] = useState([]);

  useEffect(() => { if (enabled && controller?.lastSuccessful) controller.lastSuccessful().then(setLast).catch(() => {}); }, [enabled, controller]);
  const unavailable = () => Alert.alert('Cloud-Sicherung', 'Cloud-Funktionen sind in diesem Build deaktiviert. Es werden keine Daten übertragen.');
  const run = async (action, success) => { if (!enabled) return unavailable(); if (!controller || typeof controller[action] !== 'function') return Alert.alert('Cloud-Sicherung', 'Die Testanbindung ist noch nicht verbunden.'); try { const result = await controller[action]({ intervalMinutes: interval, wifiOnly, onProgress: setProgress }); if (success) success(result); } catch (error) { Alert.alert('Cloud-Sicherung', error?.message || 'Cloud-Sicherung fehlgeschlagen.'); } };
  return <View style={styles.card} accessibilityLabel="Cloud-Sicherung">
    <View style={styles.row}><View style={{ flex: 1 }}><Text style={styles.eyebrow}>Privat & verschlüsselt</Text><Text style={styles.heading}>Cloud-Sicherung</Text></View><Text style={styles.badge}>{status}</Text></View>
    <Text style={styles.note}>{enabled ? 'Sicherungen werden vor der Übertragung verschlüsselt. Eine Wiederherstellung überschreibt erst nach Vorschau und Bestätigung.' : 'Cloud-Funktionen sind standardmäßig deaktiviert. Es werden keine Daten übertragen.'}</Text>
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !enabled }} style={[styles.button, !enabled && styles.disabled]} onPress={() => run('createNow', result => { setStatus('Erfolgreich'); setLast(result); setProgress(null); })}><Text style={styles.buttonText}>Cloud-Sicherung jetzt erstellen</Text></Pressable>
    {progress && <Text style={styles.note}>Upload: {progress.uploadedBytes ?? 0} / {progress.totalBytes ?? 0} Bytes</Text>}
    <Text style={styles.label}>Automatische Sicherungen</Text><View style={styles.chips}>{intervals.map(([value, label]) => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: interval === value, disabled: !enabled }} onPress={() => { setInterval(value); run('configureSchedule', () => setStatus(value ? 'Geplant' : 'Deaktiviert')); }} style={[styles.chip, interval === value && styles.selected, !enabled && styles.disabled]}><Text>{label}</Text></Pressable>)}</View>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: wifiOnly, disabled: !enabled }} onPress={() => setWifiOnly(value => !value)}><Text style={styles.note}>{wifiOnly ? '☑' : '☐'} Nur über WLAN sichern</Text></Pressable>
    <Text style={styles.note}>Letzte erfolgreiche Sicherung: {last?.completedAt || 'noch keine'}</Text><Text style={styles.note}>Speicherverbrauch: {usage ? `${usage.bytes} Bytes` : 'nicht verfügbar'}</Text>
    <View style={styles.row}><Pressable style={styles.secondary} onPress={() => run('list', setBackups)}><Text>Sicherungen anzeigen</Text></Pressable><Pressable style={styles.secondary} onPress={() => run('storageUsage', setUsage)}><Text>Speicher prüfen</Text></Pressable></View>
    {backups.map(item => <Text style={styles.note} key={item.id}>{item.state} · {item.bytes ?? '?'} Bytes</Text>)}
    <View style={styles.row}><Pressable style={styles.secondary} onPress={() => run('setupRecoveryKey', () => setStatus('Schlüssel eingerichtet'))}><Text>Schlüssel einrichten</Text></Pressable><Pressable style={styles.secondary} onPress={() => run('verifyRecoveryKey', result => Alert.alert('Schlüsselprüfung', result ? 'Schlüssel ist gültig.' : 'Schlüssel konnte nicht bestätigt werden.'))}><Text>Schlüssel prüfen</Text></Pressable></View>
    <Pressable style={styles.secondary} onPress={() => run('prepareRestore', preview => Alert.alert('Wiederherstellungsvorschau', `${Object.values(preview?.counts || {}).reduce((sum, value) => sum + value, 0)} Datensätze. Eine ausdrückliche Bestätigung ist noch erforderlich.`))}><Text>Wiederherstellung vorbereiten</Text></Pressable>
  </View>;
}

const styles = { card: { backgroundColor: '#f4f6f5', padding: 16, borderRadius: 12, gap: 9 }, row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }, eyebrow: { color: '#176b51', fontSize: 12, fontWeight: '700' }, heading: { fontSize: 19, fontWeight: '700' }, badge: { color: '#176b51', fontWeight: '700' }, note: { color: '#667', lineHeight: 21, fontSize: 13 }, label: { fontWeight: '700', fontSize: 14 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: '#fff' }, selected: { backgroundColor: '#bce8d6' }, button: { backgroundColor: '#176b51', padding: 15, borderRadius: 12, alignItems: 'center' }, buttonText: { color: '#fff', fontWeight: '700' }, secondary: { backgroundColor: '#fff', borderRadius: 10, padding: 11 }, disabled: { opacity: 0.5 } };
