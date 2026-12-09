'use strict';
// Dependency-free DEVELOPMENT backend. Node.js 22+ required.
const http = require('node:http');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const {createSharedFinanceEndpoints}=require('./shared-finance-endpoints');
const sharedFinanceStore=require('./shared-finance-store');
const sharedPlanningStore=require('./shared-planning-store');
const {createPersistentCloudStorage}=require('./cloud-storage/persistent.cjs');
const {createS3ObjectStore}=require('./cloud-storage/s3-object-store.cjs');
const {createCloudBackupHttpRoutes}=require('./cloud-storage/http-routes.cjs');
const sharedFinanceEnabled=process.env.SHARED_FINANCE_EXPERIMENTAL==='1';
const PORT = Number(process.env.PORT || 8787);
const db = new DatabaseSync(process.env.DB_PATH || path.join(__dirname, 'dev.sqlite'));
db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS profiles(user_id TEXT PRIMARY KEY REFERENCES users(id),display_name TEXT NOT NULL DEFAULT '',locale TEXT NOT NULL DEFAULT 'de-DE',updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS households(id TEXT PRIMARY KEY,name TEXT NOT NULL,created_by TEXT NOT NULL REFERENCES users(id));
CREATE TABLE IF NOT EXISTS members(household_id TEXT NOT NULL REFERENCES households(id),user_id TEXT NOT NULL REFERENCES users(id),role TEXT NOT NULL CHECK(role IN ('owner','admin','member')),PRIMARY KEY(household_id,user_id));
CREATE TABLE IF NOT EXISTS household_accounts(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),owner_id TEXT NOT NULL REFERENCES users(id),name TEXT NOT NULL,balance_cents INTEGER NOT NULL,as_of TEXT NOT NULL,visibility TEXT NOT NULL CHECK(visibility IN ('private','shared')),version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS invitations(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),invited_by TEXT NOT NULL REFERENCES users(id),intended_email TEXT,token_hash TEXT UNIQUE NOT NULL,expires_at INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',accepted_by TEXT);
CREATE TABLE IF NOT EXISTS personal_entries(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES users(id),amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,merchant TEXT,category TEXT);
CREATE TABLE IF NOT EXISTS household_entries(id TEXT PRIMARY KEY,household_id TEXT NOT NULL REFERENCES households(id),author_id TEXT NOT NULL REFERENCES users(id),visibility TEXT NOT NULL CHECK(visibility IN ('shared','private_shared_funds')),amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL,merchant TEXT,category TEXT,notes TEXT);
CREATE TABLE IF NOT EXISTS request_dedup(user_id TEXT NOT NULL,request_key TEXT NOT NULL,payload_hash TEXT NOT NULL,entry_id TEXT NOT NULL,PRIMARY KEY(user_id,request_key));
CREATE INDEX IF NOT EXISTS idx_entries_household ON household_entries(household_id);
CREATE INDEX IF NOT EXISTS idx_invites_token ON invitations(token_hash);`);
if(sharedFinanceEnabled)sharedFinanceStore.migrateSharedFinanceV1(db);
if(sharedFinanceEnabled)sharedPlanningStore.migrateSharedPlanningV1(db);
// Migrate existing development databases without dropping entries.
for(const table of ['personal_entries','household_entries']){
 if(!db.prepare(`PRAGMA table_info(${table})`).all().some(column=>column.name==='version'))
  db.exec(`ALTER TABLE ${table} ADD COLUMN version INTEGER NOT NULL DEFAULT 1`);
 if(!db.prepare(`PRAGMA table_info(${table})`).all().some(column=>column.name==='creation_request_id'))
  db.exec(`ALTER TABLE ${table} ADD COLUMN creation_request_id TEXT`);
}
const uid=()=>crypto.randomUUID();
const token=()=>crypto.randomBytes(32).toString('base64url');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const email=s=>String(s||'').trim().toLowerCase();
// Optional closed two-person pilot: set BOTH email addresses before starting the server.
const pilotRaw=process.env.PILOT_ALLOWED_EMAILS;
const pilotEmails=pilotRaw===undefined?null:pilotRaw.split(',').map(x=>x.trim().toLowerCase());
if(pilotEmails&&(!pilotEmails.every(x=>/^\S+@\S+\.\S+$/.test(x))||pilotEmails.length!==2||new Set(pilotEmails).size!==2))throw Error('PILOT_ALLOWED_EMAILS requires exactly two distinct valid email addresses');
const pilotAllowed=e=>!pilotEmails||pilotEmails.includes(e);
// A known email address alone is not proof of ownership. Require distinct setup secrets.
const pilotSetupRaw=process.env.PILOT_SETUP_CODES;
const pilotSetupCodes=pilotSetupRaw===undefined?null:pilotSetupRaw.split(',');
if(pilotEmails&&(!pilotSetupCodes||pilotSetupCodes.length!==2||pilotSetupCodes.some(x=>x.length<24)||new Set(pilotSetupCodes).size!==2))throw Error('PILOT_SETUP_CODES requires two different secrets of at least 24 characters');
const validPilotSetup=(e,code)=>{
 if(!pilotEmails)return true;
 const i=pilotEmails.indexOf(e);
 if(i<0||typeof code!=='string')return false;
 const expected=Buffer.from(pilotSetupCodes[i]);const actual=Buffer.from(code);
 return expected.length===actual.length&&crypto.timingSafeEqual(expected,actual);
};
// A reachable pilot server must never silently fall back to open registration.
// Explicit single-origin browser pilot access. This does not make the API production-ready.
const pilotWebOrigin=process.env.PILOT_WEB_ORIGIN||null;
if(pilotWebOrigin){
 let parsed;
 try{parsed=new URL(pilotWebOrigin)}catch{throw Error('PILOT_WEB_ORIGIN must be an absolute URL')}
 const local=parsed.hostname==='localhost'||parsed.hostname==='127.0.0.1';
 if(!['https:','http:'].includes(parsed.protocol)||(!local&&parsed.protocol!=='https:')||parsed.origin!==pilotWebOrigin||parsed.username||parsed.password||parsed.pathname!=='/'||parsed.search||parsed.hash)
  throw Error('PILOT_WEB_ORIGIN must be an exact HTTPS origin (HTTP only for localhost)');
}
const bindHost=process.env.DEV_HOST||'127.0.0.1';
const loopbackHosts=new Set(['127.0.0.1','localhost','::1']);
if(!loopbackHosts.has(bindHost)&&!pilotEmails)throw Error('Refusing network exposure without PILOT_ALLOWED_EMAILS (exactly two addresses)');
if(!loopbackHosts.has(bindHost)&&process.env.PILOT_BEHIND_HTTPS_PROXY!=='1')throw Error('Refusing network exposure without explicit HTTPS reverse-proxy acknowledgement (PILOT_BEHIND_HTTPS_PROXY=1)');
// An ephemeral filesystem silently loses user accounts, invitations and shared entries on restart.
// Refuse remote pilots unless the operator explicitly confirms a durable DB_PATH and backups.
if(!loopbackHosts.has(bindHost)){
 if(!process.env.DB_PATH||!path.isAbsolute(process.env.DB_PATH)||process.env.PILOT_DURABLE_STORAGE_CONFIRMED!=='1')
  throw Error('Remote pilot requires an absolute DB_PATH and PILOT_DURABLE_STORAGE_CONFIRMED=1 (persistent disk and backup plan)');
 if(!pilotWebOrigin)throw Error('Remote browser pilot requires PILOT_WEB_ORIGIN (exact HTTPS origin)');
}



const hashPassword=p=>{const salt=crypto.randomBytes(16);return `${salt.toString('hex')}:${crypto.scryptSync(p,salt,64).toString('hex')}`};
const checkPassword=(p,h)=>{const [salt,hex]=h.split(':');const a=crypto.scryptSync(p,Buffer.from(salt,'hex'),64),b=Buffer.from(hex,'hex');return a.length===b.length&&crypto.timingSafeEqual(a,b)};
const query=(sql,...params)=>db.prepare(sql).get(...params);
const all=(sql,...params)=>db.prepare(sql).all(...params);
const run=(sql,...params)=>db.prepare(sql).run(...params);
// This access path exists only for the isolated synthetic mobile UI test. It
// is enabled by an explicit development flag, an exact test branch, and a
// loopback-bound server. The app receives only a short-lived bearer token;
// database and object-storage credentials remain server-process secrets.
const cloudUiTestEnabled=process.env.CLOUD_BACKUP_TEST_LOGIN_ENABLED==='1'&&
 process.env.MOBILE_CLOUD_UI_TEST==='1'&&
 process.env.CLOUD_BACKUP_FEATURE_ENABLED==='1'&&
 process.env.CLOUD_STORAGE_EXPERIMENTAL==='1'&&
 process.env.CLOUD_STORAGE_BRANCH==='dev-cloud-storage'&&
 process.env.CLOUD_STORAGE_BRANCH_ID==='br-quiet-base-bgggo9zw'&&
 process.env.NEON_PROJECT_ID==='green-rice-05247782'&&
 process.env.NODE_ENV!=='production'&&loopbackHosts.has(bindHost);
const twoUserUiTestEnabled=process.env.MOBILE_TWO_USER_UI_TEST==='1'&&process.env.NODE_ENV!=='production'&&loopbackHosts.has(bindHost);
const syntheticCloudUiEmail='synthetic-cloud-ui@example.invalid';
const syntheticUiSessionTtlMs=24*60*60*1000;
let syntheticCloudUiRecoveryKey=null;
function cloudUiTestRequest(req){return (cloudUiTestEnabled||twoUserUiTestEnabled)&&req.headers['x-haushaltsapp-cloud-test']==='1'}
function issueSyntheticCloudUiSession(index=null){
 if(index==='1'||index==='2'){
  const users=['1','2'].map(value=>{const e=`synthetic-household-user-${value}@example.invalid`;let u=query('SELECT id,email FROM users WHERE email=?',e);if(!u){const id=uid();const bootstrapSecret=crypto.randomBytes(32).toString('base64url');run('INSERT INTO users VALUES(?,?,?,?)',id,e,hashPassword(bootstrapSecret),new Date().toISOString());u={id,email:e}}return u});
  let household=query("SELECT id FROM households WHERE name='Synthetic two-user household'");
  if(!household){const id=uid();run('INSERT INTO households VALUES(?,?,?)',id,'Synthetic two-user household',users[0].id);run('INSERT INTO members VALUES(?,?,?)',id,users[0].id,'owner');run('INSERT INTO members VALUES(?,?,?)',id,users[1].id,'member');household={id}}
  const user=users[Number(index)-1];const bearer=token();run('INSERT INTO sessions VALUES(?,?,?)',digest(bearer),user.id,Date.now()+syntheticUiSessionTtlMs);return {token:bearer,user:{id:user.id,email:user.email}};
 }
 let user=query('SELECT id,email FROM users WHERE email=?',syntheticCloudUiEmail);
 if(!user){const id=uid();const bootstrapSecret=crypto.randomBytes(32).toString('base64url');run('INSERT INTO users VALUES(?,?,?,?)',id,syntheticCloudUiEmail,hashPassword(bootstrapSecret),new Date().toISOString());user={id,email:syntheticCloudUiEmail}}
 const bearer=token();run('INSERT INTO sessions VALUES(?,?,?)',digest(bearer),user.id,Date.now()+syntheticUiSessionTtlMs);
 return {token:bearer,user:{id:user.id,email:user.email}};
}
const fail=(status,message)=>{const e=new Error(message);e.status=status;throw e};
const requireString=(v,max=120)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const dateOk=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v};
const amountOk=v=>Number.isSafeInteger(v)&&v!==0&&Math.abs(v)<=100000000000;
const requestKeyOk=v=>v===undefined||(typeof v==='string'&&/^[A-Za-z0-9_-]{16,100}$/.test(v));
function createOnce(userId,key,scope,payload,insert){
 if(!key)return insert();
 const hash=digest(JSON.stringify([scope,payload]));
 db.exec('BEGIN IMMEDIATE');
 try{
  const old=query('SELECT payload_hash,entry_id FROM request_dedup WHERE user_id=? AND request_key=?',userId,key);
  if(old){if(old.payload_hash!==hash)fail(409,'Anfrageschlüssel bereits für andere Daten verwendet');db.exec('COMMIT');return {id:old.entry_id,duplicate:true}}
  const result=insert();
  run('INSERT INTO request_dedup VALUES(?,?,?,?)',userId,key,hash,result.id);
  db.exec('COMMIT');return result;
 }catch(e){db.exec('ROLLBACK');throw e}
}
function updateOnce(userId,key,scope,payload,apply){
 if(!key)return apply();
 const hash=digest(JSON.stringify([scope,payload]));
 db.exec('BEGIN IMMEDIATE');
 try{
  const old=query('SELECT payload_hash,entry_id FROM request_dedup WHERE user_id=? AND request_key=?',userId,key);
  if(old){if(old.payload_hash!==hash)fail(409,'Anfrageschlüssel bereits für andere Daten verwendet');db.exec('COMMIT');return {id:old.entry_id,duplicate:true}}
  const result=apply();
  run('INSERT INTO request_dedup VALUES(?,?,?,?)',userId,key,hash,result.id);
  db.exec('COMMIT');return result;
 }catch(e){db.exec('ROLLBACK');throw e}
}
function deleteOnce(userId,key,scope,expectedVersion,check,remove){
 if(!requestKeyOk(key)||!versionOk(expectedVersion))fail(400,'Anfrageschlüssel und Buchungsversion erforderlich');
 const hash=digest(JSON.stringify([scope,expectedVersion]));
 db.exec('BEGIN IMMEDIATE');
 try{
  const previous=key&&query('SELECT payload_hash,entry_id FROM request_dedup WHERE user_id=? AND request_key=?',userId,key);
  if(previous){
   if(previous.payload_hash!==hash)fail(409,'Anfrageschlüssel bereits für andere Daten verwendet');
   check(true);
   db.exec('COMMIT');
   return {id:previous.entry_id,deleted:true,duplicate:true};
  }
  check(false);
  const result=remove();
  if(!result.changes)fail(409,'Buchung wurde zwischenzeitlich geändert. Bitte aktualisieren.');
  const id=scope.split(':').at(-1);
  if(key)run('INSERT INTO request_dedup VALUES(?,?,?,?)',userId,key,hash,id);
  db.exec('COMMIT');
  return {id,deleted:true};
 }catch(e){db.exec('ROLLBACK');throw e}
}
const versionOk=v=>Number.isSafeInteger(v)&&v>=1;
const optionalText=(v,max)=>v===undefined||v===null||(typeof v==='string'&&v.length<=max);
const limits=new Map();
function throttle(key,max=20,windowMs=60000){const now=Date.now(),item=limits.get(key);if(!item||item.until<now){limits.set(key,{count:1,until:now+windowMs});return}if(++item.count>max)fail(429,'Zu viele Versuche. Bitte später erneut versuchen.')}
function auth(req){const match=/^Bearer (\S+)$/.exec(req.headers.authorization||'');if(!match)fail(401,'Anmeldung erforderlich');const session=query('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?',digest(match[1]),Date.now());if(!session)fail(401,'Sitzung ungültig oder abgelaufen');if(pilotEmails){const account=query('SELECT email FROM users WHERE id=?',session.user_id);if(!account||!pilotAllowed(account.email))fail(403,'Testzugang nicht freigegeben')}return session.user_id}
const cloudTransportEnabled=process.env.CLOUD_BACKUP_FEATURE_ENABLED==='1'&&process.env.CLOUD_STORAGE_EXPERIMENTAL==='1'&&process.env.CLOUD_STORAGE_BRANCH==='dev-cloud-storage'&&process.env.NODE_ENV!=='production';
let cloudBackupApi=null;
let cloudBackupRoutes=null;
if(cloudTransportEnabled){
 const objectStore=createS3ObjectStore(process.env);
 cloudBackupApi=createPersistentCloudStorage({env:process.env,enabled:true,authenticate:request=>auth(request.req),objectStore});
 cloudBackupRoutes=createCloudBackupHttpRoutes({cloudApi:cloudBackupApi,authenticate:auth});
}
function membership(householdId,userId){const m=query('SELECT role FROM members WHERE household_id=? AND user_id=?',householdId,userId);if(!m)fail(403,'Kein Zugriff auf diesen Haushalt');return m}
const accountVisibilityOk=value=>value==='private'||value==='shared';
const accountBalanceOk=value=>Number.isSafeInteger(value)&&Math.abs(value)<=100000000000;
function accountDTO(account,userId){if(account.visibility==='private'&&account.owner_id!==userId)return null;return {id:account.id,household_id:account.household_id,owner_id:account.owner_id,name:account.name,balance_cents:account.balance_cents,as_of:account.as_of,visibility:account.visibility,version:account.version};}
const sharedFinanceApi=sharedFinanceEnabled?createSharedFinanceEndpoints({db,getMembership:(actorId,householdId)=>{const rows=all('SELECT user_id FROM members WHERE household_id=? ORDER BY user_id',householdId);const current=rows.find(x=>x.user_id===actorId);return current?{members:rows.map(x=>x.user_id),role:membership(householdId,actorId).role}:null}}):null;
function admin(householdId,userId){const m=membership(householdId,userId);if(!['owner','admin'].includes(m.role))fail(403,'Administratorberechtigung erforderlich')}
function entryDTO(e,userId){if(e.visibility==='private_shared_funds'&&e.author_id!==userId)return {id:e.id,amount_cents:e.amount_cents,booked_on:e.booked_on,version:e.version};return {id:e.id,amount_cents:e.amount_cents,booked_on:e.booked_on,version:e.version,merchant:e.merchant,category:e.category,notes:e.notes,visibility:e.visibility,author_id:e.author_id,...(e.author_id===userId&&e.request_id?{request_id:e.request_id}:{})}}
function send(res,status,data){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...(res.pilotCorsOrigin?{'access-control-allow-origin':res.pilotCorsOrigin,'vary':'Origin'}:{})});res.end(JSON.stringify(data))}
function body(req){return new Promise((resolve,reject)=>{let s='';req.on('data',c=>{s+=c;if(s.length>20000){reject(Object.assign(new Error('Anfrage zu groß'),{status:413}));req.destroy()}});req.on('end',()=>{try{resolve(s?JSON.parse(s):{})}catch{reject(Object.assign(new Error('Ungültiges JSON'),{status:400}))}});req.on('error',reject)})}
async function handler(req,res){try{
 const requestOrigin=req.headers.origin;
 if(requestOrigin){
  if(!pilotWebOrigin||requestOrigin!==pilotWebOrigin)fail(403,'Browser-Ursprung nicht freigegeben');
  res.pilotCorsOrigin=pilotWebOrigin;
 }
 if(req.method==='OPTIONS'){
  if(!requestOrigin||req.headers['access-control-request-method']===undefined)fail(403,'Preflight nicht erlaubt');
  const method=req.headers['access-control-request-method'];
  const planPreflight=sharedFinanceEnabled&&/^\/households\/[^/]+\/joint-plan$/.test(new URL(req.url,'http://localhost').pathname);
  const allowedMethods=['GET','POST','PATCH','DELETE',...(planPreflight?['PUT']:[])];
  if(!allowedMethods.includes(method))fail(405,'Methode nicht erlaubt');
  const requestedHeaders=String(req.headers['access-control-request-headers']||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
  const allowedHeaders=['authorization','content-type'];
  if(twoUserUiTestEnabled)allowedHeaders.push('x-haushaltsapp-cloud-test');
  if(requestedHeaders.some(h=>!allowedHeaders.includes(h)))fail(403,'Header nicht erlaubt');
  res.writeHead(204,{'access-control-allow-origin':pilotWebOrigin,'access-control-allow-methods':allowedMethods.join(', '),'access-control-allow-headers':allowedHeaders.map(h=>h==='x-haushaltsapp-cloud-test'?'X-Haushaltsapp-Cloud-Test':h==='authorization'?'Authorization':'Content-Type').join(', '),'access-control-max-age':'600','vary':'Origin','cache-control':'no-store'});
  return res.end();
 }
 const url=new URL(req.url,'http://localhost');const p=url.pathname,m=req.method;
 if(cloudBackupRoutes&&await cloudBackupRoutes.handle({req,res,path:p,method:m}))return;
 if(m==='GET'&&p==='/health')return send(res,200,{ok:true,mode:'development'});
 const b=['POST','PATCH','PUT','DELETE'].includes(m)?await body(req):{};
 const ip=req.socket.remoteAddress||'unknown';
 if(m==='GET'&&p==='/test/login'&&cloudUiTestRequest(req)){const requested=new URL(req.url,'http://localhost').searchParams.get('user');if(requested!==null&&!['1','2'].includes(requested))fail(400,'Synthetische Testperson ungültig');return send(res,200,issueSyntheticCloudUiSession(requested));}
 if(m==='POST'&&p==='/auth/register'){
  throttle('register:'+ip,8,60000);const e=email(b.email);if(!/^\S+@\S+\.\S+$/.test(e)||e.length>254||typeof b.password!=='string'||b.password.length<12||b.password.length>256)fail(400,'Gültige E-Mail und Passwort mit mindestens 12 Zeichen erforderlich');
  if(!pilotAllowed(e)||!validPilotSetup(e,b.setup_code))fail(403,'Testzugang oder persönlicher Einrichtungscode ungültig');if(query('SELECT id FROM users WHERE email=?',e))fail(409,'E-Mail bereits registriert');const id=uid();run('INSERT INTO users VALUES(?,?,?,?)',id,e,hashPassword(b.password),new Date().toISOString());return send(res,201,{id,email:e});
 }
 if(m==='POST'&&p==='/auth/login'){
  throttle('login:'+ip,12,60000);if(!pilotAllowed(email(b.email)))fail(403,'Testzugang nicht freigegeben');const u=query('SELECT * FROM users WHERE email=?',email(b.email));if(!u||typeof b.password!=='string'||!checkPassword(b.password,u.password_hash))fail(401,'Ungültige Zugangsdaten');const t=token();run('INSERT INTO sessions VALUES(?,?,?)',digest(t),u.id,Date.now()+24*3600*1000);return send(res,200,{token:t,user:{id:u.id,email:u.email}});
 }
 const userId=auth(req);
 if(m==='GET'&&p==='/test/recovery-key'&&cloudUiTestRequest(req)){
  if(!syntheticCloudUiRecoveryKey)syntheticCloudUiRecoveryKey=crypto.randomBytes(32).toString('base64url');
  return send(res,200,{recoveryKey:syntheticCloudUiRecoveryKey});
 }
 if(m==='POST'&&p==='/auth/logout'){const t=req.headers.authorization.slice(7);run('DELETE FROM sessions WHERE token_hash=?',digest(t));return send(res,200,{ok:true})}
 if(m==='POST'&&p==='/auth/logout-all'){
  const result=run('DELETE FROM sessions WHERE user_id=?',userId);
  return send(res,200,{ok:true,revoked_sessions:result.changes});
 }
 if(m==='POST'&&p==='/auth/change-password'){
  throttle('change-password:'+userId,5,3600000);
  if(typeof b.current_password!=='string'||typeof b.new_password!=='string'||b.new_password.length<12||b.new_password.length>256||b.current_password===b.new_password)fail(400,'Aktuelles und neues, anderes Passwort (mindestens 12 Zeichen) erforderlich');
  const account=query('SELECT password_hash FROM users WHERE id=?',userId);
  if(!account||!checkPassword(b.current_password,account.password_hash))fail(403,'Aktuelles Passwort ungültig');
  db.exec('BEGIN IMMEDIATE');
  try{
   run('UPDATE users SET password_hash=? WHERE id=?',hashPassword(b.new_password),userId);
   run('DELETE FROM sessions WHERE user_id=?',userId);
   db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e}
  return send(res,200,{ok:true,login_required:true});
 }
 if(m==='GET'&&p==='/me'){const u=query('SELECT id,email FROM users WHERE id=?',userId);return send(res,200,u)}
 if(m==='GET'&&p==='/profile'){
  run("INSERT OR IGNORE INTO profiles(user_id,display_name,locale,updated_at) VALUES(?,?,?,?)",userId,'','de-DE',new Date().toISOString());
  return send(res,200,query('SELECT user_id,display_name,locale,updated_at FROM profiles WHERE user_id=?',userId));
 }
 if(m==='PATCH'&&p==='/profile'){
  if(b.display_name!==undefined&&(!requireString(b.display_name,80)))fail(400,'Anzeigename ungueltig');
  if(b.locale!==undefined&&(!['de-DE','en-US'].includes(b.locale)))fail(400,'Sprache ungueltig');
  const current=query('SELECT display_name,locale FROM profiles WHERE user_id=?',userId)||{display_name:'',locale:'de-DE'};
  const displayName=b.display_name===undefined?current.display_name:b.display_name.trim();
  const locale=b.locale===undefined?current.locale:b.locale;
  run("INSERT INTO profiles(user_id,display_name,locale,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,locale=excluded.locale,updated_at=excluded.updated_at",userId,displayName,locale,new Date().toISOString());
  return send(res,200,query('SELECT user_id,display_name,locale,updated_at FROM profiles WHERE user_id=?',userId));
 }
 if(m==='POST'&&p==='/households'){
  if(!requireString(b.name,100))fail(400,'Haushaltsname fehlt');const id=uid();db.exec('BEGIN IMMEDIATE');try{if(pilotEmails&&query('SELECT 1 FROM households LIMIT 1'))fail(409,'Im privaten Test ist nur ein gemeinsamer Haushalt erlaubt');run('INSERT INTO households VALUES(?,?,?)',id,b.name.trim(),userId);run('INSERT INTO members VALUES(?,?,?)',id,userId,'owner');db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}return send(res,201,{id,name:b.name.trim()});
 }
 if(m==='GET'&&p==='/households')return send(res,200,all('SELECT h.id,h.name,m.role FROM households h JOIN members m ON m.household_id=h.id WHERE m.user_id=?',userId));
 if(sharedFinanceApi){
  let sharedMatch=p.match(/^\/households\/([^/]+)\/shared-bookings$/);
  if(sharedMatch){const hid=sharedMatch[1];if(m==='POST'){if(!requestKeyOk(b.request_id))fail(400,'Anfrageschlüssel erforderlich');const entry={...b.entry,author_id:userId};return send(res,201,sharedFinanceApi.create({actorId:userId,householdId:hid,requestId:b.request_id,entry}))}if(m==='GET')return send(res,200,sharedFinanceApi.summary({actorId:userId,householdId:hid}))}
  sharedMatch=p.match(/^\/households\/([^/]+)\/shared-bookings\/([^/]+)\/approve$/);
  if(sharedMatch&&m==='POST')return send(res,200,sharedFinanceApi.approve({actorId:userId,householdId:sharedMatch[1],bookingId:sharedMatch[2],expectedVersion:b.expected_version}));
  sharedMatch=p.match(/^\/households\/([^/]+)\/shared-bookings\/([^/]+)$/);
  if(sharedMatch&&m==='PATCH')return send(res,200,sharedFinanceApi.update({actorId:userId,householdId:sharedMatch[1],bookingId:sharedMatch[2],requestId:b.request_id,expectedVersion:b.expected_version,changes:b.changes||{}}));
 }
 if(sharedFinanceEnabled){
  const planMatch=p.match(/^\/households\/([^/]+)\/joint-plan$/);
  if(planMatch){const hid=planMatch[1];const memberRows=all('SELECT user_id FROM members WHERE household_id=? ORDER BY user_id',hid);const memberIds=memberRows.map(row=>row.user_id);membership(hid,userId);if(m==='GET')return send(res,200,sharedPlanningStore.getSharedPlan({db,householdId:hid,members:memberIds}));if(m==='PUT')return send(res,200,sharedPlanningStore.saveSharedPlan({db,actorId:userId,householdId:hid,members:memberIds,requestId:b.request_id,expectedVersion:b.expected_version,contributionCents:b.contribution_cents,budgets:b.budgets}))}
 }
 // Read-only acknowledgement of already committed idempotent mutations.
 // This is not an entry lookup: only request IDs created by the authenticated account are visible.
 // A receipt survives a successful deletion and a lost HTTP response.
 if(m==='POST'&&p==='/sync/receipts'){
  const keys=b.request_ids;
  if(!Array.isArray(keys)||keys.length>100||keys.some(k=>typeof k!=='string'||!requestKeyOk(k))||new Set(keys).size!==keys.length)fail(400,'Bis zu 100 eindeutige Anfrageschlüssel erforderlich');
  const acknowledged=keys.filter(k=>!!query('SELECT 1 FROM request_dedup WHERE user_id=? AND request_key=?',userId,k));
  return send(res,200,{acknowledged});
 }
 // Authenticated read-only snapshot for explicit two-device pilot refresh.
 // Do not include invitations, other members' personal data, or hidden shared-entry metadata.
 if(m==='GET'&&p==='/sync/snapshot'){
  const households=all('SELECT h.id,h.name,m.role FROM households h JOIN members m ON m.household_id=h.id WHERE m.user_id=? ORDER BY h.id',userId);
  const personal_entries=all('SELECT e.id,e.amount_cents,e.booked_on,e.version,e.merchant,e.category,e.creation_request_id request_id FROM personal_entries e WHERE e.owner_id=? ORDER BY e.booked_on DESC',userId);
  const shared_entries=households.map(h=>({household_id:h.id,entries:all('SELECT e.*,e.creation_request_id request_id FROM household_entries e WHERE e.household_id=? ORDER BY e.booked_on DESC',h.id).map(e=>entryDTO(e,userId))}));
  const household_accounts=households.map(h=>({household_id:h.id,accounts:all('SELECT * FROM household_accounts WHERE household_id=? ORDER BY name,id',h.id).map(a=>accountDTO(a,userId)).filter(Boolean)}));
  return send(res,200,{snapshot_version:2,personal_entries,households,shared_entries,household_accounts});
 }

 let match=p.match(/^\/households\/([^/]+)\/invitations$/);
 if(m==='POST'&&match){const hid=match[1];admin(hid,userId);throttle('invite:'+userId,10,3600000);const method=b.method;if(!['email','code'].includes(method))fail(400,'method muss email oder code sein');const target=method==='email'?email(b.email):null;if(method==='email'&&(!/^\S+@\S+\.\S+$/.test(target)||target.length>254))fail(400,'Gültige E-Mail erforderlich');if(pilotEmails&&(method!=='email'||!pilotAllowed(target)))fail(403,'Nur persönliche Einladungen an die beiden Testkonten erlaubt');const t=token(),id=uid(),ttl=method==='email'?48*3600*1000:15*60*1000,expires=Date.now()+ttl;run('INSERT INTO invitations(id,household_id,invited_by,intended_email,token_hash,expires_at) VALUES(?,?,?,?,?,?)',id,hid,userId,target,digest(t),expires);return send(res,201,pilotEmails?{id,expires_at:new Date(expires).toISOString(),notice:'Einladung erscheint im angemeldeten Posteingang der eingeladenen Person.'}:{id,expires_at:new Date(expires).toISOString(),development_token:t,notice:'Nur Entwicklungsmodus: Token nicht produktiv in API-Antworten ausgeben. E-Mail-Versand fehlt.'})}
 if(m==='GET'&&match){const hid=match[1];admin(hid,userId);return send(res,200,all("SELECT i.id,i.intended_email,i.expires_at FROM invitations i WHERE i.household_id=? AND i.status='pending' AND i.expires_at>? ORDER BY i.expires_at DESC",hid,Date.now()).map(i=>({id:i.id,intended_email:i.intended_email,expires_at:new Date(i.expires_at).toISOString()})))}
 if(m==='GET'&&p==='/invitations/inbox'){
  if(!pilotEmails&&!twoUserUiTestEnabled)fail(404,'Nur im geschlossenen Pilot verfügbar');
  const u=query('SELECT email FROM users WHERE id=?',userId);
  return send(res,200,all("SELECT i.id,h.name household_name,i.expires_at FROM invitations i JOIN households h ON h.id=i.household_id WHERE i.intended_email=? AND i.status='pending' AND i.expires_at>? ORDER BY i.expires_at DESC",u.email,Date.now()));
 }
 if(m==='POST'&&p==='/invitations/accept-by-id'){
  if(!pilotEmails&&!twoUserUiTestEnabled)fail(404,'Nur im geschlossenen Pilot verfügbar');
  throttle('accept:'+userId,20,60000);
  if(typeof b.id!=='string')fail(400,'Einladung fehlt');
  db.exec('BEGIN IMMEDIATE');
  try{
   const i=query('SELECT * FROM invitations WHERE id=?',b.id);
   if(!i||i.status!=='pending'||i.expires_at<=Date.now())fail(410,'Einladung abgelaufen oder bereits verwendet');
   const u=query('SELECT email FROM users WHERE id=?',userId);
   if(i.intended_email!==u.email)fail(403,'Einladung ist für ein anderes Konto bestimmt');
   if(query('SELECT COUNT(*) n FROM members WHERE household_id=?',i.household_id).n>=2)fail(403,'Testhaushalt ist auf zwei Mitglieder begrenzt');
   if(query('SELECT 1 FROM members WHERE household_id=? AND user_id=?',i.household_id,userId))fail(409,'Bereits Mitglied');
   run('INSERT INTO members VALUES(?,?,?)',i.household_id,userId,'member');
   run("UPDATE invitations SET status='accepted',accepted_by=? WHERE id=?",userId,i.id);
   db.exec('COMMIT');return send(res,200,{household_id:i.household_id,joined:true});
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 if(m==='POST'&&p==='/invitations/preview'){
  throttle('preview:'+ip,30,60000);if(typeof b.token!=='string')fail(400,'Token fehlt');const i=query('SELECT i.*,h.name FROM invitations i JOIN households h ON h.id=i.household_id WHERE i.token_hash=?',digest(b.token));if(!i||i.status!=='pending'||i.expires_at<=Date.now())fail(404,'Einladung nicht verfügbar');const u=query('SELECT email FROM users WHERE id=?',userId);if(i.intended_email&&i.intended_email!==u.email)fail(403,'Einladung ist für ein anderes Konto bestimmt');return send(res,200,{household_name:i.name,expires_at:new Date(i.expires_at).toISOString()});
 }
 if(m==='POST'&&p==='/invitations/accept'){
  throttle('accept:'+userId,20,60000);if(typeof b.token!=='string')fail(400,'Token fehlt');db.exec('BEGIN IMMEDIATE');try{const i=query('SELECT * FROM invitations WHERE token_hash=?',digest(b.token));if(!i||i.status!=='pending'||i.expires_at<=Date.now())fail(410,'Einladung abgelaufen oder bereits verwendet');const u=query('SELECT email FROM users WHERE id=?',userId);if(i.intended_email&&i.intended_email!==u.email)fail(403,'Einladung ist für ein anderes Konto bestimmt');if(pilotEmails){if(!pilotAllowed(u.email))fail(403,'Testzugang nicht freigegeben');const count=query('SELECT COUNT(*) n FROM members WHERE household_id=?',i.household_id).n;if(count>=2)fail(403,'Testhaushalt ist auf zwei Mitglieder begrenzt')}if(query('SELECT 1 FROM members WHERE household_id=? AND user_id=?',i.household_id,userId))fail(409,'Bereits Mitglied');run('INSERT INTO members VALUES(?,?,?)',i.household_id,userId,'member');run("UPDATE invitations SET status='accepted',accepted_by=? WHERE id=?",userId,i.id);db.exec('COMMIT');return send(res,200,{household_id:i.household_id,joined:true})}catch(e){db.exec('ROLLBACK');throw e}
 }
 match=p.match(/^\/households\/([^/]+)\/invitations\/([^/]+)\/revoke$/);
 if(m==='POST'&&match){admin(match[1],userId);const r=run("UPDATE invitations SET status='revoked' WHERE id=? AND household_id=? AND status='pending'",match[2],match[1]);if(!r.changes)fail(404,'Offene Einladung nicht gefunden');return send(res,200,{revoked:true})}
 match=p.match(/^\/households\/([^/]+)\/members$/);
 if(m==='GET'&&match){membership(match[1],userId);return send(res,200,all('SELECT u.id,u.email,m.role FROM members m JOIN users u ON u.id=m.user_id WHERE m.household_id=?',match[1]))}
 match=p.match(/^\/households\/([^/]+)\/members\/([^/]+)$/);
 if(m==='DELETE'&&match){
  const hid=match[1],target=match[2];admin(hid,userId);
  const member=query('SELECT role FROM members WHERE household_id=? AND user_id=?',hid,target);
  if(!member)fail(404,'Mitglied nicht gefunden');
  if(member.role==='owner')fail(409,'Eigentümer kann nicht entfernt werden');
  if(member.role==='admin'&&membership(hid,userId).role!=='owner')fail(403,'Nur Eigentümer dürfen Administratoren entfernen');
  run('DELETE FROM members WHERE household_id=? AND user_id=?',hid,target);
  return send(res,200,{removed:true});
 }
 match=p.match(/^\/households\/([^/]+)\/accounts$/);
 if(m==='GET'&&match){const hid=match[1];membership(hid,userId);return send(res,200,all('SELECT * FROM household_accounts WHERE household_id=? ORDER BY name,id',hid).map(a=>accountDTO(a,userId)).filter(Boolean))}
 if(m==='POST'&&match){
  const hid=match[1];membership(hid,userId);
  if(!requireString(b.name,100)||!accountBalanceOk(b.balance_cents)||!dateOk(b.as_of)||!accountVisibilityOk(b.visibility))fail(400,'Ungültige Kontodaten');
  const id=uid();const createdAt=new Date().toISOString();run('INSERT INTO household_accounts(id,household_id,owner_id,name,balance_cents,as_of,visibility,version,created_at) VALUES(?,?,?,?,?,?,?,1,?)',id,hid,userId,b.name.trim(),b.balance_cents,b.as_of,b.visibility,createdAt);
  return send(res,201,accountDTO(query('SELECT * FROM household_accounts WHERE id=?',id),userId));
 }
 match=p.match(/^\/households\/([^/]+)\/accounts\/([^/]+)$/);
 if(m==='PATCH'&&match){
  const hid=match[1],accountId=match[2];const role=membership(hid,userId);const current=query('SELECT * FROM household_accounts WHERE id=? AND household_id=?',accountId,hid);if(!current)fail(404,'Konto nicht gefunden');
  if(current.owner_id!==userId&&!['owner','admin'].includes(role.role))fail(403,'Keine Berechtigung für dieses Konto');
  if(!versionOk(b.expected_version))fail(400,'Kontoversion erforderlich');
  const name=b.name===undefined?current.name:b.name, balance=b.balance_cents===undefined?current.balance_cents:b.balance_cents, asOf=b.as_of===undefined?current.as_of:b.as_of, visibility=b.visibility===undefined?current.visibility:b.visibility;
  if(!requireString(name,100)||!accountBalanceOk(balance)||!dateOk(asOf)||!accountVisibilityOk(visibility))fail(400,'Ungültige Kontodaten');
  const result=run('UPDATE household_accounts SET name=?,balance_cents=?,as_of=?,visibility=?,version=version+1 WHERE id=? AND household_id=? AND version=?',name.trim(),balance,asOf,visibility,accountId,hid,b.expected_version);if(!result.changes)fail(409,'Konto wurde zwischenzeitlich geändert. Bitte aktualisieren.');
  return send(res,200,accountDTO(query('SELECT * FROM household_accounts WHERE id=?',accountId),userId));
 }
 if(m==='DELETE'&&match){
  const hid=match[1],accountId=match[2];const role=membership(hid,userId);const current=query('SELECT * FROM household_accounts WHERE id=? AND household_id=?',accountId,hid);if(!current)fail(404,'Konto nicht gefunden');if(current.owner_id!==userId&&!['owner','admin'].includes(role.role))fail(403,'Keine Berechtigung für dieses Konto');if(!versionOk(b.expected_version))fail(400,'Kontoversion erforderlich');const result=run('DELETE FROM household_accounts WHERE id=? AND household_id=? AND version=?',accountId,hid,b.expected_version);if(!result.changes)fail(409,'Konto wurde zwischenzeitlich geändert. Bitte aktualisieren.');return send(res,200,{deleted:true,id:accountId});
 }
 match=p.match(/^\/households\/([^/]+)\/transfer$/);
 if(m==='POST'&&match){
  const hid=match[1];const role=membership(hid,userId);if(role.role!=='owner')fail(403,'Nur der Eigentümer darf den Haushalt übertragen');if(typeof b.user_id!=='string')fail(400,'Zielmitglied fehlt');if(b.user_id===userId)fail(400,'Neuer Eigentümer muss ein anderes Mitglied sein');membership(hid,b.user_id);db.exec('BEGIN IMMEDIATE');try{run("UPDATE members SET role='admin' WHERE household_id=? AND user_id=?",hid,userId);run("UPDATE members SET role='owner' WHERE household_id=? AND user_id=?",hid,b.user_id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}return send(res,200,{transferred:true,owner_id:b.user_id,target_role:'owner'});
 }
 match=p.match(/^\/households\/([^/]+)\/leave$/);
 if(m==='POST'&&match){const hid=match[1],role=membership(hid,userId).role;if(role==='owner')fail(409,'Eigentümer muss Haushalt erst übertragen oder auflösen');run('DELETE FROM members WHERE household_id=? AND user_id=?',hid,userId);return send(res,200,{left:true})}
 if(m==='POST'&&p==='/personal-entries'){
  if(!amountOk(b.amount_cents)||!dateOk(b.booked_on)||!optionalText(b.merchant,120)||!optionalText(b.category,80)||!requestKeyOk(b.request_id))fail(400,'Ungültiger Betrag, Datum, Text oder Anfrageschlüssel');const payload=[b.amount_cents,b.booked_on,b.merchant||null,b.category||null];const result=createOnce(userId,b.request_id,'personal',payload,()=>{const id=uid();run('INSERT INTO personal_entries(id,owner_id,amount_cents,booked_on,merchant,category,creation_request_id) VALUES(?,?,?,?,?,?,?)',id,userId,...payload,b.request_id||null);return {id}});return send(res,result.duplicate?200:201,result)}
 if(m==='GET'&&p==='/personal-entries')return send(res,200,all('SELECT e.id,e.amount_cents,e.booked_on,e.version,e.merchant,e.category,e.creation_request_id request_id FROM personal_entries e WHERE e.owner_id=? ORDER BY e.booked_on DESC',userId));
 match=p.match(/^\/personal-entries\/([^/]+)$/);
 if(m==='PATCH'&&match){
  if(!requestKeyOk(b.request_id))fail(400,'Ungültiger Anfrageschlüssel');
  if(!query('SELECT 1 FROM personal_entries WHERE id=? AND owner_id=?',match[1],userId))fail(404,'Buchung nicht gefunden');
  const payload=[b.expected_version,b.amount_cents,b.booked_on,b.merchant,b.category];
  const result=updateOnce(userId,b.request_id,'personal_update:'+match[1],payload,()=>{
  const current=query('SELECT * FROM personal_entries WHERE id=? AND owner_id=?',match[1],userId);
  if(!current)fail(404,'Buchung nicht gefunden');
  if(!versionOk(b.expected_version))fail(400,'Buchungsversion erforderlich');
  const amount=b.amount_cents===undefined?current.amount_cents:b.amount_cents;
  const booked=b.booked_on===undefined?current.booked_on:b.booked_on;
  const merchant=b.merchant===undefined?current.merchant:b.merchant;
  const category=b.category===undefined?current.category:b.category;
  if(!amountOk(amount)||!dateOk(booked)||!optionalText(merchant,120)||!optionalText(category,80))fail(400,'Ungültige Buchungsdaten');
  const updated=run('UPDATE personal_entries SET amount_cents=?,booked_on=?,merchant=?,category=?,version=version+1 WHERE id=? AND owner_id=? AND version=?',amount,booked,merchant,category,match[1],userId,b.expected_version);
  if(!updated.changes)fail(409,'Buchung wurde zwischenzeitlich geändert. Bitte aktualisieren.');
  return {id:match[1],updated:true,version:b.expected_version+1};
  });
  return send(res,200,result);
 }
 match=p.match(/^\/personal-entries\/([^/]+)\/delete$/);
 if(m==='POST'&&match){
  const id=match[1];
  const result=deleteOnce(userId,b.request_id,'personal_delete:'+id,b.expected_version,
   replay=>{if(!replay&&!query('SELECT 1 FROM personal_entries WHERE id=? AND owner_id=?',id,userId))fail(404,'Buchung nicht gefunden')},
   ()=>run('DELETE FROM personal_entries WHERE id=? AND owner_id=? AND version=?',id,userId,b.expected_version));
  return send(res,200,result);
 }
 match=p.match(/^\/personal-entries\/([^/]+)$/);
 if(m==='DELETE'&&match){const result=run('DELETE FROM personal_entries WHERE id=? AND owner_id=?',match[1],userId);if(!result.changes)fail(404,'Buchung nicht gefunden');return send(res,200,{deleted:true})}
 match=p.match(/^\/households\/([^/]+)\/entries\/([^/]+)$/);
 if(m==='PATCH'&&match){
  if(!requestKeyOk(b.request_id))fail(400,'Ungültiger Anfrageschlüssel');
  const hid=match[1],id=match[2];
  const permission=membership(hid,userId).role;
  const existingEntry=query('SELECT author_id,visibility FROM household_entries WHERE household_id=? AND id=?',hid,id);
  if(!existingEntry)fail(404,'Buchung nicht gefunden');
  if(existingEntry.author_id!==userId&&!['owner','admin'].includes(permission))fail(403,'Keine Berechtigung zum Bearbeiten');
  if(existingEntry.visibility==='private_shared_funds'&&existingEntry.author_id!==userId&&Object.keys(b).some(k=>!['amount_cents','booked_on','expected_version','request_id'].includes(k)))fail(403,'Private Details dürfen nicht bearbeitet werden');
  const payload=[b.expected_version,b.amount_cents,b.booked_on,b.visibility,b.merchant,b.category,b.notes];
  const result=updateOnce(userId,b.request_id,'household_update:'+hid+':'+id,payload,()=>{const role=membership(hid,userId).role;
  const current=query('SELECT * FROM household_entries WHERE household_id=? AND id=?',hid,id);
  if(!current)fail(404,'Buchung nicht gefunden');
  if(!versionOk(b.expected_version))fail(400,'Buchungsversion erforderlich');
  if(current.author_id!==userId&&!['owner','admin'].includes(role))fail(403,'Keine Berechtigung zum Bearbeiten');
  // Administrators may correct the shared amount/date, but cannot read or alter
  // another author's private purchase details or visibility.
  if(current.visibility==='private_shared_funds'&&current.author_id!==userId){
   if(Object.keys(b).some(k=>!['amount_cents','booked_on','expected_version','request_id'].includes(k)))fail(403,'Private Details dürfen nicht bearbeitet werden');
  }
  const amount=b.amount_cents===undefined?current.amount_cents:b.amount_cents;
  const booked=b.booked_on===undefined?current.booked_on:b.booked_on;
  const visibility=b.visibility===undefined?current.visibility:b.visibility;
  const merchant=b.merchant===undefined?current.merchant:b.merchant;
  const category=b.category===undefined?current.category:b.category;
  const notes=b.notes===undefined?current.notes:b.notes;
  if(!amountOk(amount)||!dateOk(booked)||!['shared','private_shared_funds'].includes(visibility)||!optionalText(merchant,120)||!optionalText(category,80)||!optionalText(notes,1000))fail(400,'Ungültige Buchungsdaten');
  const updated=run('UPDATE household_entries SET amount_cents=?,booked_on=?,visibility=?,merchant=?,category=?,notes=?,version=version+1 WHERE id=? AND household_id=? AND version=?',amount,booked,visibility,merchant,category,notes,id,hid,b.expected_version);
  if(!updated.changes)fail(409,'Buchung wurde zwischenzeitlich geändert. Bitte aktualisieren.');
  return {id,updated:true,version:b.expected_version+1};
  });
  return send(res,200,result);
 }
 match=p.match(/^\/households\/([^/]+)\/entries\/([^/]+)\/delete$/);
 if(m==='POST'&&match){
  const hid=match[1],id=match[2];
  const result=deleteOnce(userId,b.request_id,'household_delete:'+hid+':'+id,b.expected_version,
   replay=>{
    const role=membership(hid,userId).role;
    const entry=query('SELECT author_id FROM household_entries WHERE household_id=? AND id=?',hid,id);
    if(!entry){if(!replay)fail(404,'Buchung nicht gefunden');return}
    if(entry.author_id!==userId&&!['owner','admin'].includes(role))fail(403,'Keine Berechtigung zum Löschen');
   },
   ()=>run('DELETE FROM household_entries WHERE household_id=? AND id=? AND version=?',hid,id,b.expected_version));
  return send(res,200,result);
 }
 match=p.match(/^\/households\/([^/]+)\/entries\/([^/]+)$/);
 if(m==='DELETE'&&match){const hid=match[1],id=match[2];const role=membership(hid,userId).role;const e=query('SELECT author_id FROM household_entries WHERE household_id=? AND id=?',hid,id);if(!e)fail(404,'Buchung nicht gefunden');if(e.author_id!==userId&&!['owner','admin'].includes(role))fail(403,'Keine Berechtigung zum Löschen');run('DELETE FROM household_entries WHERE household_id=? AND id=?',hid,id);return send(res,200,{deleted:true})}

 match=p.match(/^\/households\/([^/]+)\/entries$/);
 if(match){const hid=match[1];membership(hid,userId);
  if(m==='POST'){if(!amountOk(b.amount_cents)||!dateOk(b.booked_on)||!['shared','private_shared_funds'].includes(b.visibility)||!optionalText(b.merchant,120)||!optionalText(b.category,80)||!optionalText(b.notes,1000)||!requestKeyOk(b.request_id))fail(400,'Ungültiger Betrag, Datum, Text, Sichtbarkeit oder Anfrageschlüssel');const payload=[b.visibility,b.amount_cents,b.booked_on,b.merchant||null,b.category||null,b.notes||null];const result=createOnce(userId,b.request_id,'household:'+hid,payload,()=>{const id=uid();run('INSERT INTO household_entries(id,household_id,author_id,visibility,amount_cents,booked_on,merchant,category,notes,creation_request_id) VALUES(?,?,?,?,?,?,?,?,?,?)',id,hid,userId,...payload,b.request_id||null);return {id}});return send(res,result.duplicate?200:201,result)}
  if(m==='GET')return send(res,200,all('SELECT e.*,e.creation_request_id request_id FROM household_entries e WHERE e.household_id=? ORDER BY e.booked_on DESC',hid).map(e=>entryDTO(e,userId)));
 }
 fail(404,'Endpunkt nicht gefunden');
 }catch(e){
  const diagnostic=cloudUiTestEnabled?{
   code:e?.code||null,
   name:e?.name||null,
   status:e?.status||null,
   message:String(e?.causeMessage||e?.message||'').replace(/postgres(?:ql)?:\/\/\S+/ig,'[REDACTED]').slice(0,160)||null,
  }:null;
  send(res,e.status||500,{error:e.status?e.message:'Interner Serverfehler',...(diagnostic?{diagnostic}: {})})
 }}
const server=http.createServer(handler);
if(require.main===module)server.listen(PORT,bindHost,()=>console.log(`Development API: http://127.0.0.1:${PORT}`));
module.exports={server,db};

