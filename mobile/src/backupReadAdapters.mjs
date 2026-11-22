// Read-only adapters for the mobile backup preflight. No writes, migrations or restores.
const positive=x=>Number.isSafeInteger(x)&&x>0;
const SAFE=/^[A-Za-z0-9][A-Za-z0-9._/-]{0,240}$/;
export async function readBackupDatabaseInventory({db}={}){
 if(!db||typeof db.getAllAsync!=='function')throw Error('SQLite-Leseadapter fehlt');
 const households=await db.getAllAsync('SELECT id FROM households ORDER BY id');
 const documents=await db.getAllAsync('SELECT id,household_id,relative_path FROM local_documents ORDER BY id');
 if(!Array.isArray(households)||!Array.isArray(documents))throw Error('SQLite-Inventar unvollstÃ¤ndig');
 return {households:households.map(x=>x.id),documents:documents.map(x=>({id:x.id,household_id:x.household_id,relative_path:x.relative_path}))};
}
export async function readBackupFileInventory({fileSystem,relativePaths}={}){
 if(!fileSystem||typeof fileSystem.lstat!=='function'||typeof fileSystem.readBytes!=='function'||!Array.isArray(relativePaths))throw Error('Datei-Leseadapter fehlt');
 const result=[];
 const seen=new Set();
 for(const relativePath of relativePaths){
  if(typeof relativePath!=='string'||!SAFE.test(relativePath)||relativePath.includes('..')||relativePath.includes('\\'))throw Error('Unsicherer Belegpfad');
  if(seen.has(relativePath))throw Error('Doppelter Belegpfad');
  seen.add(relativePath);
  const info=await fileSystem.lstat(relativePath);
  if(!info||info.exists!==true||info.isSymlink===true)throw Error('Belegdatei fehlt oder ist Symlink');
  const bytes=await fileSystem.readBytes(relativePath);
  if(!bytes||!Number.isSafeInteger(info.size)||info.size<=0||info.size>15*1024*1024||bytes.length!==info.size)throw Error('UngÃ¼ltige Belegdatei');
  result.push({relative_path:relativePath,size:info.size,bytes});
 }
 return result;
}

