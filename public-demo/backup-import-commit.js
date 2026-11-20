(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DemoBackupCommit=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 // The authoritative snapshot is written LAST; a failed backup copy is advisory.
 // Archive is staged first and restored if the authoritative write fails.
 function commit(storage,{key,previousKey,archiveKey,restored,archive,replaceArchive,expectedRaw}){
  const oldMain=storage.getItem(key);
  if(oldMain!==expectedRaw)throw new Error('CONFLICT');
  const oldArchive=replaceArchive?storage.getItem(archiveKey):null;
  const next=JSON.stringify(restored);
  let archiveChanged=false;
  try{
   if(replaceArchive){storage.setItem(archiveKey,JSON.stringify(archive));archiveChanged=true;}
   storage.setItem(key,next);
  }catch(error){
   if(archiveChanged){
    try{
     if(oldArchive===null)storage.removeItem(archiveKey);
     else storage.setItem(archiveKey,oldArchive);
    }catch(rollbackError){
     const failed=new Error('ARCHIVE_ROLLBACK_FAILED');failed.cause=error;throw failed;
    }
   }
   throw error;
  }
  let backupSaved=true;
  if(oldMain!==null){
   try{storage.setItem(previousKey,oldMain)}catch{backupSaved=false;}
  }
  return {backupSaved,serialized:next};
 }
 return {commit};
});
