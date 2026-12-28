const safeName=value=>typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}$/.test(value);

// Shares only the already-encrypted backup envelope. Uses the iOS file-share
// path when supported and a local download elsewhere; no network request.
export async function shareEncryptedBackupWeb({bytes,name='LohnCheck-Backup.json',navigatorObject=globalThis.navigator,documentObject=globalThis.document,urlObject=globalThis.URL,FileConstructor=globalThis.File,BlobConstructor=globalThis.Blob}={}){
 if(!(bytes instanceof Uint8Array)||bytes.length<1||bytes.length>40_000_000||!safeName(name))throw Error('Ungültige verschlüsselte Backup-Datei.');
 const owned=bytes.slice();
 try{
  if(typeof FileConstructor==='function'&&typeof navigatorObject?.share==='function'){
   const file=new FileConstructor([owned],name,{type:'application/json'});
   if(typeof navigatorObject.canShare==='function'&&navigatorObject.canShare({files:[file]})){
    await navigatorObject.share({files:[file],title:'Verschlüsseltes LohnCheck-Backup'});return 'shared';
   }
  }
  if(typeof BlobConstructor!=='function'||typeof urlObject?.createObjectURL!=='function'||typeof urlObject?.revokeObjectURL!=='function'||!documentObject?.createElement||!documentObject?.body)throw Error('Lokaler Backup-Download ist in diesem Browser nicht verfügbar.');
  const blob=new BlobConstructor([owned],{type:'application/json'}),url=urlObject.createObjectURL(blob),anchor=documentObject.createElement('a');
  try{anchor.href=url;anchor.download=name;anchor.rel='noopener';anchor.style.display='none';documentObject.body.appendChild(anchor);anchor.click();return 'download';}
  finally{anchor.remove?.();setTimeout(()=>urlObject.revokeObjectURL(url),1000);}
 }finally{owned.fill(0)}
}
