// Dependency-free preflight for installable mobile app builds.
// This checks repository configuration only; it does not install or build anything.
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

function sameDependencies(left,right){
 const a=left??{},b=right??{};
 if(typeof a!=='object'||typeof b!=='object'||Array.isArray(a)||Array.isArray(b))return false;
 const keys=Object.keys(a),other=Object.keys(b);
 return keys.length===other.length&&keys.every(key=>Object.hasOwn(b,key)&&a[key]===b[key]);
}

export function checkBuildReadiness(root,{platform='all'}={}){
 if(!['all','android','ios'].includes(platform))throw new RangeError('Unbekannte Plattform: '+platform);
 const findings=[];
 const relevant=id=>platform==='all'||['lockfile','expo'].includes(id)||(platform==='android'?id.startsWith('android-'):id.startsWith('ios-'));
 function add(id,ok,detail){if(relevant(id))findings.push({id,status:ok?'PASS':'BLOCKED',detail});}
 let pkg,expo,eas;
 try{
  pkg=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));
  expo=JSON.parse(readFileSync(resolve(root,'app.json'),'utf8')).expo;
  eas=JSON.parse(readFileSync(resolve(root,'eas.json'),'utf8'));
  if(!pkg||typeof pkg!=='object'||Array.isArray(pkg)||!expo||typeof expo!=='object'||Array.isArray(expo)||!eas||typeof eas!=='object'||Array.isArray(eas))
   throw new TypeError('package.json, app.json (expo) und eas.json benötigen JSON-Objekte');
 }catch(error){
  return {ready:false,findings:[{id:'config',status:'BLOCKED',detail:'Konfiguration fehlt oder ist ungültiges JSON: '+error.message}]};
 }
 let validLock=false;
 // npm-shrinkwrap.json takes precedence over package-lock.json in npm.
 // Never fall back to a valid package-lock if a broken shrinkwrap exists.
 const shrinkwrap=resolve(root,'npm-shrinkwrap.json');
 const packageLock=resolve(root,'package-lock.json');
 const selectedLock=existsSync(shrinkwrap)?shrinkwrap:packageLock;
 if(existsSync(selectedLock)){
  try{
   const lock=JSON.parse(readFileSync(selectedLock,'utf8'));
   const rootPackage=lock?.packages?.[''];
   validLock=(Number.isInteger(lock.lockfileVersion)&&lock.lockfileVersion>=2&&lock.name===pkg.name&&lock.version===pkg.version&&typeof rootPackage==='object'&&rootPackage!==null&&rootPackage.name===pkg.name&&rootPackage.version===pkg.version&&sameDependencies(rootPackage.dependencies,pkg.dependencies)&&sameDependencies(rootPackage.devDependencies,pkg.devDependencies)&&sameDependencies(rootPackage.optionalDependencies,pkg.optionalDependencies)&&Object.keys({...pkg.dependencies,...pkg.devDependencies,...pkg.optionalDependencies}).every(name=>{const entry=lock.packages?.['node_modules/'+name];return entry&&typeof entry.version==='string'&&entry.version.length>0;}));
  }catch{validLock=false;}
 }
 add('lockfile',validLock,'npm-Lockdatei (v2+) muss Root-Abhängigkeiten und versionierte Einträge für alle direkten Pakete enthalten; npm ci bleibt erforderlich.');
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
 const platform=process.argv[2]??'all';
 if(!['all','android','ios'].includes(platform)){
  console.error('Aufruf: node scripts/buildPreflight.mjs [android|ios|all]');
  process.exit(2);
 }
 const result=checkBuildReadiness(root,{platform});
 for(const x of result.findings)console.log(`[${x.status}] ${x.id}: ${x.detail}`);
 console.log(result.ready?'Konfiguration bereit für weitere Build-Prüfungen.':'Build-Vorprüfung BLOCKED: keine Build-Freigabe.');
 process.exitCode=result.ready?0:1;
}
