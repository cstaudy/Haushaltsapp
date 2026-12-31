import {createVaultWriter} from './vault-writer.mjs';
import {decodeLog} from '../core/worklog.mjs';
import {validateTargets} from '../core/calendar.mjs';
import {defaultSchedule,validateSchedule} from '../core/schedule.mjs';
import {validateHistory} from '../core/history.mjs';
import {validateDeadlines} from '../core/deadlines.mjs';
import {validateForecastArchive} from '../core/forecast-archive.mjs';
import {validateSalaryProfiles} from '../core/salary-profile.mjs';
import {validateKvProfiles} from '../core/kv-profile.mjs';
import {emptyBankReconciliationHistory,validateBankReconciliationHistory} from '../core/bank-reconciliation.mjs';
export const emptyState=()=>({version:8,shifts:[],targets:{},schedule:defaultSchedule(),history:{version:1,records:[]},deadlines:[],forecasts:[],salaryProfiles:[],kvProfiles:[],bankPayments:emptyBankReconciliationHistory()});
export function isEmptyState(s){const n=normalizeState(s);return !n.shifts.length&&!Object.keys(n.targets).length&&!n.history.records.length&&!n.deadlines.length&&!n.forecasts.length&&!n.salaryProfiles.length&&!n.kvProfiles.length&&!n.bankPayments.records.length&&JSON.stringify(n.schedule)===JSON.stringify(defaultSchedule());}
export function normalizeState(s){
 const keys=s?.version===1?['version','shifts','targets']:s?.version===2?['version','shifts','targets','schedule','history']:s?.version===3?['version','shifts','targets','schedule','history','deadlines']:s?.version===4?['version','shifts','targets','schedule','history','deadlines','forecasts']:s?.version===5||s?.version===6?['version','shifts','targets','schedule','history','deadlines','forecasts','salaryProfiles']:s?.version===7?['version','shifts','targets','schedule','history','deadlines','forecasts','salaryProfiles','kvProfiles']:['version','shifts','targets','schedule','history','deadlines','forecasts','salaryProfiles','kvProfiles','bankPayments'];
 if(!s||Array.isArray(s)||![1,2,3,4,5,6,7,8].includes(s.version)||Object.keys(s).length!==keys.length||keys.some(k=>!Object.hasOwn(s,k)))throw Error('Unbekanntes mobiles Speicherformat');
 return {version:8,shifts:decodeLog(JSON.stringify({version:1,shifts:s.shifts})),targets:validateTargets(s.targets),schedule:s.version===1?defaultSchedule():validateSchedule(s.schedule),history:s.version===1?{version:1,records:[]}:validateHistory(s.history),deadlines:s.version>=3?validateDeadlines(s.deadlines):[],forecasts:s.version>=4?validateForecastArchive(s.forecasts):[],salaryProfiles:s.version>=5?validateSalaryProfiles(s.salaryProfiles,s.version===5):[],kvProfiles:s.version>=7?validateKvProfiles(s.kvProfiles):[],bankPayments:s.version>=8?validateBankReconciliationHistory(s.bankPayments):emptyBankReconciliationHistory()};
}
export function keyStatement(password){
 if(typeof password!=='string'||password.length<12||password.length>128||/[\u0000-\u001f\u007f]/.test(password)||!password.trim())throw Error('Passphrase: 12–128 Zeichen, ohne Steuerzeichen');
 return "PRAGMA key = '"+password.replace(/'/g,"''")+"';";
}
// SQLite factory injected for testing. Never fall back to plaintext. The key must be
// supplied before any user database pages are accessed. No password is persisted.
export async function openStore(open,password){
 const key=keyStatement(password);let db;
 try {
  db=await open();
  const cipher=await db.getFirstAsync('PRAGMA cipher_version');
  if(typeof cipher?.cipher_version!=='string'||!cipher.cipher_version.trim())throw Error('SQLCipher fehlt. Speicherung gesperrt.');
  await db.execAsync(key);
  await db.getFirstAsync('SELECT count(*) AS n FROM sqlite_master');
  await db.execAsync('CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL);');
  await db.runAsync('INSERT OR IGNORE INTO app_state(id,revision,payload) VALUES(1,0,?)',JSON.stringify(emptyState()));
  const row=await db.getFirstAsync('SELECT revision,payload FROM app_state WHERE id=1');
  if(!row||!Number.isSafeInteger(row.revision)||row.revision<0)throw Error('Speicher ungültig');
  return createVaultWriter({initialState:JSON.parse(row.payload),initialRevision:row.revision,
   normalize:normalizeState,isEmpty:isEmptyState,
   update:(payload,expected)=>db.runAsync('UPDATE app_state SET payload=?,revision=revision+1 WHERE id=1 AND revision=?',payload,expected),
   close:()=>db.closeAsync()});

 }catch(err){if(db)try{await db.closeAsync()}catch{};if(err?.message==='SQLCipher fehlt. Speicherung gesperrt.')throw err;throw Error('Tresor konnte nicht geöffnet werden. Passphrase oder Datenbank prüfen.');}
}
