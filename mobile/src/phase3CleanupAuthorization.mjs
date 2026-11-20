import {evaluateLocalFileRetention} from './phase3LocalFileRetention.mjs';
import {sameRetentionSnapshot} from './phase3RetentionSnapshot.mjs';

// Fail-closed preflight only. This function never mutates SQLite or the filesystem.
// Callers must still serialize all file writers and use crash-safe quarantine before deletion.
export function authorizeLocalFileCleanup({householdId,path,selectedRetention,retention,documents,filenames,now}={}){
 if(typeof path!=='string'||!selectedRetention||typeof selectedRetention!=='object')
  return Object.freeze({authorized:false,reason:'invalid_selection'});
 if(!Array.isArray(retention)||!Array.isArray(documents)||!Array.isArray(filenames))
  return Object.freeze({authorized:false,reason:'incomplete_inventory'});
 if(filenames.filter(name=>name===path).length!==1)
  return Object.freeze({authorized:false,reason:'ambiguous_file_inventory'});
 const matches=retention.filter(item=>item?.relative_path===path&&item?.household_id===householdId);
 if(matches.length!==1||!sameRetentionSnapshot(matches[0],selectedRetention))
  return Object.freeze({authorized:false,reason:'changed_retention'});
 let report;
 try{report=evaluateLocalFileRetention({householdId,filenames,documents,retention,now});}
 catch{return Object.freeze({authorized:false,reason:'invalid_inventory'});}
 if(report.eligible.includes(path)&&!report.blocked.some(item=>item.path===path))
  return Object.freeze({authorized:true,reason:'eligible'});
 const reason=report.blocked.find(item=>item.path===path)?.reason||
  (report.waiting.some(item=>item.path===path)?'waiting':'not_eligible');
 return Object.freeze({authorized:false,reason});
}
