/* Single-key commit for the local demo. The previous-state copy is best effort. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtomicPreviewSave=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function commit(storage,{key,previousKey,expectedRaw,value}){
 if(!storage||typeof key!=='string'||!key||typeof previousKey!=='string'||!previousKey||key===previousKey)throw Error('Ungültige Speicher-Konfiguration');
 // Serialize before touching either key. JSON.stringify can fail (e.g. cycles).
 const serialized=JSON.stringify(value);
 if(typeof serialized!=='string')throw Error('Ungültiger Datenstand');
 const previous=storage.getItem(key);
 if(previous!==expectedRaw){const error=Error('Daten wurden in einem anderen Tab verändert');error.code='CONFLICT';throw error;}
 // A localStorage.setItem replaces exactly one key or throws without modifying it.
 // Do not write the undo copy first: failed primary writes must not change it.
 storage.setItem(key,serialized);
 let backupSaved=true;
 if(previous!==null&&previous!==serialized){
  try{storage.setItem(previousKey,previous)}catch{backupSaved=false;}
 }
 return {serialized,backupSaved};
}
return {commit};
});
