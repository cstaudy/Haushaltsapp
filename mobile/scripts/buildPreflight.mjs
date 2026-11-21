// Dependency-free preflight for installable mobile app builds.
// This checks repository configuration only; it does not install or build anything.
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

export function checkBuildReadiness(root){
 const findings=[];
 function add(id,ok,detail){findings.push({id,status:ok?'PASS':'BLOCKED',detail});}
 let pkg,expo,eas;
 try{
  pkg=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));
  expo=JSON.parse(readFileSync(resolve(root,'app.json'),'utf8')).expo;
  eas=JSON.parse(readFileSync(resolve(root,'eas.json'),'utf8'));
 }catch(error){
  return {ready:false,findings:[{id:'config',status:'BLOCKED',detail:'Konfiguration fehlt oder ist ungültiges JSON: '+error.message}]};
 }
 add('lockfile',existsSync(resolve(root,'package-lock.json'))||existsSync(resolve(root,'npm-shrinkwrap.json')),'Reproduzierbare npm-Installation benötigt eine geprüfte Lockdatei.');
 add('expo',typeof pkg.dependencies?.expo==='string'&&!!expo?.slug,'Expo-Abhängigkeit und App-Slug müssen vorhanden sein.');
 add('android-package',typeof expo?.android?.package==='string'&&/^[a-zA-Z][\w]*(?:\.[a-zA-Z][\w]*)+$/u.test(expo.android.package),'Android-Paketkennung muss gesetzt sein.');
 add('android-preview-apk',eas?.build?.preview?.distribution==='internal'&&eas?.build?.preview?.android?.buildType==='apk','Internes Android-Preview-Profil muss eine APK vorsehen.');
 add('ios-bundle-id',typeof expo?.ios?.bundleIdentifier==='string'&&expo.ios.bundleIdentifier.length>0,'Für den iPhone-Build fehlt eine festgelegte Bundle-ID.');
 add('ios-internal',eas?.build?.['iphone-test']?.distribution==='internal','iPhone-Testprofil muss für interne Verteilung konfiguriert sein; Signierung zusätzlich prüfen.');
 return {ready:findings.every(x=>x.status==='PASS'),findings};
}
const invoked=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked){
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
 const result=checkBuildReadiness(root);
 for(const x of result.findings)console.log(`[${x.status}] ${x.id}: ${x.detail}`);
 console.log(result.ready?'Konfiguration bereit für weitere Build-Prüfungen.':'Build-Vorprüfung BLOCKED: keine Build-Freigabe.');
 process.exitCode=result.ready?0:1;
}
