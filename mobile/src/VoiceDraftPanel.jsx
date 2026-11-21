import React,{useState} from 'react';
import {View,Text,TextInput,Pressable,StyleSheet} from 'react-native';
import {parseVoiceIntent} from './voiceIntent.mjs';
import {prepareConfirmedVoiceBooking} from './voiceBookingConfirmation.mjs';
import {voicePreviewErrorMessage} from './voicePreviewMessages.mjs';

// A safe preview for transcribed text. Deliberately NO microphone and NO database write.
// The host must explicitly supply onConfirmed to process a validated booking.
export default function VoiceDraftPanel({onConfirmed,onQuery}){
 const [transcript,setTranscript]=useState('');
 const [draft,setDraft]=useState(null);
 const [amount,setAmount]=useState('');
 const [date,setDate]=useState('');
 const [category,setCategory]=useState('');
 const [message,setMessage]=useState('');
 function recognize(){
  const result=parseVoiceIntent(transcript);
  setDraft(result);
  setAmount(result.kind==='booking_draft'?(result.amountCents/100).toFixed(2).replace('.',','):'');
  setDate(result.kind==='booking_draft'?result.bookedOn:'');
  setCategory(result.kind==='booking_draft'?(result.category||''):'');
  setMessage(result.kind==='booking_draft'?'Bitte Angaben kontrollieren.':result.kind==='query'?(typeof onQuery==='function'?'Monatsabfrage erkannt. Über „Monat in meiner Analyse anzeigen“ kannst du die lokale Auswertung öffnen.':'Monatsabfrage erkannt. Die Auswertung ist in dieser Vorschau nicht verbunden.'):voicePreviewErrorMessage(result.reason));
 }
 function confirm(){
  if(!draft||draft.kind!=='booking_draft')return;
  if(!/^\d{1,7}(?:[,.]\d{1,2})?$/.test(amount.trim())){
   setMessage('Bitte einen gültigen Betrag eingeben.');return;
  }
  const [euros,cents='']=amount.trim().replace(',','.').split('.');
  const amountCents=Number(euros)*100+Number(cents.padEnd(2,'0'));
  const updated={...draft,amountCents,bookedOn:date.trim(),category:category.trim()||null};
  const result=prepareConfirmedVoiceBooking(updated,{confirmed:true});
  if(!result.ok){setMessage(voicePreviewErrorMessage(result.reason));return;}
  if(typeof onConfirmed!=='function'){
   setMessage('Vorschlag geprüft. Speichern ist noch nicht angeschlossen.');return;
  }
  // Only validated data reaches the host. Host owns final confirmation and persistence.
  onConfirmed(result.booking);
 }
 return <View style={styles.panel}>
  <Text style={styles.title}>Buchung aus Sprache vorbereiten</Text>
  <Text style={styles.hint}>Erkannten Text einfügen oder eingeben. Mikrofon folgt später.</Text>
  <TextInput accessibilityLabel="Erkannter Text" style={styles.input} multiline maxLength={500} value={transcript}
   onChangeText={value=>{setTranscript(value);setDraft(null);setMessage('');}} placeholder="z. B. Gestern 23 Euro 50 beim Spar ausgegeben"/>
  <Pressable accessibilityRole="button" style={styles.button} onPress={recognize}><Text style={styles.buttonText}>Text auswerten</Text></Pressable>
  {draft?.kind==='query'&&<View accessibilityLabel="Erkannte Monatsabfrage" style={styles.summary}>
   <Text style={styles.title}>Monatsübersicht</Text>
   <Text>{draft.metric==='income'?'Einnahmen':'Ausgaben'} · {String(draft.month).padStart(2,'0')}/{draft.year}</Text>
   {typeof onQuery==='function'?<Pressable accessibilityRole="button" style={styles.button} onPress={()=>onQuery(draft)}><Text style={styles.buttonText}>Monat in meiner Analyse anzeigen</Text></Pressable>:<Text style={styles.hint}>Nur Vorschau. Es werden keine Finanzdaten abgefragt oder verändert.</Text>}
  </View>}
  {draft?.kind==='booking_draft'&&<View>
   <Text style={styles.hint}>{draft.type==='income'?'Einnahme':'Ausgabe'} · Bitte vor Übernahme korrigieren:</Text>
   <Text>Betrag in Euro</Text>
   <TextInput accessibilityLabel="Betrag in Euro" style={styles.input} keyboardType="decimal-pad" value={amount} onChangeText={value=>{setAmount(value);setMessage('');}}/>
   <Text>Datum (JJJJ-MM-TT)</Text>
   <TextInput accessibilityLabel="Buchungsdatum" style={styles.input} value={date} onChangeText={value=>{setDate(value);setMessage('');}}/>
   <Text>Kategorie (optional)</Text>
   <TextInput accessibilityLabel="Kategorie" style={styles.input} value={category} onChangeText={value=>{setCategory(value);setMessage('');}}/>
   <Pressable accessibilityRole="button" style={styles.button} onPress={confirm}><Text style={styles.buttonText}>{typeof onConfirmed==='function'?'Geprüften Vorschlag übergeben':'Vorschlag prüfen (ohne Speichern)'}</Text></Pressable>
  </View>}
  {!!message&&<Text accessibilityRole="alert" style={styles.hint}>{message}</Text>}
 </View>;
}
const styles=StyleSheet.create({
 panel:{padding:16,gap:10,backgroundColor:'#fff',borderRadius:14},
 summary:{padding:12,borderWidth:1,borderColor:'#b7c3cb',borderRadius:9,gap:5},
 title:{fontSize:18,fontWeight:'700',color:'#152b3a'},
 hint:{color:'#526270',fontSize:14},
 input:{borderWidth:1,borderColor:'#b7c3cb',borderRadius:9,padding:12,minHeight:44,color:'#152b3a'},
 button:{backgroundColor:'#225f68',borderRadius:9,padding:13,alignItems:'center'},
 buttonText:{color:'#fff',fontWeight:'700'}
});
