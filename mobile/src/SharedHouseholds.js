import React,{useEffect,useMemo,useRef,useState} from 'react';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import {View,Text,TextInput,Pressable,Alert,StyleSheet,AppState} from 'react-native';
import {createHouseholdApi} from './householdApi';
import {enqueuePending,listPending,removePending,syncPending,reconcilePending} from './pendingSync';
const BASE_URL=process.env.EXPO_PUBLIC_API_URL||'http://127.0.0.1:8787';
const SESSION_KEY='haushaltsapp_dev_session_v1';
const S=StyleSheet.create({input:{borderWidth:1,borderColor:'#ddd',borderRadius:10,padding:12,marginVertical:5},button:{backgroundColor:'#176b51',padding:13,borderRadius:10,marginVertical:6},buttonText:{color:'#fff',fontWeight:'700',textAlign:'center'},card:{padding:13,backgroundColor:'#f4f6f5',borderRadius:10,marginVertical:6},note:{color:'#667',fontSize:13,lineHeight:19},title:{fontSize:18,fontWeight:'700',marginTop:12}});
export default function SharedHouseholds(){
const [syncBusy,setSyncBusy]=useState(false),[pendingCount,setPendingCount]=useState(0),[pendingItems,setPendingItems]=useState([]),[syncIssue,setSyncIssue]=useState(null),[userId,setUserId]=useState(null),[restoring,setRestoring]=useState(true),[token,setToken]=useState(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[households,setHouseholds]=useState([]),[name,setName]=useState(''),[selected,setSelected]=useState(null),[invite,setInvite]=useState(''),[generated,setGenerated]=useState(''),[personalEntries,setPersonalEntries]=useState([]),[personalName,setPersonalName]=useState(''),[personalAmount,setPersonalAmount]=useState(''),[personalCategory,setPersonalCategory]=useState(''),[personalType,setPersonalType]=useState('expense'),[members,setMembers]=useState([]),[entries,setEntries]=useState([]),[entryName,setEntryName]=useState(''),[entryAmount,setEntryAmount]=useState(''),[entryCategory,setEntryCategory]=useState(''),[entryPrivate,setEntryPrivate]=useState(false);
const [rangeStart,setRangeStart]=useState('2026-11-01'),[rangeEnd,setRangeEnd]=useState('2026-11-30'),[activeRange,setActiveRange]=useState({start:'2026-11-01',end:'2026-11-30'});
const [editing,setEditing]=useState(null),[editAmount,setEditAmount]=useState(''),[editDate,setEditDate]=useState(''),[editMerchant,setEditMerchant]=useState(''),[editCategory,setEditCategory]=useState('');
const personalPending=useRef(null),householdPending=useRef(null),syncLock=useRef(false),selectedRef=useRef(null);
const api=useMemo(()=>createHouseholdApi(BASE_URL,async()=>token),[token]);
useEffect(()=>{let mounted=true;(async()=>{try{const saved=await SecureStore.getItemAsync(SESSION_KEY);if(!saved)return;const restoredApi=createHouseholdApi(BASE_URL,async()=>saved);const identity=await restoredApi.me();const [list,privateEntries]=await Promise.all([restoredApi.listHouseholds(),restoredApi.listPersonalEntries()]);if(mounted){setToken(saved);setUserId(identity.id);const pending=await listPending(identity.id);setPendingItems(pending);setPendingCount(pending.length);setHouseholds(list);setPersonalEntries(privateEntries)}}catch(e){if(e?.status===401)await SecureStore.deleteItemAsync(SESSION_KEY).catch(()=>{});if(mounted&&e?.message&&e.status!==401)Alert.alert('Sitzung nicht wiederhergestellt','Bitte Verbindung prüfen oder erneut anmelden.')}finally{if(mounted)setRestoring(false)}})();return()=>{mounted=false}},[]);
async function perform(action){try{await action()}catch(e){Alert.alert('Verbindung oder Eingabe',e.message)}}
async function refreshPending(id=userId){if(!id)return;const items=await listPending(id);setPendingItems(items);setPendingCount(items.length)}
async function reload(){
 const [householdList,privateList]=await Promise.all([api.listHouseholds(),api.listPersonalEntries()]);
 const byHousehold={};
 // Only reconcile household entries after a successful, authorized server read.
 for(const h of householdList)byHousehold[h.id]=await api.listHouseholdEntries(h.id);
 if(userId)await reconcilePending(userId,privateList,byHousehold);
 setHouseholds(householdList);setPersonalEntries(privateList);
 if(selectedRef.current&&byHousehold[selectedRef.current])setEntries(byHousehold[selectedRef.current]);
 await refreshPending();
}
async function synchronize(silent=false){
 if(!userId||syncLock.current)return;
 syncLock.current=true;setSyncBusy(true);
 try{
  const result=await syncPending(userId,api);
  setSyncIssue(result.error);
  await reload();
  if(selectedRef.current)await loadEntries(selectedRef.current);
  if(!silent){
   if(result.error)Alert.alert('Synchronisierung unvollständig',result.sent+' übertragen, '+result.remaining+' offen. '+(result.error.status===401?'Bitte erneut anmelden.':result.error.status===403?'Zugriff auf den Haushalt prüfen.':result.error.status===409?'Buchungskonflikt prüfen. Änderungen nicht automatisch verwerfen.':result.error.status?'Serverfehler prüfen.':'Verbindung prüfen und später erneut versuchen.'));
   else Alert.alert('Synchronisierung',result.sent?result.sent+' vorgemerkte Buchung(en) übertragen.':'Keine vorgemerkten Buchungen.');
  }
 }catch(e){setSyncIssue({status:e.status||null,message:e.message});if(!silent)throw e}
 finally{syncLock.current=false;setSyncBusy(false);await refreshPending()}
}
useEffect(()=>{
 if(!token||!userId)return;
 // On foreground, retry queued writes; no background upload or persistent polling.
 const subscription=AppState.addEventListener('change',state=>{if(state==='active')synchronize(true)});
 synchronize(true);
 return()=>subscription.remove();
},[token,userId]);
async function submitOrQueue(kind,hid,payload){
 if(!userId)throw new Error('Bitte erneut anmelden');
 await enqueuePending(userId,kind,hid,payload);
 await refreshPending();
 // All writes go through the serialized outbox, including the first attempt.
 // A concurrent foreground replay must not race a direct POST.
 const result=await syncPending(userId,api);
 await refreshPending();
 setSyncIssue(result.error);
 const stillQueued=(await listPending(userId)).some(item=>item.id===payload.request_id);
 if(stillQueued){
  Alert.alert('Buchung vorgemerkt',result.error?.status?'Serverantwort prüfen. Die Buchung bleibt sicher in der Warteschlange.':'Übertragung noch nicht bestätigt. Beim nächsten Öffnen erneut versuchen.');
  return false;
 }
 return true;
}
async function addPersonal(){const normalized=personalAmount.trim().replace(',','.');if(!/^\d{1,9}(\.\d{1,2})?$/.test(normalized)||Number(normalized)<=0||!personalName.trim())throw new Error('Beschreibung und positiver Betrag erforderlich');const d=new Date();const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');const cents=Math.round(Number(normalized)*100);const payload={amount_cents:personalType==='expense'?-cents:cents,booked_on:date,merchant:personalName.trim(),category:personalCategory.trim()||null};const fingerprint=JSON.stringify(payload);if(personalPending.current?.fingerprint!==fingerprint)personalPending.current={fingerprint,key:Crypto.randomUUID()};const sent=await submitOrQueue('personal',null,{...payload,request_id:personalPending.current.key});personalPending.current=null;setPersonalName('');setPersonalAmount('');setPersonalCategory('');if(sent)setPersonalEntries(await api.listPersonalEntries())}
async function loadEntries(id){setEntries(await api.listHouseholdEntries(id))}
async function selectHousehold(id){selectedRef.current=id;setSelected(id);setEntries([]);setMembers([]);await Promise.all([loadEntries(id),api.listMembers(id).then(setMembers)])}
async function addEntry(){if(!selected)throw new Error('Bitte Haushalt auswählen');const normalized=entryAmount.trim().replace(',','.');if(!/^\d{1,9}(\.\d{1,2})?$/.test(normalized)||Number(normalized)<=0)throw new Error('Bitte gültigen positiven Betrag eingeben');if(!entryName.trim())throw new Error('Beschreibung fehlt');const cents=Math.round(Number(normalized)*100);const d=new Date();const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');const payload={amount_cents:cents,booked_on:date,visibility:entryPrivate?'private_shared_funds':'shared',merchant:entryName.trim(),category:entryCategory.trim()||null};const fingerprint=JSON.stringify([selected,payload]);if(householdPending.current?.fingerprint!==fingerprint)householdPending.current={fingerprint,key:Crypto.randomUUID()};const sent=await submitOrQueue('household',selected,{...payload,request_id:householdPending.current.key});householdPending.current=null;setEntryName('');setEntryAmount('');setEntryCategory('');if(sent)await loadEntries(selected)}
async function queueDelete(kind,e){
 const hid=kind==='household'?selected:null;
 const queued=await listPending(userId);
 if(queued.some(item=>item.payload.entry_id===e.id&&(item.kind.endsWith('_update')||item.kind.endsWith('_delete'))))throw new Error('Für diese Buchung ist bereits eine Änderung oder Löschung vorgemerkt.');
 const sent=await submitOrQueue(kind==='personal'?'personal_delete':'household_delete',hid,{request_id:Crypto.randomUUID(),entry_id:e.id,expected_version:e.version});
 if(sent){if(kind==='personal')setPersonalEntries(await api.listPersonalEntries());else await loadEntries(hid);}
}
function startEdit(kind,e){
 setEditing({kind,id:e.id,version:e.version,householdId:kind==='household'?selected:null,restricted:kind==='household'&&!('merchant' in e)});
 setEditAmount((Math.abs(e.amount_cents)/100).toFixed(2).replace('.',','));
 setEditDate(e.booked_on);setEditMerchant(e.merchant||'');setEditCategory(e.category||'');
}
async function saveEdit(){
 if(!editing)return;
 const normalized=editAmount.trim().replace(',','.');
 if(!/^\d{1,9}(\.\d{1,2})?$/.test(normalized)||Number(normalized)<=0)throw new Error('Bitte positiven Betrag eingeben');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(editDate))throw new Error('Datum muss JJJJ-MM-TT sein');
 const old=(editing.kind==='personal'?personalEntries:entries).find(e=>e.id===editing.id);
 if(!old)throw new Error('Buchung nicht mehr vorhanden; bitte aktualisieren');
 const changes={amount_cents:Math.sign(old.amount_cents)*Math.round(Number(normalized)*100),booked_on:editDate,expected_version:editing.version};
 if(!editing.restricted){changes.merchant=editMerchant.trim();changes.category=editCategory.trim()||null;}
 const kind=editing.kind==='personal'?'personal_update':'household_update';
 const existing=(await listPending(userId)).find(item=>item.kind===kind&&item.payload.entry_id===editing.id);
 if(existing)throw new Error('Für diese Buchung ist bereits eine Änderung vorgemerkt. Bitte zuerst synchronisieren oder den offenen Auftrag prüfen.');
 const payload={request_id:Crypto.randomUUID(),entry_id:editing.id,changes};
 const sent=await submitOrQueue(kind,editing.householdId,payload);
 if(sent){
  if(editing.kind==='personal')setPersonalEntries(await api.listPersonalEntries());
  else await loadEntries(editing.householdId);
 }
 setEditing(null);
}
const Button=({label,onPress})=><Pressable style={S.button} onPress={onPress}><Text style={S.buttonText}>{label}</Text></Pressable>;
return <View><Text style={S.title}>Gemeinsamer Haushalt (Test)</Text><Text style={S.note}>Entwicklungsserver: {BASE_URL}. Nur Testdaten verwenden. Ohne laufenden Server funktioniert dieser Bereich nicht.</Text>
{restoring?<Text style={S.note}>Gespeicherte Anmeldung wird geprüft …</Text>:!token?<><TextInput style={S.input} autoCapitalize="none" keyboardType="email-address" placeholder="E-Mail" value={email} onChangeText={setEmail}/><TextInput style={S.input} placeholder="Testpasswort (mind. 12 Zeichen)" secureTextEntry value={password} onChangeText={setPassword}/><Button label="Registrieren" onPress={()=>perform(async()=>{await api.register(email,password);Alert.alert('Registriert','Bitte jetzt anmelden.')})}/><Button label="Anmelden" onPress={()=>perform(async()=>{const r=await api.login(email,password);const authenticated=createHouseholdApi(BASE_URL,async()=>r.token);const [list,privateEntries,queued]=await Promise.all([authenticated.listHouseholds(),authenticated.listPersonalEntries(),listPending(r.user.id)]);await SecureStore.setItemAsync(SESSION_KEY,r.token);setHouseholds(list);setPersonalEntries(privateEntries);setPendingItems(queued);setPendingCount(queued.length);setPassword('');setToken(r.token);setUserId(r.user.id)})}/></>:<>
{editing&&<View style={S.card}><Text style={S.title}>Buchung bearbeiten (online)</Text><Text style={S.note}>Änderungen benötigen eine Serververbindung.</Text><TextInput style={S.input} placeholder="Betrag (€)" keyboardType="decimal-pad" value={editAmount} onChangeText={setEditAmount}/><TextInput style={S.input} placeholder="Datum JJJJ-MM-TT" value={editDate} onChangeText={setEditDate}/>{!editing.restricted&&<><TextInput style={S.input} placeholder="Geschäft / Beschreibung" value={editMerchant} onChangeText={setEditMerchant}/><TextInput style={S.input} placeholder="Kategorie" value={editCategory} onChangeText={setEditCategory}/></>}<Button label="Änderungen speichern" onPress={()=>perform(saveEdit)}/><Button label="Abbrechen" onPress={()=>setEditing(null)}/></View>}
<Button label="Daten aktualisieren" onPress={()=>perform(reload)}/><Text style={S.note}>Offline vorgemerkt: {pendingCount} Buchung(en). Nur Testdaten: Neue vorgemerkte Buchungsdetails liegen im geschützten Gerätespeicher; die übrige App ist nicht vollständig verschlüsselt.</Text>{syncIssue&&<Text style={S.note}>Letzter Synchronisierungsfehler: {syncIssue.status===401?'Sitzung abgelaufen – erneut anmelden':syncIssue.status===403?'Keine Haushaltsberechtigung':syncIssue.status===409?'Versions- oder Buchungskonflikt – offene Änderung prüfen':syncIssue.status?'HTTP '+syncIssue.status:'Keine Verbindung zum Server'}. Die offenen Buchungen bleiben erhalten.</Text>}<Button label={syncBusy?'Synchronisierung läuft …':'Jetzt synchronisieren'} onPress={()=>perform(()=>synchronize(false))}/>{pendingItems.map(item=><View key={item.id} style={S.card}><Text>{item.kind.startsWith('personal')?'Privat':'Gemeinsam'} · {item.payload.booked_on} · {(item.payload.amount_cents!==undefined?item.payload.amount_cents/100:item.payload.changes?.amount_cents!==undefined?item.payload.changes.amount_cents/100:null)?.toLocaleString('de-AT',{style:'currency',currency:'EUR'})||'Änderung/Löschung'}</Text><Text style={S.note}>Noch nicht bestätigt</Text><Button label="Offenen Auftrag verwerfen" onPress={()=>Alert.alert('Buchung verwerfen?','Nur die lokale Warteschlange wird bereinigt. Falls der Server sie bereits gespeichert hat, bleibt sie dort erhalten.',[{text:'Abbrechen',style:'cancel'},{text:'Verwerfen',style:'destructive',onPress:()=>perform(async()=>{await removePending(userId,item.id);await refreshPending()})}])}/></View>)}
<View style={S.card}><Text style={S.title}>Meine privaten Online-Buchungen</Text><Text style={S.note}>Nur mit deinem Konto sichtbar. Diese Einträge werden separat vom lokalen Buchungsbuch gespeichert.</Text><TextInput style={S.input} placeholder="Geschäft / Beschreibung" value={personalName} onChangeText={setPersonalName}/><TextInput style={S.input} placeholder="Betrag (€)" keyboardType="decimal-pad" value={personalAmount} onChangeText={setPersonalAmount}/><TextInput style={S.input} placeholder="Kategorie (optional)" value={personalCategory} onChangeText={setPersonalCategory}/><Button label={personalType==='expense'?'Ausgabe −':'Einnahme +'} onPress={()=>setPersonalType(v=>v==='expense'?'income':'expense')}/><Button label="Private Buchung speichern" onPress={()=>perform(addPersonal)}/>{personalEntries.map(e=><View key={e.id} style={S.card}><Text style={{fontWeight:'700'}}>{(e.amount_cents/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})} · {e.booked_on}</Text><Text>{e.merchant||'Ohne Beschreibung'}{e.category?' · '+e.category:''}</Text><Button label="Bearbeiten" onPress={()=>startEdit("personal",e)}/><Button label="Buchung löschen" onPress={()=>Alert.alert('Buchung löschen?',e.merchant||'Ohne Beschreibung',[{text:'Abbrechen',style:'cancel'},{text:'Löschen',style:'destructive',onPress:()=>perform(()=>queueDelete('personal',e))}])}/></View>)}</View><TextInput style={S.input} placeholder="Neuer Haushaltsname" value={name} onChangeText={setName}/><Button label="Haushalt erstellen" onPress={()=>perform(async()=>{await api.createHousehold(name);setName('');await reload()})}/>
{households.map(h=><Pressable key={h.id} style={S.card} onPress={()=>perform(()=>selectHousehold(h.id))}><Text>{h.name} · {h.role}{selected===h.id?' ✓':''}</Text></Pressable>)}
{selected&&<View style={S.card}><Text style={S.title}>Ausgaben im gewählten Zeitraum</Text><Text style={S.note}>Nur bereits synchronisierte gemeinsame Buchungen. Von und bis zählen mit. Private Details werden nicht als Kategorie angezeigt.</Text><Text>Von (JJJJ-MM-TT)</Text><TextInput style={S.input} value={rangeStart} onChangeText={setRangeStart} placeholder="2026-11-01"/><Text>Bis einschließlich (JJJJ-MM-TT)</Text><TextInput style={S.input} value={rangeEnd} onChangeText={setRangeEnd} placeholder="2026-11-30"/><Button label="Zeitraum auswerten" onPress={()=>{const valid=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split('-').map(Number);return y>=1900&&y<=2100&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()};if(!valid(rangeStart)||!valid(rangeEnd)||rangeStart>rangeEnd)return Alert.alert('Zeitraum','Bitte gültige Daten von/bis eingeben.');setActiveRange({start:rangeStart,end:rangeEnd})}}/><Text style={S.note}>Aktiv: {activeRange.start} bis {activeRange.end}</Text>{(()=>{const filtered=entries.filter(e=>e.kind==='expense'&&e.booked_on>=activeRange.start&&e.booked_on<=activeRange.end);const total=filtered.reduce((s,e)=>s+(e.amount_cents||0),0);const groups=filtered.reduce((a,e)=>{const label=('category' in e)?(e.category?.trim()||'Noch nicht zugeordnet'):'Private Ausgabe – Details geschützt';a[label]=(a[label]||0)+(e.amount_cents||0);return a},{});return <><Text style={{fontWeight:'700'}}>Gesamtausgaben: {(total/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text><View style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:6,borderBottomWidth:1,borderColor:'#ddd'}}><Text style={{fontWeight:'700'}}>Bereich</Text><Text style={{fontWeight:'700'}}>Ausgaben</Text></View>{Object.entries(groups).sort((a,b)=>b[1]-a[1]).map(([label,cents])=><View key={label} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:5,gap:8}}><Text style={{flex:1}}>{label}</Text><Text>{(cents/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text></View>)}{!filtered.length&&<Text style={S.note}>Keine gemeinsamen Ausgaben im ausgewählten Zeitraum.</Text>}</>})()}</View>}
{selected&&<View style={S.card}><Text style={S.title}>Gemeinsame Ausgabenübersicht</Text><Text style={S.note}>Nur Buchungen dieses verbundenen Haushalts. Erfasst von bedeutet nicht zwingend bezahlt von. Private Buchungsdetails bleiben geschützt.</Text><Text style={{fontWeight:'700'}}>Gesamtausgaben: {(entries.filter(e=>e.kind!=='income').reduce((s,e)=>s+(e.amount_cents||0),0)/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text><View style={{flexDirection:'row',justifyContent:'space-between',borderBottomWidth:1,borderColor:'#ddd',paddingVertical:6}}><Text style={{fontWeight:'700'}}>Erfasst von</Text><Text style={{fontWeight:'700'}}>Ausgaben</Text></View>{Object.entries(entries.filter(e=>e.kind!=='income').reduce((acc,e)=>{const key=String(e.author_id||'unbekannt');acc[key]=(acc[key]||0)+(e.amount_cents||0);return acc},{})).map(([id,sum])=><View key={id} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:5}}><Text>{id===String(userId)?'Ich':members.find(m=>String(m.id)===id)?.email||'Mitglied '+id}</Text><Text>{(sum/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text></View>)}<Text style={S.note}>Eine faire Aufteilung oder ein Ausgleich wird hier noch nicht berechnet. Dafür muss zusätzlich festgehalten werden, wer tatsächlich bezahlt hat.</Text></View>}
{selected&&<View style={S.card}><Text style={S.title}>Haushaltsbuchungen</Text><Text style={S.note}>Gemeinsame Einträge sind für Mitglieder sichtbar. Bei privaten Ausgaben aus gemeinsamen Mitteln zeigt der Server anderen nur Betrag und Datum.</Text><TextInput style={S.input} placeholder="Geschäft / Beschreibung" value={entryName} onChangeText={setEntryName}/><TextInput style={S.input} placeholder="Betrag in €" keyboardType="decimal-pad" value={entryAmount} onChangeText={setEntryAmount}/><TextInput style={S.input} placeholder="Kategorie (optional)" value={entryCategory} onChangeText={setEntryCategory}/><Button label={entryPrivate?'🔒 Privat aus gemeinsamen Mitteln':'👥 Für alle sichtbar'} onPress={()=>setEntryPrivate(v=>!v)}/><Button label="Haushaltsbuchung speichern" onPress={()=>perform(addEntry)}/><Button label="Buchungen aktualisieren" onPress={()=>perform(()=>loadEntries(selected))}/>{entries.length===0?<Text style={S.note}>Noch keine Haushaltsbuchungen.</Text>:entries.map(e=><View key={e.id} style={S.card}><Text style={{fontWeight:'700'}}>{(e.amount_cents/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})} · {e.booked_on}</Text>{'merchant' in e?<Text>{e.merchant||'Ohne Beschreibung'}{e.category?' · '+e.category:''}</Text>:<Text style={S.note}>Private Ausgabe – Details verborgen</Text>}{(e.author_id===userId||['owner','admin'].includes(households.find(h=>h.id===selected)?.role))&&<><Button label="Bearbeiten" onPress={()=>startEdit("household",e)}/><Button label="Haushaltsbuchung löschen" onPress={()=>Alert.alert('Haushaltsbuchung löschen?','Die Buchung wird auf dem Server gelöscht und verschwindet nach der nächsten Aktualisierung auch auf anderen Geräten.',[{text:'Abbrechen',style:'cancel'},{text:'Löschen',style:'destructive',onPress:()=>perform(()=>queueDelete('household',e))}])}/></>}</View>)}</View>}
{selected&&<View style={S.card}><Text style={S.title}>Mitglieder</Text>{members.map(member=><View key={member.id} style={S.card}><Text>{member.email} · {member.role}</Text>{member.role!=='owner'&&['owner','admin'].includes(households.find(h=>h.id===selected)?.role)&&<Button label="Mitglied entfernen" onPress={()=>Alert.alert('Mitglied entfernen?',member.email,[{text:'Abbrechen',style:'cancel'},{text:'Entfernen',style:'destructive',onPress:()=>perform(async()=>{await api.removeMember(selected,member.id);setMembers(await api.listMembers(selected))})}])}/>}</View>)}</View>}
{selected&&<Button label="Einladungscode erstellen" onPress={()=>perform(async()=>{const r=await api.createInviteCode(selected);setGenerated(r.development_token||'');Alert.alert('Testcode erstellt','Code unten kopieren und auf dem zweiten Gerät eingeben.')})}/>}
{generated?<View style={S.card}><Text selectable>{generated}</Text><Text style={S.note}>Nur für lokale Entwicklung; läuft nach 15 Minuten ab.</Text></View>:null}
<TextInput style={S.input} placeholder="Einladungscode eingeben" autoCapitalize="none" value={invite} onChangeText={setInvite}/>
<Button label="Einladung prüfen" onPress={()=>perform(async()=>{const r=await api.previewInvite(invite);Alert.alert('Einladung',r.household_name)})}/>
<Button label="Einladung annehmen" onPress={()=>perform(async()=>{await api.acceptInvite(invite);setInvite('');await reload()})}/>
<Button label="Abmelden" onPress={()=>perform(async()=>{try{await api.logout()}finally{await SecureStore.deleteItemAsync(SESSION_KEY);setToken(null);setEditing(null);personalPending.current=null;householdPending.current=null;setHouseholds([]);selectedRef.current=null;setSelected(null);setEntries([]);setMembers([]);setPersonalEntries([]);setUserId(null);setPendingCount(0);setPendingItems([]);setSyncIssue(null);setGenerated('')}})}/>
</>}
<Text style={S.note}>Hinweis: Hier erfasste private und gemeinsame Online-Buchungen werden über den Entwicklungsserver gespeichert. Die separate lokale Buchungsliste wird noch nicht synchronisiert. Die Sitzung wird verschlüsselt auf dem Gerät gespeichert und beim Neustart geprüft. Serverseitige Testsitzungen laufen nach 24 Stunden ab.</Text>
</View>}
