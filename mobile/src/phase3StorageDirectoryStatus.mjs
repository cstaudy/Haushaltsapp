// Pure, read-only presentation guard for incomplete local filesystem inventories.
// An absent or non-directory receipt path must never imply an empty inventory.
export function storageDirectoryStatus(info){
 if(!info||typeof info!=='object')return {readable:false,warning:'Originalordner konnte nicht geprüft werden – Dateibestand nicht verifizierbar'};
 if(info.exists!==true)return {readable:false,warning:'Originalordner fehlt – Dateibestand nicht verifizierbar'};
 if(info.isDirectory!==true)return {readable:false,warning:'Originalpfad ist kein Ordner – Dateibestand nicht verifizierbar'};
 return {readable:true,warning:null};
}
export function storageCountLabel(count,status){
 return status?.readable===true&&Number.isSafeInteger(count)&&count>=0?String(count):'nicht prüfbar (Originalordner unzugänglich)';
}
