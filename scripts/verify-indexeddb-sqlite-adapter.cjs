'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { chromium, webkit } = require('./playwright-loader.cjs');

const root = path.resolve(__dirname, '..');
const adapterPath = path.join(__dirname, 'indexeddb-sqlite-adapter.mjs');
const sqlDir = path.join(__dirname, 'browser-tools', 'node_modules', 'sql.js', 'dist');
const requests = [];

function html(origin) {
  return `<!doctype html><meta charset="utf-8"><script src="/sql-wasm.js"></script><script>
  window.sqlPromise=initSqlJs({locateFile: f => '/'+f});
  window.adapterPromise=import('/adapter.mjs').then(async m => ({m,SQL:await sqlPromise}));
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
      await context.setOffline(false);
      await context.close();

      const restarted = await engine.launchPersistentContext(userDataDir, { headless: true });
      contexts.push(restarted);
      const reopened = await restarted.newPage(); await reopened.goto(origin); await reopened.waitForFunction(() => window.adapterPromise);
      const persisted = await reopened.evaluate(async () => {const {m,SQL}=await window.adapterPromise; const d=m.createIndexedDbSqliteAdapter({name:'transactions',SQL}); return {value:await d.read(x=>x.exec('SELECT value FROM totals')[0].values[0][0]),generation:(await d.inspect()).generation};});
      report(`${engineName} data survives browser restart`, persisted.value === 17 && persisted.generation === 18, JSON.stringify(persisted));
      await restarted.close();
    }
    report('isolated runner made no external requests', requests.every(url => url === '/' || url === '/adapter.mjs' || url === '/sql-wasm.js' || url === '/sql-wasm.wasm'));
  } finally {
    await Promise.all(contexts.map(context => context.close().catch(() => {})));
    await new Promise(resolve => app.close(resolve));
    try { fs.rmSync(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }); }
    catch (error) { console.warn(`Temporary synthetic browser profile cleanup deferred: ${error.code}`); }
  }
  process.exitCode = failures ? 1 : 0;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
