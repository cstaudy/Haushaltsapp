import {existsSync,readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
export function checkLocalSetup(root){
 const checks=[];
 const add=(id,ok,detail)=>checks.push({id,ok,detail});
 let pkg;
 try{pkg=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));}
 catch(e){return {ready:false,checks:[{id:'package',ok:false,detail:'package.json fehlt oder ist ungültig: '+e.message}]};}
 add('expo-entry',pkg.main==='expo/AppEntry','Expo-Einstieg: '+(pkg.main||'nicht angegeben'));
 const lockPath=resolve(root,'package-lock.json');
 let lock=null;
 if(existsSync(lockPath))try{lock=JSON.parse(readFileSync(lockPath,'utf8'));}catch{}
 const lockValid=Boolean(lock&&lock.lockfileVersion>=2&&lock.packages?.['']?.name===pkg.name);
 add('lockfile',lockValid,'npm-Lockdatei '+(lockValid?'vorhanden und Projektname passend':'fehlt, ungültig oder gehört zu anderem Projekt'));
 const modules=existsSync(resolve(root,'node_modules','expo','package.json'));
 add('expo-installed',modules,'Expo lokal '+(modules?'installiert':'nicht installiert'));
 const app=existsSync(resolve(root,'App.js'));
 add('app-entry',app,'mobile/App.js '+(app?'vorhanden':'fehlt'));
 return {ready:checks.every(c=>c.ok),checks};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
 const result=checkLocalSetup(root);
 for(const c of result.checks)console.log((c.ok?'[PASS] ':'[BLOCKED] ')+c.id+': '+c.detail);
 console.log(result.ready?'Bereit für: npm start (Gerätetest noch offen).':'Lokale Startvoraussetzungen fehlen. Bitte keine erfolgreiche App-Abnahme daraus ableiten.');
 process.exitCode=result.ready?0:1;
}
