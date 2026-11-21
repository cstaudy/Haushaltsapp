import React,{useState} from 'react';
import {View,Text,TextInput,Pressable,StyleSheet} from 'react-native';
import {parseVoiceIntent} from './voiceIntent.mjs';
import {prepareConfirmedVoiceBooking} from './voiceBookingConfirmation.mjs';

// A safe preview for transcribed text. Deliberately NO microphone and NO database write.
// The host must explicitly supply onConfirmed to process a validated booking.
export default function VoiceDraftPanel({onConfirmed}){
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
  setMessage(result.kind==='booking_draft'?'Bitte Angaben kontrollieren.':'Keine eindeutige Buchung erkannt. Bitte Text anpassen.');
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
  if(!result.ok){setMessage('Angaben prüfen: '+result.reason);return;}
  if(typeof onConfirmed!=='function'){
   setMessage('Vorschlag geprüft. Speichern ist noch nicht angeschlossen.');return;
  }
  // Only validated data reaches the host. Host owns final confirmation and persistence.
  onConfirmed(result.booking);
 }
 return <View style={styles.panel}>
  <Text style={styles.title}>Buchung aus Sprache vorbereiten</Text>
  <Text style={styles.hint}>Erkannten Text einfügen oder eingeben. Mikrofon folgt später.</Text>
  <TextInput accessibilityLabel="Erkannter Text" style={styles.input} multiline value={transcript}
   onChangeText={value=>{setTranscript(value);setDraft(null);setMessage('');}} placeholder="z. B. Gestern 23 Euro 50 beim Spar ausgegeben"/>
  <Pressable accessibilityRole="button" style={styles.button} onPress={recognize}><Text style={styles.buttonText}>Text auswerten</Text></Pressable>
  {draft?.kind==='booking_draft'&&<View>
   <Text style={styles.hint}>Bitte vor Übernahme korrigieren:</Text>
   <Text>Betrag in Euro</Text>
   <TextInput accessibilityLabel="Betrag in Euro" style={styles.input} keyboardType="decimal-pad" value={amount} onChangeText={setAmount}/>
   <Text>Datum (JJJJ-MM-TT)</Text>
   <TextInput accessibilityLabel="Buchungsdatum" style={styles.input} value={date} onChangeText={setDate}/>
   <Text>Kategorie (optional)</Text>
   <TextInput accessibilityLabel="Kategorie" style={styles.input} value={category} onChangeText={setCategory}/>
   <Pressable accessibilityRole="button" style={styles.button} onPress={confirm}><Text style={styles.buttonText}>Vorschlag bestätigen</Text></Pressable>
  </View>}
  {!!message&&<Text accessibilityRole="alert" style={styles.hint}>{message}</Text>}
 </View>;
}
const styles=StyleSheet.create({
 panel:{padding:16,gap:10,backgroundColor:'#fff',borderRadius:14},
 title:{fontSize:18,fontWeight:'700',color:'#152b3a'},
 hint:{color:'#526270',fontSize:14},
 input:{borderWidth:1,borderColor:'#b7c3cb',borderRadius:9,padding:12,minHeight:44,color:'#152b3a'},
 button:{backgroundColor:'#225f68',borderRadius:9,padding:13,alignItems:'center'},
 buttonText:{color:'#fff',fontWeight:'700'}
});
