// Phase 4 readiness gate: read-only evidence assessment. Never deploys or migrates data.
const CHECKS=Object.freeze([
 'phase1_merged_integrated','backend_tests','mobile_contract_tests',
 'expo_build','two_device_sync','access_revocation','backup_restore',
 'migration_dry_run','file_integrity','security_review','operational_approval'
]);
const STATUS=new Set(['passed','failed','blocked','not_run']);
const validEvidence=x=>x&&typeof x==='object'&&!Array.isArray(x)&&
 typeof x.commit==='string'&&/^[a-f0-9]{40}$/.test(x.commit)&&
 typeof x.reference==='string'&&x.reference.length>0&&x.reference.length<=240;
export function assessPhase4Readiness({headSha,checks}={}){
 if(typeof headSha!=='string'||!/^[a-f0-9]{40}$/.test(headSha)||!checks||typeof checks!=='object'||Array.isArray(checks))throw Error('Ungültiger Freigabekontext');
 for(const key of Object.keys(checks))if(!CHECKS.includes(key))throw Error('Unbekannte Freigabeprüfung');
 const results=[],blockers=[];
 for(const key of CHECKS){
  const record=checks[key];
  if(record===undefined){results.push(Object.freeze({check:key,status:'not_run'}));blockers.push(key);continue}
  if(!record||typeof record!=='object'||Array.isArray(record)||!STATUS.has(record.status))throw Error('Ungültiger Prüfstatus');
  if(record.status==='passed'&&(!validEvidence(record.evidence)||record.evidence.commit!==headSha))throw Error('Fehlender oder veralteter Prüfnachweis');
  if(record.status!=='passed'&&record.evidence!==undefined)throw Error('Nicht bestandene Prüfung darf keinen Freigabenachweis tragen');
  results.push(Object.freeze({check:key,status:record.status}));
  if(record.status!=='passed')blockers.push(key);
 }
 return Object.freeze({mode:'phase4-readiness-review',head_sha:headSha,ready_for_review:blockers.length===0,
  can_deploy:false,can_migrate:false,requires_manual_approval:true,
  checks:Object.freeze(results),blockers:Object.freeze(blockers)});
}
export const PHASE4_REQUIRED_CHECKS=CHECKS;
