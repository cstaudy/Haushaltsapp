import React,{useCallback,useEffect,useState} from 'react';
import {Alert,Pressable,StyleSheet,Text,TextInput as NativeTextInput,View} from 'react-native';

const S=StyleSheet.create({card:{padding:13,backgroundColor:'#f4f6f5',borderRadius:10,marginVertical:6},input:{borderWidth:1,borderColor:'#ddd',borderRadius:10,padding:12,marginVertical:5},button:{backgroundColor:'#176b51',padding:11,borderRadius:10,marginVertical:5},danger:{backgroundColor:'#8f2f2f',padding:11,borderRadius:10,marginVertical:5},buttonText:{color:'#fff',fontWeight:'700',textAlign:'center'},title:{fontSize:18,fontWeight:'700',marginTop:12},note:{color:'#667',fontSize:13,lineHeight:19}});
const stableId=value=>String(value||'field').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'field';
const TextInput=({testID,accessibilityLabel,placeholder,...props})=><NativeTextInput {...props} testID={testID||`shared-account-input-${stableId(accessibilityLabel||placeholder)}`} accessibilityLabel={accessibilityLabel||placeholder}/>;

function cents(value){
  const normalized=String(value||'').trim().replace(',','.');
  if(!/^[-]?\d{1,9}(\.\d{1,2})?$/.test(normalized))return null;
  const parsed=Math.round(Number(normalized)*100);
  return Number.isSafeInteger(parsed)&&Math.abs(parsed)<=100000000000?parsed:null;
}

function money(value){return (value/100).toLocaleString('de-DE',{style:'currency',currency:'EUR'});}

export default function SharedAccountsPanel({api,householdId,userId,onChanged=()=>{}}){
  const [accounts,setAccounts]=useState([]);
  const [name,setName]=useState('');
  const [balance,setBalance]=useState('');
  const [asOf,setAsOf]=useState(new Date().toISOString().slice(0,10));
  const [visibility,setVisibility]=useState('private');
  const [editing,setEditing]=useState(null);
  const [issue,setIssue]=useState(null);
  const [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{const next=await api.listHouseholdAccounts(householdId);if(!Array.isArray(next))throw new Error('Ungültiges Kontenformat');setAccounts(next)},[api,householdId]);
  useEffect(()=>{let mounted=true;load().catch(e=>{if(mounted)setIssue(e.message)});return()=>{mounted=false}},[load]);
  async function perform(action){setBusy(true);setIssue(null);try{await action();await load();onChanged()}catch(e){setIssue(e.message||'Konto konnte nicht geändert werden')}finally{setBusy(false)}}
  function reset(){setName('');setBalance('');setAsOf(new Date().toISOString().slice(0,10));setVisibility('private');setEditing(null)}
  function startEdit(account){setEditing(account.id);setName(account.name);setBalance((account.balance_cents/100).toFixed(2).replace('.',','));setAsOf(account.as_of);setVisibility(account.visibility)}
  function save(){
    const parsed=cents(balance);if(!name.trim()||name.trim().length>100||parsed===null||!/^\d{4}-\d{2}-\d{2}$/.test(asOf))throw new Error('Bitte Kontoname, Betrag und Datum prüfen');
    const current=editing?accounts.find(item=>item.id===editing):null;
    const payload={name:name.trim(),balance_cents:parsed,as_of:asOf,visibility, ...(current?{expected_version:current.version}:{})};
    return perform(async()=>{if(current)await api.updateHouseholdAccount(householdId,current.id,payload);else await api.createHouseholdAccount(householdId,payload);reset()});
  }
  return <View style={S.card}>
    <Text style={S.title}>Private und gemeinsame Konten</Text>
    <Text style={S.note}>Private Konten sieht nur die erstellende Person. Gemeinsame Konten erscheinen bei allen Haushaltsmitgliedern. Änderungen werden versionsgeschützt übertragen.</Text>
    {issue&&<Text style={S.note}>Kontenfehler: {issue}</Text>}
    {accounts.map(account=><View key={account.id} style={S.card}>
      <Text style={{fontWeight:'700'}}>{account.name} · {money(account.balance_cents)}</Text>
      <Text>{account.visibility==='shared'?'Gemeinsam sichtbar':'Privat'} · Stand {account.as_of}{account.owner_id===userId?' · von mir angelegt':''}</Text>
      {(account.owner_id===userId||account.visibility==='shared')&&<Pressable testID={`shared-account-edit-${account.id}`} accessibilityRole="button" accessibilityLabel="Konto bearbeiten" style={S.button} disabled={busy} onPress={()=>startEdit(account)}><Text style={S.buttonText}>Konto bearbeiten</Text></Pressable>}
      {account.owner_id===userId&&<Pressable testID={`shared-account-share-${account.id}`} accessibilityRole="button" accessibilityLabel={account.visibility==='shared'?'Privat machen':'Für Haushalt freigeben'} style={S.button} disabled={busy} onPress={()=>perform(()=>api.updateHouseholdAccount(householdId,account.id,{visibility:account.visibility==='shared'?'private':'shared',expected_version:account.version}))}><Text style={S.buttonText}>{account.visibility==='shared'?'Privat machen':'Für Haushalt freigeben'}</Text></Pressable>}
      {(account.owner_id===userId||account.visibility==='shared')&&<Pressable testID={`shared-account-delete-${account.id}`} accessibilityRole="button" accessibilityLabel="Konto löschen" style={S.danger} disabled={busy} onPress={()=>Alert.alert('Konto löschen?',`${account.name} wird für diesen Haushalt gelöscht.`,[{text:'Abbrechen',style:'cancel'},{text:'Löschen',style:'destructive',onPress:()=>perform(()=>api.deleteHouseholdAccount(householdId,account.id,account.version))}])}><Text style={S.buttonText}>Konto löschen</Text></Pressable>}
    </View>)}
    {!accounts.length&&<Text style={S.note}>Noch kein Haushaltskonto angelegt.</Text>}
    <Text style={S.title}>{editing?'Konto ändern':'Konto hinzufügen'}</Text>
    <TextInput style={S.input} placeholder="Kontoname" value={name} onChangeText={setName}/>
    <TextInput style={S.input} placeholder="Saldo in €" keyboardType="decimal-pad" value={balance} onChangeText={setBalance}/>
    <TextInput style={S.input} placeholder="Stand JJJJ-MM-TT" value={asOf} onChangeText={setAsOf}/>
    <Pressable testID="shared-account-visibility" accessibilityRole="button" accessibilityLabel={visibility==='private'?'Privat, antippen zum Freigeben':'Gemeinsam, antippen zum Einschränken'} style={S.button} disabled={busy} onPress={()=>setVisibility(value=>value==='private'?'shared':'private')}><Text style={S.buttonText}>{visibility==='private'?'Privat (antippen zum Freigeben)':'Gemeinsam (antippen zum Einschränken)'}</Text></Pressable>
    <Pressable testID={editing?'shared-account-save-edit':'shared-account-create'} accessibilityRole="button" accessibilityLabel={editing?'Änderungen speichern':'Konto anlegen'} style={S.button} disabled={busy} onPress={()=>perform(save)}><Text style={S.buttonText}>{editing?'Änderungen speichern':'Konto anlegen'}</Text></Pressable>
    {editing&&<Pressable testID="shared-account-cancel" accessibilityRole="button" accessibilityLabel="Abbrechen" style={S.button} disabled={busy} onPress={reset}><Text style={S.buttonText}>Abbrechen</Text></Pressable>}
  </View>;
}
