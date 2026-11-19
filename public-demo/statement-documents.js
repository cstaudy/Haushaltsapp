'use strict';
// Test-only, device-local document archive. No server upload and no bookkeeping side effects.
(function(root){
  const DB='haushaltsapp-demo-statement-docs-v1', STORE='documents', MAX=1024*1024;
  const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const open=()=>new Promise((resolve,reject)=>{
    if(!root.indexedDB){reject(Error('Lokaler Dokumentenspeicher nicht verfügbar'));return}
    const request=root.indexedDB.open(DB,1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'id'})};
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||Error('Speicher nicht verfügbar'));
  });
  async function operate(mode,run){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,mode),request=run(tx.objectStore(STORE));
      let value;
      request.onsuccess=()=>{value=request.result};
      tx.oncomplete=()=>{db.close();resolve(value)};
      tx.onerror=()=>{db.close();reject(tx.error||Error('Dokumentenspeicher fehlgeschlagen'))};
      tx.onabort=()=>{db.close();reject(tx.error||Error('Speichern abgebrochen'))};
    });
  }
  const list=async()=>((await operate('readonly',s=>s.getAll()))||[]).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const save=async(file,month)=>{
    if(!file||file.size<=0||file.size>MAX||!/\.(csv|txt)$/i.test(file.name))throw Error('Nur CSV-/Text-Testdateien bis 1 MB.');
    const record={id:root.crypto&&root.crypto.randomUUID?root.crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2),name:file.name.slice(0,120),size:file.size,month:/^\d{4}-(0[1-9]|1[0-2])$/.test(month)?month:'',createdAt:new Date().toISOString(),file};
    await operate('readwrite',s=>s.put(record));
    return record;
  };
  const get=id=>operate('readonly',s=>s.get(id));
  const remove=id=>operate('readwrite',s=>s.delete(id));
  const view=records=>'<section class="card"><h3>📄 Kontoauszüge · lokale Testdokumente</h3><p class="muted">Nur ausdrücklich gespeicherte CSV-Testdateien erscheinen hier. Sie bleiben ausschließlich in diesem Browser auf diesem Gerät, sind nicht verschlüsselt oder synchronisiert und erzeugen keine Buchungen. Keine echten Bankauszüge verwenden.</p>'+(!records.length?'<p class="muted">Noch keine Test-Kontoauszüge gespeichert. Wähle unter Mehr → Konten eine CSV-Datei und bestätige „In Belege speichern“.</p>':records.map(x=>'<div class="statement-doc"><div><strong>'+escapeHtml(x.name)+'</strong><div class="muted">'+escapeHtml(x.month||'Ohne Monatszuordnung')+' · '+escapeHtml(new Date(x.createdAt).toLocaleDateString('de-AT'))+' · lokal gespeichert</div></div><div class="actions"><button type="button" class="btn secondary small" data-statement-open="'+escapeHtml(x.id)+'">Öffnen</button><button type="button" class="btn secondary small" data-statement-delete="'+escapeHtml(x.id)+'">Löschen</button></div></div>').join(''))+'</section>';
  root.StatementDocuments={save,list,get,remove,view};
})(typeof window!=='undefined'?window:globalThis);
