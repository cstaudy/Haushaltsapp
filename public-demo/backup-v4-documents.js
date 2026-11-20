'use strict';
// Isolated, test-only CSV/TXT document codec. Not connected to the live backup UI.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BackupV4Documents=api;})(typeof window!=='undefined'?window:null,function(){
 const MAX_FILE_BYTES=1048576,MAX_DOCUMENTS=100,MAX_TOTAL_BYTES=12582912;
 const allowed={csv:['text/csv','application/vnd.ms-excel','text/plain',''],txt:['text/plain','']};
 function meta(r){
  if(!r||typeof r!=='object'||Array.isArray(r))throw Error('Ungültiger Dokumentdatensatz');
  const {id,name,month,createdAt,size}=r;
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw Error('Ungültige Dokument-ID');
  if(typeof name!=='string'||name.length>120||!/^[^\\/\u0000-\u001f]+\.(csv|txt)$/i.test(name))throw Error('Ungültiger Dateiname');
  if(typeof month!=='string'||month&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Ungültiger Dokumentmonat');
  if(typeof createdAt!=='string'||!/^\d{4}-\d\d-\d\dT/.test(createdAt)||!Number.isFinite(Date.parse(createdAt)))throw Error('Ungültiges Datum');
  if(!Number.isSafeInteger(size)||size<1||size>MAX_FILE_BYTES)throw Error('Ungültige Dateigröße');
  return {id,name,month,createdAt,size};
 }
 function typeCheck(name,type){if(!allowed[name.split('.').pop().toLowerCase()]?.includes(type))throw Error('Nicht unterstützter Dokumenttyp')}
 function b64(bytes){if(typeof Buffer!=='undefined')return Buffer.from(bytes).toString('base64');let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
 function unb64(s){if(typeof s!=='string'||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s))throw Error('Ungültiger Dateiinhalt');const bytes=typeof Buffer!=='undefined'?new Uint8Array(Buffer.from(s,'base64')):Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(b64(bytes)!==s)throw Error('Ungültiger Dateiinhalt');return bytes}
 async function encode(records){
  if(!Array.isArray(records)||records.length>MAX_DOCUMENTS)throw Error('Zu viele Dokumente');
  const ids=new Set(),out=[];let total=0;
  for(const r of records){const m=meta(r);if(ids.has(m.id))throw Error('Doppelte Dokument-ID');ids.add(m.id);if(!r.file||typeof r.file.arrayBuffer!=='function'||r.file.size!==m.size)throw Error('Dokumentdatei fehlt oder Größe stimmt nicht');const type=r.file.type||'';typeCheck(m.name,type);total+=m.size;if(total>MAX_TOTAL_BYTES)throw Error('Dokumente zu groß');const bytes=new Uint8Array(await r.file.arrayBuffer());if(bytes.length!==m.size)throw Error('Datei verändert');out.push({...m,type,base64:b64(bytes)})}
  return out;
 }
 function decode(records){
  if(!Array.isArray(records)||records.length>MAX_DOCUMENTS)throw Error('Ungültige Dokumentliste');
  const ids=new Set(),out=[];let total=0;
  for(const r of records){const m=meta(r);if(ids.has(m.id))throw Error('Doppelte Dokument-ID');ids.add(m.id);typeCheck(m.name,r.type);const bytes=unb64(r.base64);if(bytes.length!==m.size)throw Error('Dokumentgröße stimmt nicht');total+=bytes.length;if(total>MAX_TOTAL_BYTES)throw Error('Dokumente zu groß');out.push({...m,file:new Blob([bytes],{type:r.type})})}
  return out;
 }
 return Object.freeze({encode,decode,MAX_FILE_BYTES,MAX_DOCUMENTS,MAX_TOTAL_BYTES});
});
