import React,{useMemo,useState} from 'react';
import {View,Text,TextInput,Pressable,Alert,StyleSheet} from 'react-native';
import {createHouseholdApi} from './householdApi';
const BASE_URL=process.env.EXPO_PUBLIC_API_URL||'http://127.0.0.1:8787';
const S=StyleSheet.create({input:{borderWidth:1,borderColor:'#ddd',borderRadius:10,padding:12,marginVertical:5},button:{backgroundColor:'#176b51',padding:13,borderRadius:10,marginVertical:6},buttonText:{color:'#fff',fontWeight:'700',textAlign:'center'},card:{padding:13,backgroundColor:'#f4f6f5',borderRadius:10,marginVertical:6},note:{color:'#667',fontSize:13,lineHeight:19},title:{fontSize:18,fontWeight:'700',marginTop:12}});
export default function SharedHouseholds(){
const [token,setToken]=useState(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[households,setHouseholds]=useState([]),[name,setName]=useState(''),[selected,setSelected]=useState(null),[invite,setInvite]=useState(''),[generated,setGenerated]=useState('');
const api=useMemo(()=>createHouseholdApi(BASE_URL,async()=>token),[token]);
async function perform(action){try{await action()}catch(e){Alert.alert('Verbindung oder Eingabe',e.message)}}
async function reload(){setHouseholds(await api.listHouseholds())}
const Button=({label,onPress})=><Pressable style={S.button} onPress={onPress}><Text style={S.buttonText}>{label}</Text></Pressable>;
return <View><Text style={S.title}>Gemeinsamer Haushalt (Test)</Text><Text style={S.note}>Entwicklungsserver: {BASE_URL}. Nur Testdaten verwenden. Ohne laufenden Server funktioniert dieser Bereich nicht.</Text>
{!token?<><TextInput style={S.input} autoCapitalize="none" keyboardType="email-address" placeholder="E-Mail" value={email} onChangeText={setEmail}/><TextInput style={S.input} placeholder="Testpasswort (mind. 12 Zeichen)" secureTextEntry value={password} onChangeText={setPassword}/><Button label="Registrieren" onPress={()=>perform(async()=>{await api.register(email,password);Alert.alert('Registriert','Bitte jetzt anmelden.')})}/><Button label="Anmelden" onPress={()=>perform(async()=>{const r=await api.login(email,password);setToken(r.token);setHouseholds(await createHouseholdApi(BASE_URL,async()=>r.token).listHouseholds())})}/></>:<>
<Button label="Haushalte aktualisieren" onPress={()=>perform(reload)}/><TextInput style={S.input} placeholder="Neuer Haushaltsname" value={name} onChangeText={setName}/><Button label="Haushalt erstellen" onPress={()=>perform(async()=>{await api.createHousehold(name);setName('');await reload()})}/>
{households.map(h=><Pressable key={h.id} style={S.card} onPress={()=>setSelected(h.id)}><Text>{h.name} · {h.role}{selected===h.id?' ✓':''}</Text></Pressable>)}
{selected&&<Button label="Einladungscode erstellen" onPress={()=>perform(async()=>{const r=await api.createInviteCode(selected);setGenerated(r.development_token||'');Alert.alert('Testcode erstellt','Code unten kopieren und auf dem zweiten Gerät eingeben.')})}/>}
{generated?<View style={S.card}><Text selectable>{generated}</Text><Text style={S.note}>Nur für lokale Entwicklung; läuft nach 15 Minuten ab.</Text></View>:null}
<TextInput style={S.input} placeholder="Einladungscode eingeben" autoCapitalize="none" value={invite} onChangeText={setInvite}/>
<Button label="Einladung prüfen" onPress={()=>perform(async()=>{const r=await api.previewInvite(invite);Alert.alert('Einladung',r.household_name)})}/>
<Button label="Einladung annehmen" onPress={()=>perform(async()=>{await api.acceptInvite(invite);setInvite('');await reload()})}/>
<Button label="Abmelden" onPress={()=>perform(async()=>{await api.logout();setToken(null);setHouseholds([]);setSelected(null)})}/>
</>}
<Text style={S.note}>Hinweis: Diese Demo synchronisiert noch keine lokalen Buchungen. Die Sitzung wird nicht dauerhaft gespeichert.</Text>
</View>}
