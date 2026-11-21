import React,{useState} from 'react';
import {View,Text,TextInput,Pressable,StyleSheet} from 'react-native';
import {prepareReceiptOcrDraft,confirmReceiptOcrDraft} from './receiptOcrDraft.mjs';

// Manual OCR text entry for testing the real navigation handoff.
// No camera/OCR adapter, no upload, no database write, no automatic booking.
export default function ReceiptOcrDraftPanel({householdId,onConfirmed}){
 const [raw,setRaw]=useState(''),[draft,setDraft]=useState(null),[message,setMessage]=useState('');
 const [merchant,setMerchant]=useState(''),[bookedOn,setBookedOn]=useState(''),[amount,setAmount]=useState('');
 function preview(){
  const result=prepareReceiptOcrDraft(raw,{householdId});
  setDraft(result.ok?result:null);
  setMerchant(result.ok?result.merchant:'');
  setBookedOn(result.ok?result.bookedOn:'');
  setAmount(result.ok?(result.amountCents/100).toFixed(2).replace('.',','):'');
  setMessage(result.ok?'Angaben mit dem Originalbeleg vergleichen.':'Text nicht eindeutig erkannt: '+result.reason);
 }
 function accept(){
  if(!draft)return;
  if(!/^\d{1,7}[,.]\d{2}$/.test(amount.trim())){setMessage('Betrag bitte mit zwei Nachkommastellen eingeben.');return;}
  const cents=Number(amount.trim().replace(',','.').replace('.',''));
  const candidate={...draft,merchant:merchant.trim(),bookedOn:bookedOn.trim(),amountCents:cents};
  const result=confirmReceiptOcrDraft(candidate,{confirmed:true,currentHouseholdId:householdId});
  if(!result.ok){setMessage('Bitte Angaben kontrollieren: '+result.reason);return;}
  if(typeof onConfirmed!=='function'){setMessage('Vorschlag geprüft; Übernahme noch nicht verbunden.');return;}
  onConfirmed(result);
 }
 return <View style={styles.box}>
  <Text style={styles.title}>Belegtext prüfen (Testfunktion)</Text>
  <Text style={styles.hint}>Hier kann bereits erkannter Text eingefügt werden. Die Kamera liest noch keinen Text aus. Keine automatische Buchung.</Text>
  <TextInput accessibilityLabel="Belegtext" style={styles.input} multiline maxLength={12000} value={raw} onChangeText={v=>{setRaw(v);setDraft(null);setMessage('')}} placeholder={'TESTMARKT\n12.11.2026\nGesamt 24,90 EUR'}/>
  <Pressable accessibilityRole="button" style={styles.button} onPress={preview}><Text style={styles.buttonText}>Belegtext auswerten</Text></Pressable>
  {draft&&draft.householdId===householdId&&<View>
   <Text>Geschäft</Text><TextInput accessibilityLabel="Geschäft prüfen" style={styles.input} value={merchant} onChangeText={setMerchant}/>
   <Text>Datum (JJJJ-MM-TT)</Text><TextInput accessibilityLabel="Belegdatum prüfen" style={styles.input} value={bookedOn} onChangeText={setBookedOn}/>
   <Text>Betrag in Euro</Text><TextInput accessibilityLabel="Betrag prüfen" style={styles.input} keyboardType="decimal-pad" value={amount} onChangeText={setAmount}/>
   <Pressable accessibilityRole="button" style={styles.button} onPress={accept}><Text style={styles.buttonText}>Geprüften Vorschlag ins Buchungsformular übernehmen</Text></Pressable>
  </View>}
  {!!message&&<Text accessibilityRole="alert" style={styles.hint}>{message}</Text>}
 </View>;
}
const styles=StyleSheet.create({box:{padding:14,borderRadius:12,backgroundColor:'#f4f6f5',gap:9},title:{fontWeight:'700',fontSize:16},hint:{color:'#555',lineHeight:20},input:{borderWidth:1,borderColor:'#bbb',borderRadius:8,padding:10,minHeight:44},button:{backgroundColor:'#176b51',padding:12,borderRadius:9},buttonText:{color:'#fff',fontWeight:'700',textAlign:'center'}});
