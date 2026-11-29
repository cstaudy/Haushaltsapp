import React, { useState } from 'react';
import { Alert, Platform, Pressable as NativePressable, Text, View } from 'react-native';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { parseVoiceIntent } from './voiceIntent.mjs';
import { prepareConfirmedVoiceBooking } from './voiceBookingConfirmation.mjs';

const stableId = value => String(value || 'action').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'action';
const childLabel = children => { const first = Array.isArray(children) ? children[0] : children; const value = first?.props?.children; return typeof value === 'string' ? value : 'action'; };
const Pressable = ({ testID, accessibilityLabel, children, ...props }) => <NativePressable {...props} testID={testID || `voice-action-${stableId(accessibilityLabel || childLabel(children))}`} accessibilityRole={props.accessibilityRole || 'button'} accessibilityLabel={accessibilityLabel || childLabel(children)}>{children}</NativePressable>;

export default function VoiceBookingPanel({ onDraft }) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [draft, setDraft] = useState(null);
  const [issue, setIssue] = useState(null);
  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', event => { setListening(false); const message = event?.message || event?.error || 'Spracheingabe fehlgeschlagen.'; setIssue(/not yet downloaded|language pack|language-not-supported/i.test(message) ? 'Das deutsche Offline-Sprachmodell ist auf diesem Testgerät noch nicht installiert.' : message); });
  useSpeechRecognitionEvent('result', event => {
    const text = event?.results?.[0]?.transcript || '';
    if (!text) return;
    setTranscript(text);
    const next = parseVoiceIntent(text);
    setDraft(next.kind === 'booking_draft' ? next : null);
    setIssue(next.kind === 'booking_draft' ? null : `Kein eindeutiger Buchungsvorschlag (${next.reason || 'unbekannt'}).`);
  });
  const start = async () => {
    setIssue(null);
    if (Platform.OS === 'web') return setIssue('Spracheingabe ist im Browser nur verfügbar, wenn der Browser SpeechRecognition unterstützt.');
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) return setIssue('Mikrofon- oder Spracherkennungserlaubnis wurde nicht erteilt.');
      if (typeof ExpoSpeechRecognitionModule.supportsOnDeviceRecognition === 'function' && !ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) return setIssue('Dieses Gerät bietet keine lokale Spracherkennung.');
      setTranscript('');
      setDraft(null);
      ExpoSpeechRecognitionModule.start({ lang: 'de-DE', interimResults: false, continuous: false, requiresOnDeviceRecognition: true });
    } catch (error) { setIssue(error?.message || 'Spracheingabe konnte nicht gestartet werden.'); }
  };
  const accept = () => {
    const confirmed = prepareConfirmedVoiceBooking(draft, { confirmed: true });
    if (!confirmed.ok) return setIssue('Der Vorschlag ist nicht mehr gültig. Bitte erneut sprechen.');
    Alert.alert('Buchungsvorschlag übernehmen?', `${confirmed.booking.type === 'income' ? 'Einnahme' : 'Ausgabe'} über ${(confirmed.booking.amountCents / 100).toFixed(2)} EUR am ${confirmed.booking.bookedOn}.`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Übernehmen', onPress: () => { onDraft?.(confirmed.booking); setDraft(null); } },
    ]);
  };
  return <View style={styles.card} accessibilityLabel="Lokale Spracheingabe">
    <Text style={styles.title}>Spracheingabe (lokal)</Text>
    <Text style={styles.note}>Die Erkennung wird als bearbeitbarer Vorschlag angezeigt. Es wird nie automatisch gespeichert; ein Bestätigungsdialog ist immer erforderlich.</Text>
    <Pressable accessibilityRole="button" style={styles.button} onPress={listening ? () => ExpoSpeechRecognitionModule.stop() : start}><Text style={styles.buttonText}>{listening ? 'Spracheingabe beenden' : 'Buchung sprechen'}</Text></Pressable>
    {transcript ? <Text style={styles.note}>Erkannt: „{transcript}“</Text> : null}
    {draft ? <View style={styles.info}><Text style={styles.note}>Vorschlag: {draft.type === 'income' ? 'Einnahme' : 'Ausgabe'} · {(draft.amountCents / 100).toFixed(2)} EUR · {draft.bookedOn}{draft.category ? ` · ${draft.category}` : ''}</Text><Pressable accessibilityRole="button" style={styles.secondary} onPress={accept}><Text>Vorschlag prüfen und übernehmen</Text></Pressable></View> : null}
    {issue ? <Text style={styles.note}>{issue}</Text> : null}
    {issue && /Offline-Sprachmodell/.test(issue) && typeof ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload === 'function' ? <Pressable accessibilityRole="button" style={styles.secondary} onPress={() => ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({ locale: 'de-DE' }).catch(error => setIssue(error?.message || 'Offline-Sprachmodell konnte nicht angefordert werden.'))}><Text>Offline-Sprachmodell anfordern</Text></Pressable> : null}
  </View>;
}

const styles = { card: { backgroundColor: '#edf5f0', padding: 14, borderRadius: 12, gap: 8 }, info: { backgroundColor: '#fff', padding: 11, borderRadius: 10, gap: 8 }, title: { fontWeight: '700', fontSize: 16 }, note: { color: '#667', lineHeight: 20, fontSize: 13 }, button: { backgroundColor: '#176b51', padding: 13, borderRadius: 10, alignItems: 'center' }, buttonText: { color: '#fff', fontWeight: '700' }, secondary: { padding: 10, backgroundColor: '#e3f4eb', borderRadius: 9 } };
