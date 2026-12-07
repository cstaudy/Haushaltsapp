import React,{useEffect,useMemo,useRef,useState} from 'react';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import {View,TextInput as NativeTextInput,Pressable,Alert,AppState} from 'react-native';
import {ThemeText as Text,usePanelStyles,useTheme} from './ThemeProvider';
import {createHouseholdApi} from './householdApi';
import {enqueuePending,replacePending,discardPending,listPending,countPending,listSyncConflicts,syncPending,reconcilePending,reconcileReceipts} from './pendingSync';
import SharedFinancePanel from './SharedFinancePanel';
import SharedPlanningPanel from './SharedPlanningPanel';
import SharedAccountsPanel from './SharedAccountsPanel';
import {pendingDeleteEntryIds} from './pendingEntryView.mjs';
const BASE_URL=process.env.EXPO_PUBLIC_API_URL||'http://127.0.0.1:8787';
const SESSION_KEY='haushaltsapp_dev_session_v1';
const LAST_VERIFIED_OWNER_KEY='haushaltsapp_dev_last_verified_owner_v1';
const stableId=value=>String(value||'field').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'field';
const householdInputLimit=value=>{const label=String(value||'').toLowerCase();if(label.includes('einrichtungscode'))return undefined;if(label.includes('passwort'))return 256;if(label.includes('e-mail')||label.includes('email'))return 254;if(label.includes('kategorie'))return 80;if(label.includes('betrag'))return 12;if(label.includes('datum')||/^20\d\d-\d\d-\d\d$/.test(label)||label.includes('jjjj-mm-tt'))return 10;return 120};
const TextInput=({testID,accessibilityLabel,placeholder,placeholderTextColor,maxLength,...props})=>{const {palette}=useTheme();return <NativeTextInput {...props} maxLength={maxLength??householdInputLimit(accessibilityLabel||placeholder)} testID={testID||`shared-input-${stableId(accessibilityLabel||placeholder)}`} accessibilityLabel={accessibilityLabel||placeholder} placeholderTextColor={placeholderTextColor||palette.muted}/>};
function assertSnapshot(snapshot){
 if(!snapshot||!Number.isSafeInteger(snapshot.snapshot_version)||snapshot.snapshot_version<1||!Array.isArray(snapshot.households)||!Array.isArray(snapshot.personal_entries)||!Array.isArray(snapshot.shared_entries))throw new Error('Unbekanntes Synchronisierungsformat');
 const allowed=new Set(snapshot.households.map(h=>h?.id));
 if(allowed.size!==snapshot.households.length||[...allowed].some(id=>typeof id!=='string'||!id))throw new Error('Ungültige Haushaltsdaten vom Server');
 if(snapshot.snapshot_version>=2){
  if(!Array.isArray(snapshot.household_accounts))throw new Error('Unvollständiger Konten-Snapshot');
  const seen=new Set();
  for(const group of snapshot.household_accounts){
   if(!group||!allowed.has(group.household_id)||seen.has(group.household_id)||!Array.isArray(group.accounts))throw new Error('Ungültiger Konten-Snapshot');
   seen.add(group.household_id);
   for(const account of group.accounts){
    if(!account||typeof account.id!=='string'||!account.id||!['private','shared'].includes(account.visibility)||!Number.isSafeInteger(account.balance_cents)||!Number.isSafeInteger(account.version)||account.version<1)throw new Error('Ungültiger Kontodatensatz');
   }
  }
  if(seen.size!==allowed.size)throw new Error('Unvollständiger Konten-Snapshot');
 }
 return snapshot;
}
const conflictAmount=value=>Number.isSafeInteger(value)?value.toLocaleString('de-AT',{style:'currency',currency:'EUR'}):null;
function conflictSummary(value){
 const source=value?.changes||value||{};
 const parts=[];
 const amount=conflictAmount(source.amount_cents);
 if(amount)parts.push(`Betrag: ${amount}`);
 if(typeof source.booked_on==='string'&&source.booked_on)parts.push(`Datum: ${source.booked_on}`);
 if(Object.hasOwn(source,'merchant'))parts.push(`Beschreibung: ${source.merchant?.trim()||'Ohne Beschreibung'}`);
 if(Object.hasOwn(source,'category'))parts.push(`Kategorie: ${source.category?.trim()||'Keine Kategorie'}`);
 return parts.length?parts.join(' · '):'Keine änderbaren Angaben vorhanden.';
}
export default function SharedHouseholds({draft=null,onDraftConsumed=()=>{},onSessionChange=()=>{},testLoginProvider=null,onJumpToSection=()=>{},onSectionLayout=()=>{},onAccountsLayout=event=>onSectionLayout('accounts',event)}){
const S=usePanelStyles();const {palette}=useTheme();
const [syncBusy,setSyncBusy]=useState(false),[pendingCount,setPendingCount]=useState(0),[pendingItems,setPendingItems]=useState([]),[syncIssue,setSyncIssue]=useState(null),[userId,setUserId]=useState(null),[restoring,setRestoring]=useState(true),[token,setToken]=useState(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[households,setHouseholds]=useState([]),[name,setName]=useState(''),[selected,setSelected]=useState(null),[personalEntries,setPersonalEntries]=useState([]),[personalName,setPersonalName]=useState(''),[personalAmount,setPersonalAmount]=useState(''),[personalCategory,setPersonalCategory]=useState(''),[personalType,setPersonalType]=useState('expense'),[members,setMembers]=useState([]),[entries,setEntries]=useState([]),[entryName,setEntryName]=useState(''),[entryAmount,setEntryAmount]=useState(''),[entryCategory,setEntryCategory]=useState(''),[entryPrivate,setEntryPrivate]=useState(false);
const [setupCode,setSetupCode]=useState('');
const [oldPassword,setOldPassword]=useState(''),[newPassword,setNewPassword]=useState('');
const [conflictReview,setConflictReview]=useState(null);
const [syncConflicts,setSyncConflicts]=useState([]);
const [recoveryIssue,setRecoveryIssue]=useState(null);
const [offlineQueueCount,setOfflineQueueCount]=useState(null);
const [inviteEmail,setInviteEmail]=useState('');
const [incomingInvites,setIncomingInvites]=useState([]);
const [outgoingInvites,setOutgoingInvites]=useState([]);
const [sharedCompareMode,setSharedCompareMode]=useState('equal');
const [rangeStart,setRangeStart]=useState('2026-11-01'),[rangeEnd,setRangeEnd]=useState('2026-11-30'),[activeRange,setActiveRange]=useState({start:'2026-11-01',end:'2026-11-30'});
const [editing,setEditing]=useState(null),[editAmount,setEditAmount]=useState(''),[editDate,setEditDate]=useState(''),[editMerchant,setEditMerchant]=useState(''),[editCategory,setEditCategory]=useState('');
const personalPending=useRef(null),householdPending=useRef(null),syncLock=useRef(false),selectedRef=useRef(null),blockedConflict=useRef(null);
const pendingPersonalDeletes=useMemo(()=>pendingDeleteEntryIds(pendingItems,'personal_delete',null),[pendingItems]);
const pendingHouseholdDeletes=useMemo(()=>pendingDeleteEntryIds(pendingItems,'household_delete',selected),[pendingItems,selected]);
const api=useMemo(()=>createHouseholdApi(BASE_URL,async()=>token),[token]);
useEffect(()=>{if(token&&userId)onSessionChange({token,userId:String(userId)});else if(!token)onSessionChange(null)},[token,userId,onSessionChange]);
useEffect(()=>{if(!draft)return;setEntryAmount(draft.amount||'');setEntryName(draft.merchant||'');setEntryCategory(draft.category||'');setEntryPrivate(false);onDraftConsumed()},[draft]);
useEffect(()=>{let mounted=true;(async()=>{try{const saved=await SecureStore.getItemAsync(SESSION_KEY);if(!saved)return;const restoredApi=createHouseholdApi(BASE_URL,async()=>saved);const identity=await restoredApi.me();const snapshot=await restoredApi.getSyncSnapshot();
 assertSnapshot(snapshot);
 const allowed=new Set(snapshot.households.map(h=>h.id));
 const byHousehold=Object.create(null);
 for(const group of snapshot.shared_entries){
  if(!allowed.has(group.household_id)||!Array.isArray(group.entries)||Object.hasOwn(byHousehold,group.household_id))throw new Error('Ungültige Haushaltsdaten vom Server');
  byHousehold[group.household_id]=group.entries;
 }
 if(snapshot.households.some(h=>!Object.hasOwn(byHousehold,h.id)))throw new Error('Unvollständiger Haushalts-Snapshot');
 // The authorized snapshot establishes identity and access. A temporary receipt
 // outage must not turn a valid session into a failed login or erase queued writes.
 let receiptIssue=null;
 try{await reconcileReceipts(identity.id,restoredApi)}
 catch(e){if(e?.status===401||e?.status===403)throw e;receiptIssue={status:e?.status||null,message:'Serverbestätigungen konnten nicht geprüft werden. Offene Buchungen bleiben gespeichert.'}}
 // Snapshot acknowledgements are independent of receipt availability.
 await reconcilePending(identity.id,snapshot.personal_entries,byHousehold);
 const pending=await listPending(identity.id);
 // Save only the validated owner ID, never household data or decrypted entries.
 await SecureStore.setItemAsync(LAST_VERIFIED_OWNER_KEY,String(identity.id));
 const restoredConflicts=await listSyncConflicts(identity.id);
 if(mounted){setHouseholds(snapshot.households);setPersonalEntries(snapshot.personal_entries);setPendingItems(pending);setPendingCount(pending.length);setSyncConflicts(restoredConflicts);setSyncIssue(receiptIssue);setUserId(identity.id);setToken(saved)}}catch(e){if(e?.status===401||e?.status===403){await SecureStore.deleteItemAsync(SESSION_KEY).catch(()=>{});await SecureStore.deleteItemAsync(LAST_VERIFIED_OWNER_KEY).catch(()=>{});}
 // When offline, show only an owner-scoped count. No cached household names,
 // financial amounts, private entries or unverified permissions are displayed.
 if(mounted&&e?.status!==401&&e?.status!==403){
  try{const lastOwner=await SecureStore.getItemAsync(LAST_VERIFIED_OWNER_KEY);if(lastOwner&&lastOwner.length<=128)setOfflineQueueCount(await countPending(lastOwner))}catch(_){}
 }
 if(mounted&&e?.message&&e.status!==401&&e.status!==403)Alert.alert('Sitzung nicht wiederhergestellt','Bitte Verbindung prüfen oder erneut anmelden.')}finally{if(mounted)setRestoring(false)}})();return()=>{mounted=false}},[]);
async function perform(action){try{await action()}catch(e){Alert.alert('Verbindung oder Eingabe',e.message)}}
async function clearAccountSession(){
 await SecureStore.deleteItemAsync(SESSION_KEY);
 await SecureStore.deleteItemAsync(LAST_VERIFIED_OWNER_KEY).catch(()=>{});
 setOfflineQueueCount(null);
 setToken(null);setEditing(null);personalPending.current=null;householdPending.current=null;
 setHouseholds([]);selectedRef.current=null;setSelected(null);setEntries([]);setMembers([]);setOutgoingInvites([]);
 setPersonalEntries([]);setUserId(null);setPendingCount(0);setPendingItems([]);
 setSyncIssue(null);setRecoveryIssue(null);setSyncConflicts([]);blockedConflict.current=null;setConflictReview(null);setIncomingInvites([]);setInviteEmail('');setEmail('');setSetupCode('');setOldPassword('');setNewPassword('');setPassword('');
}
async function refreshPending(id=userId){if(!id)return;const items=await listPending(id);const conflicts=await listSyncConflicts(id);setPendingItems(items);setPendingCount(items.length);setSyncConflicts(conflicts)}
async function reload({reconcilePendingWrites=true}={}){
 // Fetch all authorized lists in one server-side permission-checked snapshot.
 // Never merge a removed household with cached entries from a prior membership.
 const snapshot=await api.getSyncSnapshot();
 assertSnapshot(snapshot);
 const allowed=new Set(snapshot.households.map(h=>h.id));
 const byHousehold=Object.create(null);
 for(const group of snapshot.shared_entries){
  if(!allowed.has(group.household_id)||!Array.isArray(group.entries)||Object.hasOwn(byHousehold,group.household_id))throw new Error('Ungültige Haushaltsdaten vom Server');
  byHousehold[group.household_id]=group.entries;
 }
 if(snapshot.households.some(h=>!Object.hasOwn(byHousehold,h.id)))throw new Error('Unvollständiger Haushalts-Snapshot');
 if(userId&&reconcilePendingWrites)await reconcilePending(userId,snapshot.personal_entries,byHousehold);
 setHouseholds(snapshot.households);setPersonalEntries(snapshot.personal_entries);
 // A review of another household must also disappear immediately when membership is revoked.
 setConflictReview(review=>review?.householdId&&!allowed.has(review.householdId)?null:review);
 if(selectedRef.current&&!allowed.has(selectedRef.current)){
  selectedRef.current=null;setSelected(null);setEntries([]);setMembers([]);setConflictReview(null);
 }else if(selectedRef.current)setEntries(byHousehold[selectedRef.current]);
 await refreshPending();
}
async function synchronize(silent=false){
 if(!userId||syncLock.current)return;
 // Foreground retries may now safely skip conflicting entries and continue independent writes.
 // Never automatically rebase or discard a stale operation.
 syncLock.current=true;setSyncBusy(true);
 try{
  // Receipt recovery is part of syncPending's account-locked replay.
  const result=await syncPending(userId,api);
  blockedConflict.current=result.error?.status===409?userId:null;
  setSyncConflicts(result.conflicts||[]);
  setSyncIssue(result.error);
  setRecoveryIssue(result.error?.kind==='receipts'&&/Offline-Vormerkung|Geschützte Buchung|Buchungskennung/.test(result.error.message||'')?'Eine unterbrochene Offline-Buchung muss geprüft werden. Bitte keine App-Daten löschen oder die App neu installieren.':null);
  // A 401 or 403 must not be hidden by a subsequent unauthorized refresh.
  if(result.error?.status!==401&&result.error?.status!==403)await reload();
  if(!silent){
   if(result.error)Alert.alert('Synchronisierung unvollständig',result.sent+' übertragen, '+result.remaining+' offen. '+(result.error.status===401?'Bitte erneut anmelden.':result.error.status===403?'Zugriff auf den Haushalt prüfen.':result.error.status===409?'Buchungskonflikt prüfen. Änderungen nicht automatisch verwerfen.':result.error.status?'Serverfehler prüfen.':'Verbindung prüfen und später erneut versuchen.'));
   else Alert.alert('Synchronisierung',result.sent?result.sent+' vorgemerkte Buchung(en) übertragen.':'Keine vorgemerkten Buchungen.');
  }
 }catch(e){setSyncIssue({status:e.status||null,message:e.message});if(!silent)throw e}
 finally{syncLock.current=false;setSyncBusy(false);try{await refreshPending()}catch(e){setRecoveryIssue('Offline-Buchungen konnten nicht gelesen werden. Bitte App-Daten nicht löschen und später erneut versuchen.')}}
}
useEffect(()=>{
 if(!token||!userId)return;
 // On foreground, retry queued writes; no background upload or persistent polling.
 const subscription=AppState.addEventListener('change',state=>{if(state==='active')synchronize(true)});
 synchronize(true);
 return()=>subscription.remove();
},[token,userId]);
async function inspectConflict(item){
 // Fetch the latest authorized server state; never submit or rewrite an outdated version.
 const snapshot=await api.getSyncSnapshot();
 assertSnapshot(snapshot);
 const personal=item.kind.startsWith('personal');
 const group=personal?null:snapshot.shared_entries.find(g=>g.household_id===item.household_id);
 if(!personal&&!group)throw new Error('Kein Zugriff auf diesen Haushalt. Der Auftrag bleibt erhalten.');
 const entryId=item.payload.entry_id;
 const current=(personal?snapshot.personal_entries:group.entries).find(e=>e.id===entryId)||null;
 setConflictReview({requestId:item.id,kind:item.kind,householdId:item.household_id||null,current,local:item.payload});
}
async function applyReviewedConflict(){
 const review=conflictReview;
 if(!review||!review.kind.endsWith('_update')||!review.current)throw new Error('Nur bestehende Änderungen können neu angewendet werden');
 const original=(await listPending(userId)).find(item=>item.id===review.requestId&&item.kind===review.kind);
 if(!original)throw new Error('Der offene Auftrag ist nicht mehr vorhanden');
 // Compare-and-swap against a fresh authorized snapshot, not the earlier displayed version.
 const snapshot=await api.getSyncSnapshot();
 assertSnapshot(snapshot);
 const personal=original.kind==='personal_update';
 const group=personal?null:snapshot.shared_entries.find(g=>g.household_id===original.household_id);
 if(!personal&&!group)throw new Error('Haushaltsberechtigung entzogen; Auftrag bleibt erhalten');
 const current=(personal?snapshot.personal_entries:group.entries).find(e=>e.id===original.payload.entry_id);
 if(!current||current.version!==review.current.version)throw new Error('Serverstand hat sich erneut geändert. Bitte zuerst neu vergleichen.');
 const changes={...original.payload.changes,expected_version:current.version};
 // Another person's restricted entry may only receive amount/date corrections.
 if(!personal&&!Object.hasOwn(current,'merchant')&&Object.keys(changes).some(key=>!['amount_cents','booked_on','expected_version'].includes(key)))throw new Error('Private Details dürfen nicht übernommen werden');
 const next={request_id:Crypto.randomUUID(),entry_id:original.payload.entry_id,changes};
 // Replace queue metadata atomically; do not risk duplicate queued edits after a crash.
 // A fresh request ID is mandatory because the server deduplicates committed requests.
 await replacePending(userId,original.id,original.kind,original.household_id,next);
 blockedConflict.current=null;
 setConflictReview(null);setSyncConflicts(items=>items.filter(issue=>issue.request_id!==original.id));
 await refreshPending();
 Alert.alert('Änderung neu vorgemerkt','Die neue Version wurde lokal gespeichert. Mit „Jetzt synchronisieren“ kannst du sie übertragen; bei erneuter Änderung wird sie wieder als Konflikt behandelt.');
}
async function discardConflict(item){
 // A destructive local-only action requires confirmation and must not race replay.
 if(syncLock.current)throw new Error('Synchronisierung läuft. Bitte danach erneut versuchen.');
 await discardPending(userId,item.id);
 blockedConflict.current=null;
 setConflictReview(null);setSyncConflicts(items=>items.filter(issue=>issue.request_id!==item.id));
 await refreshPending();
 await reload();
}
async function submitOrQueue(kind,hid,payload){
 if(!userId)throw new Error('Bitte erneut anmelden');
 await enqueuePending(userId,kind,hid,payload);
 await refreshPending();
 // All writes go through the serialized outbox, including the first attempt.
 // A concurrent foreground replay must not race a direct POST.
 const result=await syncPending(userId,api);
 await refreshPending();
 blockedConflict.current=result.error?.status===409?userId:null;
 setSyncConflicts(result.conflicts||[]);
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
async function loadOutgoingInvites(id){
 const role=households.find(h=>h.id===id)?.role;
 if(!['owner','admin'].includes(role)){setOutgoingInvites([]);return}
 setOutgoingInvites(await api.listHouseholdInvitations(id));
}
async function selectHousehold(id){selectedRef.current=id;setSelected(id);setEntries([]);setMembers([]);setOutgoingInvites([]);await Promise.all([loadEntries(id),api.listMembers(id).then(setMembers),loadOutgoingInvites(id)])}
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
const runSyntheticTestLogin=async(selectedUser='1')=>{if(typeof testLoginProvider!=='function')return;const r=await testLoginProvider(selectedUser);if(!r||typeof r.token!=='string'||!r.user?.id)throw new Error('Lokale synthetische Testsitzung ist ungültig');const authenticated=createHouseholdApi(BASE_URL,async()=>r.token);const [list,privateEntries,queued]=await Promise.all([authenticated.listHouseholds(),authenticated.listPersonalEntries(),listPending(r.user.id)]);await SecureStore.setItemAsync(SESSION_KEY,r.token);await SecureStore.setItemAsync(LAST_VERIFIED_OWNER_KEY,String(r.user.id));setOfflineQueueCount(null);setHouseholds(list);setPersonalEntries(privateEntries);setPendingItems(queued);setPendingCount(queued.length);setPassword('');setToken(r.token);setUserId(r.user.id)};
const Button=({label,onPress,testID})=><Pressable testID={testID||`shared-action-${stableId(label)}`} accessibilityRole="button" accessibilityLabel={label} style={S.button} onPress={onPress}><Text style={S.buttonText}>{label}</Text></Pressable>;
return <View>{!restoring&&!token&&typeof testLoginProvider==='function'&&(process.env.EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST==='1'?<><Button label="Synthetisch als Testperson 1 anmelden" onPress={()=>perform(()=>runSyntheticTestLogin('1'))}/><Button label="Synthetisch als Testperson 2 anmelden" onPress={()=>perform(()=>runSyntheticTestLogin('2'))}/></>:<Button label="Synthetisch anmelden (lokaler Test)" onPress={()=>perform(runSyntheticTestLogin)}/>)}<Text style={S.title}>Gemeinsamer Haushalt (Test)</Text><Text style={S.note}>Entwicklungsserver: {BASE_URL}. Nur Testdaten verwenden. Ohne laufenden Server funktioniert dieser Bereich nicht.</Text>
{restoring?<Text style={S.note}>Gespeicherte Anmeldung wird geprüft …</Text>:!token?<>{offlineQueueCount!==null&&<Text style={S.note}>Offline: {offlineQueueCount} lokal vorgemerkte Aufträge aus dem zuletzt online geprüften Konto. Aus Datenschutzgründen werden keine Buchungsdetails oder Haushaltsdaten ohne erneute Serverprüfung angezeigt. Bitte online anmelden.</Text>}<TextInput style={S.input} autoCapitalize="none" keyboardType="email-address" placeholder="E-Mail" value={email} onChangeText={setEmail}/><TextInput style={S.input} placeholder="Testpasswort (mind. 12 Zeichen)" secureTextEntry value={password} onChangeText={setPassword}/><TextInput style={S.input} placeholder="Persönlicher Einrichtungscode (nur bei Registrierung)" secureTextEntry autoCapitalize="none" value={setupCode} onChangeText={setSetupCode}/><Button label="Registrieren" onPress={()=>perform(async()=>{await api.register(email,password,setupCode);setSetupCode('');Alert.alert('Registriert','Bitte jetzt anmelden.')})}/><Button label="Anmelden" onPress={()=>perform(async()=>{const r=await api.login(email,password);const authenticated=createHouseholdApi(BASE_URL,async()=>r.token);const [list,privateEntries,queued]=await Promise.all([authenticated.listHouseholds(),authenticated.listPersonalEntries(),listPending(r.user.id)]);await SecureStore.setItemAsync(SESSION_KEY,r.token);await SecureStore.setItemAsync(LAST_VERIFIED_OWNER_KEY,String(r.user.id));setOfflineQueueCount(null);setHouseholds(list);setPersonalEntries(privateEntries);setPendingItems(queued);setPendingCount(queued.length);setPassword('');setToken(r.token);setUserId(r.user.id)})}/></>:<>
{selected&&<><Button testID="shared-action-gemeinsame-konten-oeffnen" label={'Gemeinsame Konten \u00f6ffnen'} onPress={()=>onJumpToSection('accounts')}/><Button testID="shared-action-gemeinsame-buchungen-oeffnen" label={'Gemeinsame Buchungen \u00f6ffnen'} onPress={()=>onJumpToSection('bookings')}/></>}
{editing&&<View style={S.card}><Text style={S.title}>Buchung bearbeiten (online)</Text><Text style={S.note}>Änderungen benötigen eine Serververbindung.</Text><TextInput style={S.input} placeholder="Betrag (€)" keyboardType="decimal-pad" value={editAmount} onChangeText={setEditAmount}/><TextInput testID="shared-input-bearbeitung-datum" accessibilityLabel="Bearbeitung: Datum JJJJ-MM-TT" style={S.input} placeholder="Datum JJJJ-MM-TT" value={editDate} onChangeText={setEditDate}/>{!editing.restricted&&<><TextInput testID="shared-input-bearbeitung-geschaeft-beschreibung" accessibilityLabel="Bearbeitung: Geschäft oder Beschreibung" style={S.input} placeholder="Geschäft / Beschreibung" value={editMerchant} onChangeText={setEditMerchant}/><TextInput testID="shared-input-bearbeitung-kategorie" accessibilityLabel="Bearbeitung: Kategorie" style={S.input} placeholder="Kategorie" value={editCategory} onChangeText={setEditCategory}/></>}<Button testID="shared-action-anderungen-speichern" label="Änderungen speichern" onPress={()=>perform(saveEdit)}/><Button label="Abbrechen" onPress={()=>setEditing(null)}/></View>}
<Button label="Daten aktualisieren" onPress={()=>perform(reload)}/><Text style={S.note}>Offline vorgemerkt: {pendingCount} Buchung(en). Nur Testdaten: Neue vorgemerkte Buchungsdetails liegen im geschützten Gerätespeicher; die übrige App ist nicht vollständig verschlüsselt.</Text>{recoveryIssue&&<Text style={S.note}>Wiederherstellung prüfen: {recoveryIssue}</Text>}{syncIssue&&<Text style={S.note}>Letzter Synchronisierungsfehler: {syncIssue.status===401?'Sitzung abgelaufen – erneut anmelden':syncIssue.status===403?'Keine Haushaltsberechtigung':syncIssue.status===409?'Versions- oder Buchungskonflikt – offene Änderung prüfen':syncIssue.status?'HTTP '+syncIssue.status:'Keine Verbindung zum Server'}. Die offenen Buchungen bleiben erhalten.</Text>}<Button label={syncBusy?'Synchronisierung läuft …':'Jetzt synchronisieren'} onPress={()=>perform(()=>synchronize(false))}/>{conflictReview&&<View style={S.card}><Text style={S.title}>{conflictReview.kind.endsWith('_delete')?'Löschung prüfen':'Änderung prüfen'} · nur lesen</Text><Text style={S.note}>Der lokale Auftrag wird nicht automatisch überschrieben oder erneut gespeichert. Vergleiche die verständliche Zusammenfassung und entscheide bewusst.</Text><Text style={S.note}>Lokaler Stand: {conflictSummary(conflictReview.local)}</Text>{conflictReview.current?<><Text style={S.note}>Aktueller Serverstand:</Text><Text style={S.note}>{conflictSummary(conflictReview.current)}</Text></>:<Text style={S.note}>Die Buchung ist auf dem Server nicht mehr vorhanden.</Text>}{conflictReview.kind.endsWith('_update')&&conflictReview.current&&<Button label="Eigene Änderung bewusst neu vormerken" onPress={()=>Alert.alert('Änderung neu vormerken?','Die bisherige Änderung wird mit dem zuletzt geprüften Serverstand neu vorgemerkt. Andere zwischenzeitliche Änderungen können dabei überschrieben werden. Vor der Übertragung wird die Version erneut geprüft.',[{text:'Abbrechen',style:'cancel'},{text:'Neu vormerken',onPress:()=>perform(applyReviewedConflict)}])}/>}<Button label="Prüfung schließen – Auftrag behalten" onPress={()=>setConflictReview(null)}/></View>}{pendingItems.map(item=><View key={item.id} style={S.card}><Text>{item.kind.startsWith('personal')?'Privat':'Gemeinsam'} · {item.payload.booked_on} · {(item.payload.amount_cents!==undefined?item.payload.amount_cents/100:item.payload.changes?.amount_cents!==undefined?item.payload.changes.amount_cents/100:null)?.toLocaleString('de-AT',{style:'currency',currency:'EUR'})||'Änderung/Löschung'}</Text><Text style={S.note}>Noch nicht bestätigt</Text>{(syncConflicts.find(issue=>issue.request_id===item.id)||syncIssue?.request_id===item.id)&&<Text style={S.note}>Dieser Auftrag hat die letzte Übertragung blockiert ({syncConflicts.some(issue=>issue.request_id===item.id)?409:syncIssue?.status||'Verbindung'}). Andere offene Aufträge bleiben gespeichert.</Text>}{(item.kind.endsWith('_update')||item.kind.endsWith('_delete'))&&<Button label="Mit aktuellem Serverstand vergleichen" onPress={()=>perform(()=>inspectConflict(item))}/>}<Button label="Offenen Auftrag verwerfen" onPress={()=>Alert.alert('Buchung verwerfen?','Nur die lokale Warteschlange wird bereinigt. Falls der Server sie bereits gespeichert hat, bleibt sie dort erhalten.',[{text:'Abbrechen',style:'cancel'},{text:'Verwerfen',style:'destructive',onPress:()=>perform(async()=>{await discardConflict(item)})}])}/></View>)}
<View style={S.card}><Text style={S.title}>Meine privaten Online-Buchungen</Text>{pendingPersonalDeletes.size>0&&<Text style={S.note}>Löschung vorgemerkt: Die Buchung bleibt sichtbar, bis der Server sie bestätigt. Bei einem Konflikt bitte den Serverstand prüfen.</Text>}<Text style={S.note}>Nur mit deinem Konto sichtbar. Diese Einträge werden separat vom lokalen Buchungsbuch gespeichert.</Text><TextInput testID="shared-input-private-geschaeft-beschreibung" accessibilityLabel="Private Buchung: Geschäft oder Beschreibung" style={S.input} placeholder="Geschäft / Beschreibung" value={personalName} onChangeText={setPersonalName}/><TextInput testID="shared-input-private-betrag" accessibilityLabel="Private Buchung: Betrag in Euro" style={S.input} placeholder="Betrag (€)" keyboardType="decimal-pad" value={personalAmount} onChangeText={setPersonalAmount}/><TextInput testID="shared-input-private-kategorie" accessibilityLabel="Private Buchung: Kategorie" style={S.input} placeholder="Kategorie (optional)" value={personalCategory} onChangeText={setPersonalCategory}/><Button label={personalType==='expense'?'Ausgabe −':'Einnahme +'} onPress={()=>setPersonalType(v=>v==='expense'?'income':'expense')}/><Button label="Private Buchung speichern" onPress={()=>perform(addPersonal)}/>{personalEntries.map(e=><View key={e.id} style={S.card}><Text style={{fontWeight:'700'}}>{(e.amount_cents/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})} · {e.booked_on}</Text><Text>{e.merchant||'Ohne Beschreibung'}{e.category?' · '+e.category:''}</Text><Button testID="shared-action-private-bearbeiten" label="Bearbeiten" onPress={()=>startEdit("personal",e)}/><Button testID="shared-action-private-buchung-loeschen" label="Buchung löschen" onPress={()=>Alert.alert('Buchung löschen?',e.merchant||'Ohne Beschreibung',[{text:'Abbrechen',style:'cancel'},{text:'Löschen',style:'destructive',onPress:()=>perform(()=>queueDelete('personal',e))}])}/></View>)}</View><TextInput style={S.input} placeholder="Neuer Haushaltsname" value={name} onChangeText={setName}/><Button label="Haushalt erstellen" onPress={()=>perform(async()=>{await api.createHousehold(name);setName('');await reload()})}/>
{households.map(h=><Pressable key={h.id} style={S.card} accessibilityRole="button" accessibilityLabel={`${h.name}, ${h.role}`} accessibilityState={{selected:selected===h.id}} onPress={()=>perform(()=>selectHousehold(h.id))}><Text>{h.name} · {h.role}{selected===h.id?' ✓':''}</Text></Pressable>)}
{selected&&<View style={S.card}><Text style={S.title}>Ausgaben im gewählten Zeitraum</Text><Text style={S.note}>Nur bereits synchronisierte gemeinsame Buchungen. Von und bis zählen mit. Private Details werden nicht als Kategorie angezeigt.</Text><Text>Von (JJJJ-MM-TT)</Text><TextInput style={S.input} value={rangeStart} onChangeText={setRangeStart} placeholder="2026-11-01"/><Text>Bis einschließlich (JJJJ-MM-TT)</Text><TextInput style={S.input} value={rangeEnd} onChangeText={setRangeEnd} placeholder="2026-11-30"/><Button label="Zeitraum auswerten" onPress={()=>{const valid=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split('-').map(Number);return y>=1900&&y<=2100&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()};if(!valid(rangeStart)||!valid(rangeEnd)||rangeStart>rangeEnd)return Alert.alert('Zeitraum','Bitte gültige Daten von/bis eingeben.');if(sharedCompareMode==='calendar'){const [y,m,d]=rangeStart.split('-').map(Number);const [ey,em,ed]=rangeEnd.split('-').map(Number);if(d!==1||y!==ey||m!==em||ed!==new Date(Date.UTC(ey,em,0)).getUTCDate())setSharedCompareMode('equal')}setActiveRange({start:rangeStart,end:rangeEnd})}}/><Text style={S.note}>Aktiv: {activeRange.start} bis {activeRange.end}</Text><Text style={S.title}>Vergleichsart</Text><Button label={sharedCompareMode==='equal'?'✓ Gleich viele Tage':'Gleich viele Tage'} onPress={()=>setSharedCompareMode('equal')}/><Button label={sharedCompareMode==='calendar'?'✓ Ganze Kalendermonate':'Ganze Kalendermonate'} onPress={()=>{const [y,m,d]=activeRange.start.split('-').map(Number);const [ey,em,ed]=activeRange.end.split('-').map(Number);if(d!==1||y!==ey||m!==em||ed!==new Date(Date.UTC(ey,em,0)).getUTCDate())return Alert.alert('Monatsvergleich','Wähle einen vollständigen Kalendermonat aus.');setSharedCompareMode('calendar')}}/>{(()=>{const filtered=entries.filter(e=>e.kind==='expense'&&e.booked_on>=activeRange.start&&e.booked_on<=activeRange.end);const total=filtered.reduce((s,e)=>s+(e.amount_cents||0),0);const days=Math.round((Date.UTC(...activeRange.end.split('-').map((v,i)=>i===1?Number(v)-1:Number(v)))-Date.UTC(...activeRange.start.split('-').map((v,i)=>i===1?Number(v)-1:Number(v))))/86400000)+1;let priorEnd=new Date(Date.UTC(...activeRange.start.split('-').map((v,i)=>i===1?Number(v)-1:Number(v)))-86400000).toISOString().slice(0,10);let priorStart=new Date(Date.UTC(...activeRange.start.split('-').map((v,i)=>i===1?Number(v)-1:Number(v)))-days*86400000).toISOString().slice(0,10);if(sharedCompareMode==='calendar'){const [y,m]=activeRange.start.split('-').map(Number);priorStart=new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,10);priorEnd=new Date(Date.UTC(y,m-1,0)).toISOString().slice(0,10)}const earlier=entries.filter(e=>e.kind==='expense'&&e.booked_on>=priorStart&&e.booked_on<=priorEnd);const previousTotal=earlier.reduce((s,e)=>s+(e.amount_cents||0),0);const groups=filtered.reduce((a,e)=>{const label=('category' in e)?(e.category?.trim()||'Noch nicht zugeordnet'):'Private Ausgabe – Details geschützt';a[label]=(a[label]||0)+(e.amount_cents||0);return a},{});const previousGroups=earlier.reduce((a,e)=>{const label=('category' in e)?(e.category?.trim()||'Noch nicht zugeordnet'):'Private Ausgabe – Details geschützt';a[label]=(a[label]||0)+(e.amount_cents||0);return a},{});const categoryNames=[...new Set([...Object.keys(groups),...Object.keys(previousGroups)])].sort((a,b)=>a.localeCompare(b,'de'));return <><Text style={{fontWeight:'700'}}>Gesamtausgaben: {(total/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text><View style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:6,borderBottomWidth:1,borderColor:palette.divider}}><Text style={{fontWeight:'700'}}>Bereich</Text><Text style={{fontWeight:'700'}}>Ausgaben</Text></View>{Object.entries(groups).sort((a,b)=>b[1]-a[1]).map(([label,cents])=><View key={label} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:5,gap:8}}><Text style={{flex:1}}>{label}</Text><Text>{(cents/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text></View>)}{!filtered.length&&<Text style={S.note}>Keine gemeinsamen Ausgaben im ausgewählten Zeitraum.</Text>}<Text style={S.title}>Vergleich mit vorherigem Zeitraum</Text><Text style={S.note}>{priorStart} bis {priorEnd} gegenüber {activeRange.start} bis {activeRange.end} ({sharedCompareMode==='calendar'?'vollständige Kalendermonate':'jeweils '+days+' Tage'})</Text><Text style={{fontWeight:'700'}}>Vorher: {(previousTotal/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})} · Jetzt: {(total/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text><Text>{total===previousTotal?'Ausgaben unverändert':(Math.abs(total-previousTotal)/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})+(total<previousTotal?' weniger ausgegeben':' mehr ausgegeben')}</Text><View style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:6,borderBottomWidth:1,borderColor:palette.divider}}><Text style={{flex:2,fontWeight:'700'}}>Bereich</Text><Text style={{flex:1,textAlign:'right',fontWeight:'700'}}>Vorher</Text><Text style={{flex:1,textAlign:'right',fontWeight:'700'}}>Jetzt</Text></View>{categoryNames.map(label=><View key={'compare-'+label} style={{flexDirection:'row',paddingVertical:5,gap:5}}><Text style={{flex:2}}>{label}</Text><Text style={{flex:1,textAlign:'right'}}>{((previousGroups[label]||0)/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text><Text style={{flex:1,textAlign:'right'}}>{((groups[label]||0)/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text></View>)}<Text style={S.note}>Nur synchronisierte Buchungen. Unterschiedliche Rechnungszeitpunkte können die Ergebnisse beeinflussen.</Text></>})()}</View>}
{selected&&<View style={S.card}><Text style={S.title}>Erfassung nach Person</Text><Text style={S.note}>Diese Übersicht gruppiert synchronisierte Buchungen nach der erfassenden Person. Erfasst von bedeutet nicht zwingend bezahlt von; private Buchungsdetails bleiben geschützt. Für Zahler, Kostenaufteilung und Kostenausgleich nutze den Bereich „Gemeinsame Buchungen“ darunter. Dort werden nur vollständig bestätigte, ausdrücklich aufgeteilte Ausgaben verrechnet; es wird keine Zahlung ausgelöst.</Text><Text style={{fontWeight:'700'}}>Gesamtausgaben: {(entries.filter(e=>e.kind!=='income').reduce((s,e)=>s+(e.amount_cents||0),0)/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text><View style={{flexDirection:'row',justifyContent:'space-between',borderBottomWidth:1,borderColor:palette.divider,paddingVertical:6}}><Text style={{fontWeight:'700'}}>Erfasst von</Text><Text style={{fontWeight:'700'}}>Ausgaben</Text></View>{Object.entries(entries.filter(e=>e.kind!=='income').reduce((acc,e)=>{const key=String(e.author_id||'unbekannt');acc[key]=(acc[key]||0)+(e.amount_cents||0);return acc},{})).map(([id,sum])=><View key={id} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:5}}><Text>{id===String(userId)?'Ich':members.find(m=>String(m.id)===id)?.email||'Mitglied '+id}</Text><Text>{(sum/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})}</Text></View>)}</View>}
{selected&&<View style={S.card}><Text onLayout={event=>onSectionLayout('bookings',event)} style={S.title}>Haushaltsbuchungen</Text>{pendingHouseholdDeletes.size>0&&<Text style={S.note}>Löschung vorgemerkt: Die Buchung bleibt sichtbar, bis der Server sie bestätigt. Bei einem Konflikt bitte den Serverstand prüfen.</Text>}<Text style={S.note}>Gemeinsame Einträge sind für Mitglieder sichtbar. Bei privaten Ausgaben aus gemeinsamen Mitteln zeigt der Server anderen nur Betrag und Datum.</Text><TextInput testID="shared-input-geschaeft-beschreibung" accessibilityLabel="Haushaltsbuchung: Geschäft oder Beschreibung" style={S.input} placeholder="Geschäft / Beschreibung" value={entryName} onChangeText={setEntryName}/><TextInput testID="shared-input-betrag-in" accessibilityLabel="Haushaltsbuchung: Betrag in Euro" style={S.input} placeholder="Betrag in €" keyboardType="decimal-pad" value={entryAmount} onChangeText={setEntryAmount}/><TextInput testID="shared-input-haushalt-kategorie" accessibilityLabel="Haushaltsbuchung: Kategorie" style={S.input} placeholder="Kategorie (optional)" value={entryCategory} onChangeText={setEntryCategory}/><Button label={entryPrivate?'Privat aus gemeinsamem Geld':'Für alle sichtbar'} onPress={()=>setEntryPrivate(v=>!v)}/><Button testID="shared-action-haushaltsbuchung-speichern" label="Haushaltsbuchung speichern" onPress={()=>perform(addEntry)}/><Button label="Buchungen aktualisieren" onPress={()=>perform(()=>loadEntries(selected))}/>{entries.length===0?<Text style={S.note}>Noch keine synthetischen Haushaltsbuchungen.</Text>:entries.map(e=><View key={e.id} style={S.card}><Text style={{fontWeight:'700'}}>{(e.amount_cents/100).toLocaleString('de-AT',{style:'currency',currency:'EUR'})} · {e.booked_on}</Text>{'merchant' in e?<Text>{e.merchant||'Ohne Beschreibung'}{e.category?' · '+e.category:''}</Text>:<Text style={S.note}>Private Ausgabe – Details verborgen</Text>}{(e.author_id===userId||['owner','admin'].includes(households.find(h=>h.id===selected)?.role))&&<><Button testID="shared-action-bearbeiten" label="Bearbeiten" onPress={()=>startEdit("household",e)}/><Button testID="shared-action-haushaltsbuchung-loeschen" label="Haushaltsbuchung löschen" onPress={()=>Alert.alert('Haushaltsbuchung löschen?','Die Buchung wird auf dem Server gelöscht und verschwindet nach der nächsten Aktualisierung auch auf anderen Geräten.',[{text:'Abbrechen',style:'cancel'},{text:'Löschen',style:'destructive',onPress:()=>perform(()=>queueDelete('household',e))}])}/></>}</View>)}</View>}
{selected&&<View style={S.card}><Text style={S.title}>Mitglieder</Text>{members.map(member=><View key={member.id} style={S.card}><Text>{member.email} · {member.role}</Text>{member.role!=='owner'&&['owner','admin'].includes(households.find(h=>h.id===selected)?.role)&&<Button label="Mitglied entfernen" onPress={()=>Alert.alert('Mitglied entfernen?',member.email,[{text:'Abbrechen',style:'cancel'},{text:'Entfernen',style:'destructive',onPress:()=>perform(async()=>{await api.removeMember(selected,member.id);setMembers(await api.listMembers(selected))})}])}/>}</View>)}</View>}
{selected&&['owner','admin'].includes(households.find(h=>h.id===selected)?.role)&&<View style={S.card}><Text style={S.title}>Persönlich einladen</Text><Text style={S.note}>Die eingeladene Person sieht die Einladung nach der Anmeldung in ihrem eigenen Konto.</Text><TextInput style={S.input} placeholder="E-Mail-Adresse der zweiten Person" keyboardType="email-address" autoCapitalize="none" value={inviteEmail} onChangeText={setInviteEmail}/><Button label="Einladung senden" onPress={()=>perform(async()=>{await api.inviteByEmail(selected,inviteEmail.trim());setInviteEmail('');await loadOutgoingInvites(selected);Alert.alert('Einladung erstellt','Die zweite Person kann jetzt ihre Einladungen laden.')})}/>{outgoingInvites.length>0&&<View><Text style={S.note}>Offene Einladungen</Text>{outgoingInvites.map(item=><View key={item.id} style={S.card}><Text>{item.intended_email}</Text><Text style={S.note}>Gültig bis {new Date(item.expires_at).toLocaleString('de-AT')}</Text><Button label={`Einladung für ${item.intended_email} widerrufen`} onPress={()=>Alert.alert('Einladung widerrufen?',item.intended_email,[{text:'Abbrechen',style:'cancel'},{text:'Widerrufen',style:'destructive',onPress:()=>perform(async()=>{await api.revokeInvitation(selected,item.id);await loadOutgoingInvites(selected)})}])}/></View>)}</View>}</View>}
{selected&&<SharedAccountsPanel api={api} householdId={selected} userId={userId} onChanged={()=>perform(async()=>{await reload({reconcilePendingWrites:false});await api.listMembers(selected).then(setMembers)})} onLayout={onAccountsLayout}/>}
{selected&&households.find(h=>h.id===selected)?.role==='owner'&&<View style={S.card}><Text style={S.title}>Haushalt übertragen</Text><Text style={S.note}>Die Übertragung macht die ausgewählte Person zum Eigentümer und dich zum Administrator. Dadurch bleibt der Haushalt ohne Unterbrechung erhalten.</Text>{members.filter(member=>String(member.id)!==String(userId)).map(member=><Button key={member.id} label={`Eigentum an ${member.email} übertragen`} onPress={()=>Alert.alert('Haushalt übertragen?',member.email,[{text:'Abbrechen',style:'cancel'},{text:'Übertragen',onPress:()=>perform(async()=>{await api.transferHouseholdOwnership(selected,member.id);await reload();await api.listMembers(selected).then(setMembers)})}])}/>)}</View>}
{selected&&households.find(h=>h.id===selected)?.role!=='owner'&&<Button label="Haushalt verlassen" onPress={()=>Alert.alert('Haushalt verlassen?', 'Private Daten bleiben in deinem Konto. Gemeinsame Haushaltsdaten sind danach nicht mehr sichtbar.', [{text:'Abbrechen',style:'cancel'},{text:'Verlassen',style:'destructive',onPress:()=>perform(async()=>{await api.leaveHousehold(selected);await reload()})}])}/>}
{selected&&<SharedPlanningPanel api={api} householdId={selected} members={members} userId={userId} onError={e=>{if(e?.status===401||e?.status===403)perform(()=>reload())}}/>}{selected&&<SharedFinancePanel api={api} householdId={selected} members={members} userId={userId} draft={draft} onDraftConsumed={onDraftConsumed} onError={e=>{if(e?.status===401||e?.status===403)perform(()=>reload())}}/>}<Button label="Meine Einladungen laden" onPress={()=>perform(async()=>setIncomingInvites(await api.listInvitations()))}/>
{incomingInvites.map(item=><View key={item.id} style={S.card}><Text>{item.household_name}</Text><Text style={S.note}>Persönliche Einladung für dein Konto</Text><Button label="Einladung annehmen" onPress={()=>perform(async()=>{await api.acceptInvitationById(item.id);setIncomingInvites(await api.listInvitations());await reload()})}/></View>)}

<View style={S.card}><Text style={S.title}>Kontosicherheit · Testbetrieb</Text><Text style={S.note}>Passwortwechsel beendet alle aktiven Sitzungen. Offline ausstehende Buchungen bleiben lokal gespeichert und müssen nach erneuter Anmeldung geprüft werden.</Text><TextInput style={S.input} placeholder="Bisheriges Passwort" secureTextEntry autoCapitalize="none" value={oldPassword} onChangeText={setOldPassword}/><TextInput style={S.input} placeholder="Neues Passwort (mind. 12 Zeichen)" secureTextEntry autoCapitalize="none" value={newPassword} onChangeText={setNewPassword}/><Button label="Passwort ändern und überall abmelden" onPress={()=>Alert.alert('Passwort ändern?','Alle angemeldeten Geräte müssen sich anschließend neu anmelden.',[{text:'Abbrechen',style:'cancel'},{text:'Passwort ändern',onPress:()=>perform(async()=>{await api.changePassword(oldPassword,newPassword);await clearAccountSession();Alert.alert('Passwort geändert','Bitte erneut anmelden.')})}])}/><Button label="Alle Geräte abmelden" onPress={()=>Alert.alert('Alle Sitzungen beenden?','Auch die Anmeldung auf diesem Gerät wird beendet. Nicht synchronisierte Buchungen bleiben lokal gespeichert.',[{text:'Abbrechen',style:'cancel'},{text:'Alle abmelden',style:'destructive',onPress:()=>perform(async()=>{await api.logoutAllDevices();await clearAccountSession();Alert.alert('Abgemeldet','Alle Testsitzungen wurden widerrufen.')})}])}/></View><Button label="Nur dieses Gerät abmelden" onPress={()=>perform(async()=>{try{await api.logout()}finally{await clearAccountSession()}})}/>
</>}
<Text style={S.note}>Hinweis: Hier erfasste private und gemeinsame Online-Buchungen werden über den Entwicklungsserver gespeichert. Die separate lokale Buchungsliste wird noch nicht synchronisiert. Die Sitzung wird verschlüsselt auf dem Gerät gespeichert und beim Neustart geprüft. Serverseitige Testsitzungen laufen nach 24 Stunden ab.</Text>
</View>}

