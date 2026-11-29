import React, { useEffect, useState } from 'react';
import { Alert, Pressable as NativePressable, Text, TextInput as NativeTextInput, View } from 'react-native';
import { isCloudBackupEnabled } from './cloudBackupConfig.mjs';

const stableId = value => String(value || 'action').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'action';
const childLabel = children => { const first = Array.isArray(children) ? children[0] : children; const value = first?.props?.children; return typeof value === 'string' ? value : 'action'; };
const Pressable = ({ testID, accessibilityLabel, children, ...props }) => <NativePressable {...props} testID={testID || `cloud-action-${stableId(accessibilityLabel || childLabel(children))}`} accessibilityRole={props.accessibilityRole || 'button'} accessibilityLabel={accessibilityLabel || childLabel(children)}>{children}</NativePressable>;
const TextInput = ({ testID, accessibilityLabel, placeholder, ...props }) => <NativeTextInput {...props} testID={testID || `cloud-input-${stableId(accessibilityLabel || placeholder)}`} accessibilityLabel={accessibilityLabel || placeholder} />;

const intervals = [[0, 'Deaktiviert'], [60, 'Stündlich'], [360, 'Alle 6 Stunden'], [1440, 'Täglich'], [10080, 'Wöchentlich']];

export default function CloudBackupPanel({ controller = null, testRecoveryKeyProvider = null, testRecoveryKeySetter = null, testFixtureSeeder = null, onRestoreCompleted = null }) {
  const enabled = isCloudBackupEnabled({ production: !__DEV__ });
  const testHandoffEnabled = enabled && typeof __DEV__ !== 'undefined' && __DEV__ && typeof testRecoveryKeyProvider === 'function' && typeof testRecoveryKeySetter === 'function';
  const testFixtureEnabled = enabled && typeof __DEV__ !== 'undefined' && __DEV__ && typeof testFixtureSeeder === 'function';
  const [interval, setInterval] = useState(0);
  const [wifiOnly, setWifiOnly] = useState(true);
  const [status, setStatus] = useState(enabled ? 'Bereit' : 'Deaktiviert');
  const [progress, setProgress] = useState(null);
  const [last, setLast] = useState(null);
  const [usage, setUsage] = useState(null);
  const [backups, setBackups] = useState([]);
  const [recoveryKey, setRecoveryKey] = useState('');
  const [restorePreview, setRestorePreview] = useState(null);

  useEffect(() => {
    if (!enabled || !controller) return;
    controller.lastSuccessful?.().then(setLast).catch(() => {});
    controller.getSchedule?.().then(value => { setInterval(Number(value?.intervalMinutes) || 0); setWifiOnly(value?.wifiOnly !== false); }).catch(() => {});
  }, [enabled, controller]);
  useEffect(() => {
    if (status !== 'Wiederhergestellt' || typeof onRestoreCompleted !== 'function') return;
    Promise.resolve(onRestoreCompleted()).catch(() => {});
  }, [status, onRestoreCompleted]);
  const unavailable = () => Alert.alert('Cloud-Sicherung', 'Cloud-Funktionen sind in diesem Build deaktiviert. Es werden keine Daten übertragen.');
  const run = async (action, args = {}, success) => {
    if (!enabled) return unavailable();
    if (!controller || typeof controller[action] !== 'function') return Alert.alert('Cloud-Sicherung', 'Die authentifizierte Testanbindung ist noch nicht verfügbar.');
    try { const result = await controller[action](args); if (success) await success(result); }
    catch (error) { const message = typeof error?.message === 'string' && error.message ? error.message : String(error || 'Cloud-Sicherung fehlgeschlagen.'); Alert.alert('Cloud-Sicherung', message); }
  };
  const importSyntheticTestRecoveryKey = async () => {
    if (!testHandoffEnabled || !controller || typeof controller.verifyRecoveryKey !== 'function') return;
    try {
      const key = await testRecoveryKeyProvider();
      await testRecoveryKeySetter(key);
      const verified = await controller.verifyRecoveryKey({ recoveryKey: key });
      if (verified !== true) throw new Error('Synthetischer Wiederherstellungsschlüssel konnte nicht bestätigt werden.');
      setStatus('Testschlüssel übernommen');
      setRecoveryKey('');
      Alert.alert('Testschlüssel übernommen', 'Der synthetische Schlüssel wurde nur für diesen isolierten Entwicklungstest geschützt hinterlegt.');
    } catch (error) {
      const message = typeof error?.message === 'string' && error.message ? error.message : String(error || 'Synthetischer Schlüssel konnte nicht übernommen werden.');
      Alert.alert('Cloud-Sicherung', message);
    }
  };
  const prepareSyntheticTestFixture = async () => {
    if (!testFixtureEnabled) return;
    try {
      const result = await testFixtureSeeder();
      Alert.alert('Testdaten vorbereitet', `${result?.fileCount || 0} synthetische Dateien mit ${result?.byteCount || 0} Bytes wurden nur für den isolierten Entwicklungstest vorbereitet.`);
    } catch (error) {
      const message = typeof error?.message === 'string' && error.message ? error.message : String(error || 'Synthetische Testdaten konnten nicht vorbereitet werden.');
      Alert.alert('Cloud-Sicherung', message);
    }
  };
  return <View style={styles.card} accessibilityLabel="Cloud-Sicherung">
    <View style={styles.row}><View style={{ flex: 1 }}><Text style={styles.eyebrow}>Privat & verschlüsselt</Text><Text style={styles.heading}>Cloud-Sicherung</Text></View><Text style={styles.badge}>{status}</Text></View>
    <Text style={styles.note}>{enabled ? 'Sicherungen werden vor der Übertragung verschlüsselt. Eine Wiederherstellung überschreibt erst nach Vorschau und Bestätigung.' : 'Cloud-Funktionen sind standardmäßig deaktiviert. Es werden keine Daten übertragen.'}</Text>
    <Pressable disabled={!enabled} accessibilityRole="button" accessibilityState={{ disabled: !enabled }} style={[styles.button, !enabled && styles.disabled]} onPress={() => run('createNow', { intervalMinutes: interval, wifiOnly, onProgress: setProgress }, result => { setStatus('Erfolgreich'); setLast(result); setProgress(null); })}><Text style={styles.buttonText}>Cloud-Sicherung jetzt erstellen</Text></Pressable>
    {progress && <Text style={styles.note}>Upload: {progress.uploadedBytes ?? 0} / {progress.totalBytes ?? 0} Bytes</Text>}
    <Text style={styles.label}>Automatische Sicherungen</Text><View style={styles.chips}>{intervals.map(([value, label]) => <Pressable disabled={!enabled} key={value} accessibilityRole="button" accessibilityState={{ selected: interval === value, disabled: !enabled }} onPress={() => { setInterval(value); run('configureSchedule', { intervalMinutes: value, wifiOnly }, () => setStatus(value ? 'Geplant' : 'Deaktiviert')); }} style={[styles.chip, interval === value && styles.selected, !enabled && styles.disabled]}><Text>{label}</Text></Pressable>)}</View>
    <Pressable disabled={!enabled} accessibilityRole="checkbox" accessibilityState={{ checked: wifiOnly, disabled: !enabled }} onPress={() => setWifiOnly(value => !value)}><Text style={styles.note}>{wifiOnly ? '☑' : '☐'} Nur über WLAN sichern</Text></Pressable>
    <Text style={styles.note}>Letzte erfolgreiche Sicherung: {last?.completedAt || 'noch keine'}</Text><Text style={styles.note}>Speicherverbrauch: {usage ? `${usage.bytes} Bytes` : 'nicht verfügbar'}</Text>
    <View style={styles.row}><Pressable disabled={!enabled} style={[styles.secondary, !enabled && styles.disabled]} onPress={() => run('list', {}, setBackups)}><Text>Sicherungen anzeigen</Text></Pressable><Pressable disabled={!enabled} style={[styles.secondary, !enabled && styles.disabled]} onPress={() => run('storageUsage', {}, setUsage)}><Text>Speicher prüfen</Text></Pressable></View>
    {backups.map(item => <Text style={styles.note} key={item.id}>{item.state} · {item.bytes ?? item.expectedBytes ?? '?'} Bytes</Text>)}
    <View style={styles.card}><Text style={styles.label}>Wiederherstellungsschlüssel</Text><TextInput style={styles.input} value={recoveryKey} onChangeText={setRecoveryKey} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="Nach Gerätewechsel eingeben"/><View style={styles.row}><Pressable disabled={!enabled} style={[styles.secondary, !enabled && styles.disabled]} onPress={() => run('setupRecoveryKey', {}, result => { setRecoveryKey(result.recoveryKey); setStatus('Schlüssel eingerichtet'); Alert.alert('Schlüssel eingerichtet', `Sichere diesen Schlüssel außerhalb dieses Geräts. Er wird nicht protokolliert.\n\n${result.recoveryKey}`); })}><Text>Schlüssel einrichten</Text></Pressable><Pressable disabled={!enabled} style={[styles.secondary, !enabled && styles.disabled]} onPress={() => run('verifyRecoveryKey', { recoveryKey: recoveryKey || undefined }, result => Alert.alert('Schlüsselprüfung', result ? 'Schlüssel ist gültig.' : 'Schlüssel konnte nicht bestätigt werden.'))}><Text>Schlüssel prüfen</Text></Pressable></View></View>
    {testHandoffEnabled && <Pressable accessibilityRole="button" accessibilityLabel="Synthetischen Testschlüssel übernehmen" style={styles.secondary} onPress={importSyntheticTestRecoveryKey}><Text>Synthetischen Testschlüssel aus lokaler Fixture übernehmen</Text></Pressable>}
    {testFixtureEnabled && <Pressable accessibilityRole="button" accessibilityLabel="Synthetische Beleg- und Dokumentdaten vorbereiten" style={styles.secondary} onPress={prepareSyntheticTestFixture}><Text>Synthetische Beleg- und Dokumentdaten vorbereiten</Text></Pressable>}
    <Pressable disabled={!enabled} style={[styles.secondary, !enabled && styles.disabled]} onPress={() => run('prepareRestore', {}, preview => { setRestorePreview(preview); setStatus('Vorschau bereit'); })}><Text>Wiederherstellung vorbereiten</Text></Pressable>
    {restorePreview && <View style={styles.info}><Text style={styles.note}>Vorschau: {Object.values(restorePreview.counts || {}).reduce((sum, value) => sum + value, 0)} Datensätze, Sicherung {restorePreview.backupId}.</Text><Pressable disabled={!enabled} style={[styles.button, !enabled && styles.disabled]} onPress={() => Alert.alert('Wiederherstellung bestätigen', 'Vorhandene Daten dieses Haushalts werden auf diesem Gerät ersetzt. Fortfahren?', [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Ausdrücklich wiederherstellen', style: 'destructive', onPress: () => run('confirmRestore', { token: restorePreview.token, confirm: true }, () => { setRestorePreview(null); setStatus('Wiederhergestellt'); }) }])}><Text style={styles.buttonText}>Wiederherstellung ausdrücklich bestätigen</Text></Pressable></View>}
  </View>;
}

const styles = { card: { backgroundColor: '#f4f6f5', padding: 16, borderRadius: 12, gap: 9 }, info: { backgroundColor: '#edf5f0', padding: 12, borderRadius: 10, gap: 8 }, row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }, eyebrow: { color: '#176b51', fontSize: 12, fontWeight: '700' }, heading: { fontSize: 19, fontWeight: '700' }, badge: { color: '#176b51', fontWeight: '700' }, note: { color: '#667', lineHeight: 21, fontSize: 13 }, label: { fontWeight: '700', fontSize: 14 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: '#fff' }, selected: { backgroundColor: '#bce8d6' }, input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 11, fontSize: 14 }, button: { backgroundColor: '#176b51', padding: 15, borderRadius: 12, alignItems: 'center' }, buttonText: { color: '#fff', fontWeight: '700' }, secondary: { backgroundColor: '#fff', borderRadius: 10, padding: 11 }, disabled: { opacity: 0.5 } };
