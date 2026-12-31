'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { chromium, webkit } = require('./playwright-loader.cjs');

const root = path.resolve(__dirname, '..');
const adapterPath = path.join(root, 'mobile', 'src', 'indexedDbSqliteAdapter.mjs');
const facadePath = path.join(root, 'mobile', 'src', 'indexedDbExpoSqlite.mjs');
const opfsReaderPath = path.join(root, 'mobile', 'src', 'expoSqliteOpfsReader.mjs');
const documentStorePath = path.join(root, 'mobile', 'src', 'webDocumentStore.mjs');
const sqlDir = path.join(__dirname, 'browser-tools', 'node_modules', 'sql.js', 'dist');
const requests = [];

function html(origin) {
  return `<!doctype html><meta charset="utf-8"><script src="/sql-wasm.js"></script><script>
  window.sqlPromise=initSqlJs({locateFile: f => '/'+f});
  window.adapterPromise=import('/adapter.mjs').then(async m => ({m,SQL:await sqlPromise}));
  window.facadePromise=import('/expo-sqlite-facade.mjs');
  window.documentStorePromise=import('/web-document-store.mjs');
  </script><body>adapter-test-ready</body>`;
}

function server() {
  return new Promise(resolve => {
    const app = http.createServer((req, res) => {
      requests.push(req.url);
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
      res.setHeader('Cache-Control', 'no-store');
      if (req.url === '/') { res.setHeader('Content-Type', 'text/html'); return res.end(html()); }
      if (req.url === '/adapter.mjs') { res.setHeader('Content-Type', 'text/javascript'); return fs.createReadStream(adapterPath).pipe(res); }
      if (req.url === '/expo-sqlite-facade.mjs') { res.setHeader('Content-Type', 'text/javascript'); return fs.createReadStream(facadePath).pipe(res); }
      if (req.url === '/expoSqliteOpfsReader.mjs') { res.setHeader('Content-Type', 'text/javascript'); return fs.createReadStream(opfsReaderPath).pipe(res); }
      if (req.url === '/web-document-store.mjs') { res.setHeader('Content-Type', 'text/javascript'); return fs.createReadStream(documentStorePath).pipe(res); }
      if (req.url === '/sql-wasm.js' || req.url === '/sql-wasm.wasm') {
        res.setHeader('Content-Type', req.url.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        return fs.createReadStream(path.join(sqlDir, path.basename(req.url))).pipe(res);
      }
      res.statusCode = 404; res.end('not found');
    });
    app.listen(0, '127.0.0.1', () => resolve({ app, origin: `http://127.0.0.1:${app.address().port}` }));
  });
}

async function main() {
  const { app, origin } = await server();
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'haushaltsapp-idb-sqlite-'));
  const contexts = [];
  let failures = 0;
  const report = (name, pass, detail = '') => { console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); if (!pass) failures++; };
  try {
    for (const [engineName, engine] of [['WebKit', webkit], ['Chromium', chromium]]) {
      const userDataDir = path.join(tempRoot, engineName.toLowerCase());
      const context = await engine.launchPersistentContext(userDataDir, { headless: true });
      contexts.push(context);
      const page = await context.newPage();
      await page.goto(origin);
      await page.waitForFunction(() => window.adapterPromise);
      const caps = await page.evaluate(async () => ({ secure: isSecureContext, opfs: !!navigator.storage?.getDirectory, syncAccessHandle: !!FileSystemFileHandle?.prototype?.createSyncAccessHandle, webLocks: !!navigator.locks?.request }));
      report(`${engineName} secure storage capabilities`, caps.secure && caps.webLocks && (engineName !== 'WebKit' || caps.opfs), JSON.stringify(caps));
      const setup = await page.evaluate(async () => {
        const { m, SQL } = await window.adapterPromise;
        window.SQL = SQL;
        window.make = name => m.createIndexedDbSqliteAdapter({ name, SQL });
        window.db = window.make('transactions');
        return true;
      });
      report(`${engineName} adapter initializes`, setup);

      const created = await page.evaluate(async () => {
        await db.transaction(d => { d.run('CREATE TABLE totals (id INTEGER PRIMARY KEY, value INTEGER NOT NULL)'); d.run('INSERT INTO totals VALUES (1, 0)'); });
        return db.inspect();
      });
      report(`${engineName} transaction creates durable SQLite image`, created?.generation === 1 && created?.userVersion === 0);

      const rollback = await page.evaluate(async () => {
        try { await db.transaction(d => { d.run('UPDATE totals SET value=99'); throw new Error('test rollback'); }); } catch {}
        return { generation: (await db.inspect()).generation, value: await db.read(d => d.exec('SELECT value FROM totals')[0].values[0][0]) };
      });
      report(`${engineName} rollback preserves last commit`, rollback.generation === 1 && rollback.value === 0);

      const pages = [page, await context.newPage()];
      await pages[1].goto(origin); await pages[1].waitForFunction(() => window.adapterPromise);
      await pages[1].evaluate(async () => { const {m,SQL}=await window.adapterPromise; window.db=m.createIndexedDbSqliteAdapter({name:'transactions',SQL}); });
      await Promise.all(pages.map(p => p.evaluate(async () => {
        for (let i=0;i<8;i++) await db.transaction(d => d.run('UPDATE totals SET value=value+1'));
      })));
      const concurrent = await page.evaluate(async () => ({ value: await db.read(d => d.exec('SELECT value FROM totals')[0].values[0][0]), generation: (await db.inspect()).generation }));
      report(`${engineName} serializes concurrent tabs without lost writes`, concurrent.value === 16 && concurrent.generation === 17, JSON.stringify(concurrent));

      const integrity = await page.evaluate(async () => {
        const bytes=await db.exportDatabaseBytes(); const image=new SQL.Database(bytes);
        const integrity=image.exec('PRAGMA integrity_check')[0].values[0][0]; image.close();
        const metadata=await db.inspect();
        return { integrity, bytes:bytes.byteLength, metadata };
      });
      report(`${engineName} SQLite integrity and checksum metadata`, integrity.integrity === 'ok' && integrity.bytes === integrity.metadata.byteLength && /^[a-f0-9]{64}$/.test(integrity.metadata.digest));

      const checksum = await page.evaluate(async () => {
        const target=make('corruption'); await target.transaction(d=>d.run('CREATE TABLE guard (value TEXT)'));
        const idb=await new Promise((resolve,reject)=>{const request=indexedDB.open('haushaltsapp-sqlite-prototype-corruption',1);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
        const tx=idb.transaction('records','readwrite');const store=tx.objectStore('records');const current=await new Promise((resolve,reject)=>{const request=store.get('snapshot');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});current.bytes[0]^=255;store.put(current,'snapshot');await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});idb.close();
        try { await target.read(d=>d.exec('SELECT 1')); return false; } catch(error) { return /checksum/i.test(error.message); }
      });
      report(`${engineName} rejects corrupted stored snapshots`, checksum);

      const migration = await page.evaluate(async () => {
        const source = new SQL.Database(); source.run('CREATE TABLE legacy (id INTEGER PRIMARY KEY, label TEXT)'); source.run("INSERT INTO legacy VALUES (1,'kept')"); source.run('PRAGMA user_version=1');
        const bytes=source.export(); source.close();
        const target=make('migration');
        let result; try { result=await target.importDatabaseBytes(bytes,{targetUserVersion:2,migrate(d){d.run("ALTER TABLE legacy ADD COLUMN note TEXT DEFAULT 'migrated'")},validate(d){if(d.exec('SELECT label,note FROM legacy')[0].values[0].join('|')!=='kept|migrated')throw Error('migration data check failed')} }); } catch(error) { return { error:String(error), stack:error.stack }; }
        const backup=await target.getMigrationBackup();
        const same=backup.bytes.length===bytes.length&&backup.bytes.every((v,i)=>v===bytes[i]);
        const record=await target.inspect();
        return { result, same, version:record.userVersion, generation:record.generation };
      });
      report(`${engineName} migration preserves source and commits atomically`, migration.same && migration.version === 2 && migration.generation === 1, migration.error || '');

      const rejectedMigration = await page.evaluate(async () => {
        const target=make('failed-migration'); const source=new SQL.Database(); source.run('PRAGMA user_version=1'); const bytes=source.export(); source.close();
        try { await target.importDatabaseBytes(bytes,{targetUserVersion:2,migrate(){throw Error('synthetic migration fault')}}); } catch {}
        return target.inspect();
      });
      report(`${engineName} failed migration leaves target untouched`, rejectedMigration === null);

      await context.setOffline(true);
      const offline = await page.evaluate(async () => { await db.transaction(d=>d.run('UPDATE totals SET value=value+1')); return db.read(d=>d.exec('SELECT value FROM totals')[0].values[0][0]); });
      report(`${engineName} IndexedDB reads and writes offline`, offline === 17);
      const appFacade = await page.evaluate(async () => {
        let stage='facade';
        try {
        const { createExpoSqliteAsyncFacade } = await window.facadePromise;
        const adapter = window.make('synthetic-app');
        const database = createExpoSqliteAsyncFacade({ adapter, databasePath: 'synthetic-household.db' });
        await database.execAsync(`CREATE TABLE households(id INTEGER PRIMARY KEY,name TEXT NOT NULL); CREATE TABLE categories(id INTEGER PRIMARY KEY,name TEXT NOT NULL,parent_id INTEGER REFERENCES categories(id),UNIQUE(name,parent_id)); CREATE TABLE accounts(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL REFERENCES households(id),name TEXT NOT NULL,balance_cents INTEGER NOT NULL); CREATE TABLE entries(id INTEGER PRIMARY KEY,household_id INTEGER NOT NULL REFERENCES households(id),account_id INTEGER NOT NULL REFERENCES accounts(id),category_id INTEGER NOT NULL REFERENCES categories(id),amount_cents INTEGER NOT NULL,booked_on TEXT NOT NULL); CREATE TABLE local_documents(id INTEGER PRIMARY KEY,entry_id INTEGER NOT NULL REFERENCES entries(id),name TEXT NOT NULL,bytes BLOB NOT NULL,sha256 TEXT NOT NULL);`);
        stage='household';
        const household=await database.runAsync('INSERT INTO households(name) VALUES(?)',['Synthetischer Haushalt']);
        stage='parent category';
        const parent=await database.runAsync('INSERT INTO categories(name,parent_id) VALUES(?,NULL)',['Lebensmittel']);
        stage=`child category parent=${String(parent.lastInsertRowId)} changes=${String(parent.changes)}`;
        const child=await database.runAsync('INSERT INTO categories(name,parent_id) VALUES($name,$parent_id)',{ $name:'Bäckerei', $parent_id:parent.lastInsertRowId });
        stage='account';
        const account=await database.runAsync('INSERT INTO accounts(household_id,name,balance_cents) VALUES(?,?,?)',[household.lastInsertRowId,'Testkonto',12345]);
        stage='booking';
        const entry=await database.runAsync('INSERT INTO entries(household_id,account_id,category_id,amount_cents,booked_on) VALUES(?,?,?,?,?)',[household.lastInsertRowId,account.lastInsertRowId,child.lastInsertRowId,-425,'2026-12-11']);
        stage='document blob';
        const bytes=new Uint8Array([0,1,2,255]);
        await database.runAsync('INSERT INTO local_documents(entry_id,name,bytes,sha256) VALUES(?,?,?,?)',[entry.lastInsertRowId,'synthetic-receipt.bin',bytes,'synthetic-hash']);
        const joined=await database.getFirstAsync('SELECT h.name household,c.name category,p.name parent,a.name account,e.amount_cents,d.name document,d.bytes FROM entries e JOIN households h ON h.id=e.household_id JOIN accounts a ON a.id=e.account_id JOIN categories c ON c.id=e.category_id JOIN categories p ON p.id=c.parent_id JOIN local_documents d ON d.entry_id=e.id WHERE e.booked_on=?','2026-12-11');
        let rolledBack=false;
        try { await database.withTransactionAsync(async()=>{ await database.runAsync('INSERT INTO categories(name,parent_id) VALUES(?,NULL)','ROLLBACK_ONLY'); throw new Error('synthetic rollback'); }); } catch { rolledBack=true; }
        let foreignKeyRejected=false;
        try { await database.runAsync('INSERT INTO entries(household_id,account_id,category_id,amount_cents,booked_on) VALUES(999,999,999,-1,?)','2026-12-11'); } catch { foreignKeyRejected=true; }
        const rows=await database.getAllAsync('SELECT name,parent_id FROM categories ORDER BY id');
        const transactionState=await database.isInTransactionAsync();
        stage='migration';
        const {migrateExpoSqliteToIndexedDb}=await window.facadePromise;
        const migrationTarget=window.make('synthetic-app-migrated');
        const migrationResult=await migrateExpoSqliteToIndexedDb(database,migrationTarget,{targetUserVersion:0,validate(d){const found=d.exec("SELECT COUNT(*) FROM entries WHERE amount_cents=-425")[0].values[0][0];if(found!==1)throw Error('synthetic migrated booking missing')}});
        const migrationRetry=await migrateExpoSqliteToIndexedDb(database,migrationTarget,{targetUserVersion:0});
        const migrationBackup=await migrationTarget.getMigrationBackup();
        const migratedFacade=createExpoSqliteAsyncFacade({adapter:migrationTarget,databasePath:'synthetic-household-migrated.db'});
        const migratedHousehold=await migratedFacade.getFirstAsync('SELECT h.name household,c.name category,a.balance_cents balance,e.amount_cents amount FROM entries e JOIN households h ON h.id=e.household_id JOIN accounts a ON a.id=e.account_id JOIN categories c ON c.id=e.category_id');
        await migratedFacade.closeAsync();
        await database.closeAsync();
        return {householdId:household.lastInsertRowId,categoryIds:[parent.lastInsertRowId,child.lastInsertRowId],accountId:account.lastInsertRowId,entryId:entry.lastInsertRowId,joined:{household:joined?.household,category:joined?.category,parent:joined?.parent,account:joined?.account,amount:joined?.amount_cents,document:joined?.document,bytes:[...joined.bytes]},rows,rolledBack,foreignKeyRejected,transactionState,migrationResult,migrationRetry,migrationBackupMatches:migrationBackup?.sourceDigest===migrationResult.sourceDigest&&migrationBackup.bytes.length>0,migratedHousehold};
        } catch(error) { return {error:String(error),stage}; }
      });
      report(`${engineName} Expo async facade migrates a synthetic app dataset without changing the source`, appFacade?.joined?.household==='Synthetischer Haushalt' && appFacade.joined.category==='Bäckerei' && appFacade.joined.parent==='Lebensmittel' && appFacade.joined.account==='Testkonto' && appFacade.joined.amount===-425 && appFacade.joined.document==='synthetic-receipt.bin' && JSON.stringify(appFacade.joined.bytes)==='[0,1,2,255]' && appFacade.rolledBack && appFacade.foreignKeyRejected && !appFacade.transactionState && appFacade.migrationResult?.alreadyImported===false && appFacade.migrationRetry?.alreadyImported===true && appFacade.migrationBackupMatches && appFacade.migratedHousehold?.household==='Synthetischer Haushalt' && appFacade.migratedHousehold?.category==='Bäckerei' && appFacade.migratedHousehold?.balance===12345 && appFacade.migratedHousehold?.amount===-425, JSON.stringify(appFacade));
      const rawBytesMigration=await page.evaluate(async()=>{
        const {m,SQL}=await window.adapterPromise;
        const {migrateExpoSqliteOpfsToIndexedDb,hasVerifiedIndexedDbMigration}=await window.facadePromise;
        const source=new SQL.Database(); source.run('PRAGMA user_version=1'); source.run('CREATE TABLE legacy_receipt(id INTEGER PRIMARY KEY,label TEXT NOT NULL)'); source.run("INSERT INTO legacy_receipt(label) VALUES('synthetic OPFS source')");
        const original=source.export(); source.close(); const sourceCopy=original.slice();
        const wrapped=new Uint8Array(4096+original.length); const pathBytes=new TextEncoder().encode('haushaltsplaner.db'); wrapped.set(pathBytes,0);
        const view=new DataView(wrapped.buffer); view.setUint32(512,0x100);
        let h1=0xdeadbeef,h2=0x41c6ce57; for(const value of wrapped.subarray(0,516)){h1=Math.imul(h1^value,2654435761);h2=Math.imul(h2^value,1597334677)}
        h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909); h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
        view.setUint32(516,h1>>>0,true); view.setUint32(520,h2>>>0,true); wrapped.set(original,4096);
        const directory={async *values(){yield {kind:'file',name:'main',async getFile(){return {async arrayBuffer(){return wrapped.slice().buffer}}}}}};
        const adapter=m.createIndexedDbSqliteAdapter({name:'synthetic-opfs-raw-bytes',SQL});
        const migrate=d=>d.run('ALTER TABLE legacy_receipt ADD COLUMN review_state TEXT NOT NULL DEFAULT \'checked\'');
        const validate=d=>{if(d.exec('SELECT label,review_state FROM legacy_receipt')[0].values[0].join('|')!=='synthetic OPFS source|checked')throw Error('raw OPFS migration data check failed')};
        // This in-memory directory is a synthetic parser/migration fixture. The
        // separate browser OPFS lock test verifies the real exclusive-handle
        // acquisition; this fixture explicitly tells the reader that its bytes
        // are stable so the migration contract can be tested independently.
        const first=await migrateExpoSqliteOpfsToIndexedDb(directory,'haushaltsplaner.db',adapter,{SQL,sourceLockHeld:true,targetUserVersion:2,migrate,validate});
        const retry=await migrateExpoSqliteOpfsToIndexedDb(directory,'haushaltsplaner.db',adapter,{SQL,sourceLockHeld:true,targetUserVersion:2});
        const proofBeforeWrite=await hasVerifiedIndexedDbMigration(adapter);
        await adapter.transaction(database=>database.run("INSERT INTO legacy_receipt(label,review_state) VALUES('synthetic later write','checked')"));
        const proofAfterWrite=await hasVerifiedIndexedDbMigration(adapter);
        const backup=await adapter.getMigrationBackup(); const record=await adapter.inspect();
        const db=SQL.Database ? new SQL.Database(await adapter.exportDatabaseBytes()) : null;
        let row=null; try{row=db.exec('SELECT label,review_state FROM legacy_receipt')[0].values[0]}finally{db?.close()}
        let openSourceRejected=false; try{await migrateExpoSqliteOpfsToIndexedDb(directory,'haushaltsplaner.db',m.createIndexedDbSqliteAdapter({name:'synthetic-opfs-open-refused',SQL}),{SQL,sourceLockHeld:false,targetUserVersion:2})}catch(error){openSourceRejected=/without read locks on the source files/.test(error.message)}
        return {firstImported:first.alreadyImported===false,retryImported:retry.alreadyImported===true,proofBeforeWrite,proofAfterWrite,sourceUnchanged:original.every((byte,index)=>byte===sourceCopy[index]),backupMatches:backup?.sourceDigest===first.sourceDigest&&backup.bytes.length===original.length&&backup.bytes.every((byte,index)=>byte===original[index]),version:record?.userVersion,row,openSourceRejected};
      });
      report(`${engineName} Expo OPFS wrapper preserves verifiable migration proof after normal writes`,rawBytesMigration.firstImported&&rawBytesMigration.retryImported&&rawBytesMigration.proofBeforeWrite&&rawBytesMigration.proofAfterWrite&&rawBytesMigration.sourceUnchanged&&rawBytesMigration.backupMatches&&rawBytesMigration.version===2&&JSON.stringify(rawBytesMigration.row)==='["synthetic OPFS source","checked"]'&&rawBytesMigration.openSourceRejected,JSON.stringify(rawBytesMigration));
      const documentBlob=await page.evaluate(async()=>{const store=await window.documentStorePromise;const key='1765430000000_1_synthetic.png';const bytes=new Uint8Array([137,80,78,71,13,10,26,10,1,2,3]);await store.putWebDocument(key,new Blob([bytes],{type:'image/png'}));const info=await store.getWebDocumentInfo(key);const data=new Uint8Array(await (await store.getWebDocument(key)).arrayBuffer());const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('haushaltsapp-web-documents-v1');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});const record=await new Promise((resolve,reject)=>{const request=db.transaction('documents').objectStore('documents').get(key);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});db.close();return {size:info.size,mime:info.mimeType,bytes:[...data],arrayBuffer:record.data instanceof ArrayBuffer,legacyBlob:'blob' in record};});
      report(`${engineName} local document bytes survive IndexedDB commit without Safari Blob cloning`,documentBlob.size===11&&documentBlob.mime==='image/png'&&JSON.stringify(documentBlob.bytes)==='[137,80,78,71,13,10,26,10,1,2,3]'&&documentBlob.arrayBuffer&&!documentBlob.legacyBlob,JSON.stringify(documentBlob));
      await context.setOffline(false);
      await context.close();

      const restarted = await engine.launchPersistentContext(userDataDir, { headless: true });
      contexts.push(restarted);
      const reopened = await restarted.newPage(); await reopened.goto(origin); await reopened.waitForFunction(() => window.adapterPromise);
      await reopened.evaluate(async()=>{const {m,SQL}=await window.adapterPromise;window.SQL=SQL;window.make=name=>m.createIndexedDbSqliteAdapter({name,SQL});});
      const persisted = await reopened.evaluate(async () => {const {m,SQL}=await window.adapterPromise; const d=m.createIndexedDbSqliteAdapter({name:'transactions',SQL}); return {value:await d.read(x=>x.exec('SELECT value FROM totals')[0].values[0][0]),generation:(await d.inspect()).generation};});
      report(`${engineName} data survives browser restart`, persisted.value === 17 && persisted.generation === 18, JSON.stringify(persisted));
      const facadeReload=await reopened.evaluate(async()=>{const {createExpoSqliteAsyncFacade}=await window.facadePromise;const database=createExpoSqliteAsyncFacade({adapter:window.make('synthetic-app'),databasePath:'synthetic-household.db'});const result=await database.getFirstAsync('SELECT h.name household,c.name category,a.balance_cents balance,e.amount_cents amount,d.name document FROM entries e JOIN households h ON h.id=e.household_id JOIN accounts a ON a.id=e.account_id JOIN categories c ON c.id=e.category_id JOIN local_documents d ON d.entry_id=e.id');await database.closeAsync();return result});
      report(`${engineName} Expo async app data survives offline browser restart`, facadeReload?.household==='Synthetischer Haushalt'&&facadeReload?.category==='Bäckerei'&&facadeReload?.balance===12345&&facadeReload?.amount===-425&&facadeReload?.document==='synthetic-receipt.bin',JSON.stringify(facadeReload));
      await restarted.close();
    }
    const allowedRequests=new Set(['/', '/adapter.mjs', '/expo-sqlite-facade.mjs', '/expoSqliteOpfsReader.mjs', '/web-document-store.mjs', '/sql-wasm.js', '/sql-wasm.wasm']);
    report('isolated runner made no external requests', requests.every(url => allowedRequests.has(url)));
  } finally {
    await Promise.all(contexts.map(context => context.close().catch(() => {})));
    await new Promise(resolve => app.close(resolve));
    try { fs.rmSync(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }); }
    catch (error) { console.warn(`Temporary synthetic browser profile cleanup deferred: ${error.code}`); }
  }
  process.exitCode = failures ? 1 : 0;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
