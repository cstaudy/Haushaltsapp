'use strict';

// Isolated browser transport acceptance. Each scenario starts a fresh
// loopback backend with an in-memory database and uses two real browser
// contexts authenticated through /test/login. No preview/localStorage state
// is used as a substitute for server state.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {spawn} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const edgeCandidates = [process.env.HAUSHALTSAPP_EDGE_PATH, 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean);
const edge = edgeCandidates.find(candidate => fs.existsSync(candidate));

function freePort() {
  return new Promise((resolve, reject) => {
    const server = http.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}

function html(backendUrl) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Haushaltsapp Browser-Transporttest</title><style>body{font-family:system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}output{display:block;white-space:pre-wrap;background:#f4f5f7;padding:1rem;border-radius:.5rem}</style></head><body><h1>Zwei-Nutzer-Transporttest</h1><p>Nur synthetische lokale Testdaten.</p><div id="identity" data-testid="identity"></div><div id="household" data-testid="household"></div><div id="entries" data-testid="entries"></div><div id="accounts" data-testid="accounts"></div><div id="outbox" data-testid="outbox"></div><output id="status" data-testid="status">Bereit</output><script>
const BACKEND=${JSON.stringify(backendUrl)};
const state={token:null,user:null,household:null,outbox:[]};
const $=id=>document.getElementById(id);
function show(message){$('status').textContent=String(message);$('identity').textContent=state.user?state.user.email:'';$('household').textContent=state.household?state.household.name:'';$('entries').textContent=JSON.stringify(state.entries||[]);$('accounts').textContent=JSON.stringify(state.accounts||[]);$('outbox').textContent=JSON.stringify(state.outbox);}
async function raw(path,init={}){const headers={'x-haushaltsapp-cloud-test':'1',...(state.token?{authorization:'Bearer '+state.token}:{}),...(init.body?{'content-type':'application/json'}:{})};const response=await fetch(BACKEND+path,{...init,headers:{...headers,...(init.headers||{})}});let data=null;try{data=await response.json()}catch{}return {status:response.status,data};}
async function api(path,init={}){const result=await raw(path,init);if(result.status<200||result.status>=300){const error=new Error(result.data?.error||('HTTP '+result.status));error.status=result.status;error.data=result.data;throw error}return result.data;}
async function login(person){const result=await raw('/test/login?user='+encodeURIComponent(person));if(result.status!==200)throw new Error('Synthetischer Login fehlgeschlagen');state.token=result.data.token;state.user=await api('/me');const snapshot=await api('/sync/snapshot');state.household=snapshot.households[0]||null;show('Angemeldet: '+state.user.email);return {user:state.user,household:state.household};}
async function refresh(){const snapshot=await api('/sync/snapshot');state.household=snapshot.households[0]||null;state.entries=state.household?await api('/households/'+encodeURIComponent(state.household.id)+'/entries'):[];state.accounts=state.household?await api('/households/'+encodeURIComponent(state.household.id)+'/accounts'):[];show('Aktualisiert');return {snapshot,entries:state.entries,accounts:state.accounts};}
async function createShared(label,amount,requestId,visibility='shared'){const result=await api('/households/'+encodeURIComponent(state.household.id)+'/entries',{method:'POST',body:JSON.stringify({request_id:requestId,amount_cents:amount,booked_on:'2026-11-30',visibility,merchant:label,category:'Test'})});await refresh();return result;}
async function updateShared(id,expected,amount,requestId){return raw('/households/'+encodeURIComponent(state.household.id)+'/entries/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({request_id:requestId,expected_version:expected,amount_cents:amount})});}
async function deleteShared(id,expected,requestId,confirmed){if(!confirmed)throw new Error('Bestätigung erforderlich');const result=await api('/households/'+encodeURIComponent(state.household.id)+'/entries/'+encodeURIComponent(id)+'/delete',{method:'POST',body:JSON.stringify({request_id:requestId,expected_version:expected})});await refresh();return result;}
async function createPersonal(label,amount,requestId){return api('/personal-entries',{method:'POST',body:JSON.stringify({request_id:requestId,amount_cents:amount,booked_on:'2026-11-30',merchant:label,category:'Privat'})});}
async function listPersonal(){return api('/personal-entries');}
async function createAccount(name,visibility){return api('/households/'+encodeURIComponent(state.household.id)+'/accounts',{method:'POST',body:JSON.stringify({name,balance_cents:12345,as_of:'2026-11-30',visibility})});}
async function updateAccount(id,version,visibility){return api('/households/'+encodeURIComponent(state.household.id)+'/accounts/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({expected_version:version,visibility})});}
async function getSharedPlan(){return api('/households/'+encodeURIComponent(state.household.id)+'/joint-plan');}
async function saveSharedPlan(contributionCents,budgets,expectedVersion,requestId){return api('/households/'+encodeURIComponent(state.household.id)+'/joint-plan',{method:'PUT',body:JSON.stringify({request_id:requestId,expected_version:expectedVersion,contribution_cents:contributionCents,budgets})});}
async function saveSharedPlanRaw(contributionCents,budgets,expectedVersion,requestId){return raw('/households/'+encodeURIComponent(state.household.id)+'/joint-plan',{method:'PUT',body:JSON.stringify({request_id:requestId,expected_version:expectedVersion,contribution_cents:contributionCents,budgets})});}
async function removeMember(id){return api('/households/'+encodeURIComponent(state.household.id)+'/members/'+encodeURIComponent(id),{method:'DELETE'});}
async function leave(){const result=await api('/households/'+encodeURIComponent(state.household.id)+'/leave',{method:'POST'});await refresh();return result;}
async function queueShared(label,amount,requestId){const payload={request_id:requestId,amount_cents:amount,booked_on:'2026-11-30',visibility:'shared',merchant:label,category:'Test'};try{await api('/households/'+encodeURIComponent(state.household.id)+'/entries',{method:'POST',body:JSON.stringify(payload)});await refresh();return {queued:false,sent:1}}catch(error){if(error.name!=='TypeError'&&![502,503].includes(error.status))throw error;state.outbox.push(payload);show('Offline vorgemerkt');return {queued:true,sent:0}}}
async function syncOutbox(){let sent=0;for(const payload of [...state.outbox]){await api('/households/'+encodeURIComponent(state.household.id)+'/entries',{method:'POST',body:JSON.stringify(payload)});state.outbox=state.outbox.filter(item=>item.request_id!==payload.request_id);sent+=1}await refresh();return {sent,remaining:state.outbox.length,entries:state.entries}}
window.harness={state,raw,api,login,refresh,createShared,updateShared,deleteShared,createPersonal,listPersonal,createAccount,updateAccount,getSharedPlan,saveSharedPlan,saveSharedPlanRaw,removeMember,leave,queueShared,syncOutbox};
show('Bereit');
</script></body></html>`;
}

async function startHarnessServer(backendUrl) {
  const server = http.createServer((request, response) => {
    if ((request.url || '/').split('?')[0] !== '/') { response.writeHead(404); return response.end('not found'); }
    response.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff'});
    response.end(html(backendUrl));
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return {server, origin: `http://127.0.0.1:${server.address().port}`};
}

async function startBackend(port, origin) {
  const child = spawn(process.execPath, [path.join(root, 'backend', 'server.js')], {
    cwd: path.join(root, 'backend'),
    env: {...process.env, PORT: String(port), DEV_HOST: '127.0.0.1', DB_PATH: ':memory:', NODE_ENV: 'test', MOBILE_TWO_USER_UI_TEST: '1', SHARED_FINANCE_EXPERIMENTAL: '1', PILOT_WEB_ORIGIN: origin},
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let diagnostics = '';
  child.stderr.on('data', chunk => { diagnostics = (diagnostics + chunk.toString()).slice(-2000); });
  child.stdout.on('data', chunk => { diagnostics = (diagnostics + chunk.toString()).slice(-2000); });
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try { const response = await fetch(`http://127.0.0.1:${port}/health`); if (response.ok) return {child, url: `http://127.0.0.1:${port}`, diagnostics}; } catch {}
    if (child.exitCode !== null) throw new Error(`Testbackend beendet: ${diagnostics}`);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  child.kill();
  throw new Error(`Testbackend nicht erreichbar: ${diagnostics}`);
}

async function stopBackend(backend) {
  if (!backend?.child || backend.child.exitCode !== null) return;
  backend.child.kill();
  await new Promise(resolve => { const timer = setTimeout(resolve, 2000); backend.child.once('exit', () => { clearTimeout(timer); resolve(); }); });
}
async function closeServer(server) { if (server) await new Promise(resolve => server.close(() => resolve())); }
async function openPage(context, origin) { const page = await context.newPage(); await page.goto(origin + '/', {waitUntil: 'domcontentloaded'}); await page.waitForFunction(() => Boolean(window.harness)); return page; }
async function loggedIn(page, person) { return page.evaluate(personValue => window.harness.login(personValue), person); }
async function refreshed(page) { return page.evaluate(() => window.harness.refresh()); }
async function req(page, expression, ...args) { return page.evaluate(({expression, args}) => window.harness[expression](...args), {expression, args}); }
async function createContexts(browser, origin) {
  const ownerContext = await browser.newContext({locale: 'de-DE', colorScheme: 'light', viewport: {width: 1280, height: 900}});
  const memberContext = await browser.newContext({locale: 'de-DE', colorScheme: 'dark', viewport: {width: 390, height: 844}});
  return {ownerContext, memberContext, owner: await openPage(ownerContext, origin), member: await openPage(memberContext, origin)};
}

async function runScenario(browser, id, action) {
  const backendPort = await freePort();
  const harness = await startHarnessServer(`http://127.0.0.1:${backendPort}`);
  let backend;
  let contexts;
  try {
    backend = await startBackend(backendPort, harness.origin);
    contexts = await createContexts(browser, harness.origin);
    return {id, status: 'PASS', ...(await action({...contexts, backend}))};
  } catch (error) {
    return {id, status: 'FAIL', reason: error.message};
  } finally {
    await contexts?.ownerContext.close().catch(() => {});
    await contexts?.memberContext.close().catch(() => {});
    await stopBackend(backend);
    await closeServer(harness.server);
  }
}

async function setup({owner, member}) {
  const first = await loggedIn(owner, 1);
  const second = await loggedIn(member, 2);
  assert.notEqual(first.user.id, second.user.id);
  assert.equal(first.household.id, second.household.id);
  assert.equal(first.household.role, 'owner');
  assert.equal(second.household.role, 'member');
  await refreshed(owner); await refreshed(member);
  return {householdId: first.household.id, ownerId: first.user.id, memberId: second.user.id};
}

async function main() {
  assert.ok(edge, 'Microsoft Edge wurde nicht gefunden');
  let chromium;
  try { ({chromium} = require('./playwright-loader.cjs')); } catch (error) { throw new Error('Playwright ist nicht installiert.', {cause: error}); }
  const browser = await chromium.launch({executablePath: edge, headless: true});
  const scenarios = [];
  scenarios.push(await runScenario(browser, 'authenticated-identities', async pages => {
    const setupResult = await setup(pages);
    return {expected: 'Zwei authentifizierte synthetische Benutzer im selben Testhaushalt', actual: `${setupResult.ownerId} und ${setupResult.memberId} getrennt autorisiert`};
  }));
  scenarios.push(await runScenario(browser, 'concurrent-conflict', async pages => {
    await setup(pages);
    const created = await req(pages.member, 'createShared', 'Browser Konfliktfixture', 2200, 'concurrent-' + crypto.randomUUID());
    const target = (await refreshed(pages.member)).entries.find(entry => entry.id === created.id);
    assert.ok(target); assert.ok((await refreshed(pages.owner)).entries.some(entry => entry.id === target.id));
    assert.equal((await req(pages.owner, 'updateShared', target.id, target.version, 2300, 'owner-' + crypto.randomUUID())).status, 200);
    const stale = await req(pages.member, 'updateShared', target.id, target.version, 2400, 'member-' + crypto.randomUUID());
    assert.equal(stale.status, 409);
    assert.equal((await refreshed(pages.member)).entries.find(entry => entry.id === target.id).amount_cents, 2300);
    return {expected: 'Gleiche Version wird nur einmal akzeptiert', actual: 'Owner-Änderung sichtbar, veraltete Member-Änderung mit HTTP 409 abgewiesen'};
  }));
  scenarios.push(await runScenario(browser, 'offline-replay', async pages => {
    await setup(pages); await pages.owner.context().setOffline(true);
    const queued = await req(pages.owner, 'queueShared', 'Browser Offlinebuchung', 3100, 'offline-' + crypto.randomUUID());
    assert.equal(queued.queued, true); await pages.owner.context().setOffline(false);
    const replay = await req(pages.owner, 'syncOutbox');
    assert.equal(replay.sent, 1); assert.equal(replay.remaining, 0);
    const replayAgain = await req(pages.owner, 'syncOutbox');
    assert.equal(replayAgain.sent, 0); assert.equal(replayAgain.entries.filter(entry => entry.merchant === 'Browser Offlinebuchung').length, 1);
    return {expected: 'Offlinebuchung wird genau einmal nach Wiederverbindung übertragen', actual: 'Outbox 1→0, zweiter Replay 0, Serverdatensatz genau einmal'};
  }));
  scenarios.push(await runScenario(browser, 'delete-sync', async pages => {
    await setup(pages);
    const created = await req(pages.owner, 'createShared', 'Browser Löschfixture', 1700, 'delete-' + crypto.randomUUID());
    const target = (await refreshed(pages.owner)).entries.find(entry => entry.id === created.id);
    assert.ok((await refreshed(pages.member)).entries.some(entry => entry.id === target.id));
    await req(pages.owner, 'deleteShared', target.id, target.version, 'delete-confirmed-' + crypto.randomUUID(), true);
    assert.equal((await refreshed(pages.member)).entries.some(entry => entry.id === target.id), false);
    return {expected: 'Bestätigte synthetische Löschung synchronisiert sich ohne Wiederkehr', actual: 'Konkreter Datensatz auf beiden Kontexten geprüft und danach nicht mehr sichtbar'};
  }));
  scenarios.push(await runScenario(browser, 'account-sharing', async pages => {
    const identity = await setup(pages);
    const account = await req(pages.owner, 'createAccount', 'Browser Privatkonto', 'private');
    assert.equal((await refreshed(pages.member)).accounts.some(item => item.id === account.id), false);
    await req(pages.owner, 'updateAccount', account.id, account.version, 'shared');
    assert.equal((await refreshed(pages.member)).accounts.some(item => item.id === account.id), true);
    const shared = (await refreshed(pages.owner)).accounts.find(item => item.id === account.id);
    await req(pages.owner, 'updateAccount', account.id, shared.version, 'private');
    assert.equal((await refreshed(pages.member)).accounts.some(item => item.id === account.id), false);
    return {expected: 'Freigabe wird sichtbar und Rücknahme entfernt sie wieder', actual: `Konto ${identity.ownerId} privat→gemeinsam→privat geprüft`};
  }));
  scenarios.push(await runScenario(browser, 'revoke-access', async pages => {
    const identity = await setup(pages); await req(pages.owner, 'removeMember', identity.memberId);
    const denied = await req(pages.member, 'raw', '/households/' + encodeURIComponent(identity.householdId) + '/entries');
    assert.equal(denied.status, 403); assert.equal((await req(pages.owner, 'raw', '/sync/snapshot')).status, 200);
    return {expected: 'Rechteentzug beendet den geschützten Zugriff', actual: 'Mitglied erhält HTTP 403, Owner bleibt berechtigt'};
  }));
  scenarios.push(await runScenario(browser, 'household-separation', async pages => {
    await setup(pages); const personal = await req(pages.member, 'createPersonal', 'Browser Private Daten bleiben', 4800, 'personal-' + crypto.randomUUID());
    await req(pages.member, 'leave'); const personalEntries = await req(pages.member, 'listPersonal');
    assert.ok(personalEntries.some(entry => entry.id === personal.id));
    const after = await req(pages.member, 'raw', '/sync/snapshot'); assert.equal(after.status, 200); assert.equal(after.data.households.length, 0);
    return {expected: 'Haushaltstrennung erhält private Daten', actual: 'Privatdatensatz erhalten, Haushalt nicht mehr autorisiert'};
  }));
  scenarios.push(await runScenario(browser, 'private-data-protection', async pages => {
    await setup(pages); const personal = await req(pages.owner, 'createPersonal', 'Browser Nur Privat', 5100, 'private-' + crypto.randomUUID());
    const shared = await req(pages.owner, 'createShared', 'Browser Gemeinsame Details', 5200, 'shared-' + crypto.randomUUID());
    const memberEntries = (await refreshed(pages.member)).entries; assert.ok(memberEntries.some(entry => entry.id === shared.id && entry.merchant === 'Browser Gemeinsame Details'));
    const ownPersonal = await req(pages.owner, 'listPersonal'); const otherPersonal = await req(pages.member, 'listPersonal');
    assert.ok(ownPersonal.some(entry => entry.id === personal.id)); assert.equal(otherPersonal.some(entry => entry.id === personal.id), false);
    return {expected: 'Private Buchungen bleiben nutzerbezogen', actual: 'Private Liste getrennt, gemeinsame Details nur im gemeinsamen Datensatz sichtbar'};
  }));
  scenarios.push(await runScenario(browser, 'shared-planning-sync', async pages => {
    await setup(pages);
    const initial = await req(pages.owner, 'getSharedPlan');
    assert.equal(initial.version, 1);
    const saved = await req(pages.owner, 'saveSharedPlan', 125000, [{category: 'Browser Planung', amount_cents: 50000}], initial.version, 'browser-plan-' + crypto.randomUUID());
    assert.equal(saved.version, 2);
    const memberView = await req(pages.member, 'getSharedPlan');
    assert.equal(memberView.contributions.find(item => item.user_id === saved.plan.contributions.find(row => row.amount_cents === 125000).user_id).amount_cents, 125000);
    assert.deepEqual(memberView.budgets, [{category: 'Browser Planung', amount_cents: 50000}]);
    const stale = await req(pages.member, 'saveSharedPlanRaw', 25000, memberView.budgets, 1, 'browser-plan-stale-' + crypto.randomUUID());
    assert.equal(stale.status, 409);
    return {expected: 'Gemeinsame Beiträge und Budgets werden versionsgebunden synchronisiert', actual: 'Owner-Änderung im Member-Kontext sichtbar, veraltete Änderung mit HTTP 409 abgewiesen'};
  }));
  await browser.close();
  console.log(JSON.stringify({schema: 'two-user-browser-transport-v3', syntheticOnly: true, dataReset: false, scenarios}, null, 2));
  process.exitCode = scenarios.some(item => item.status !== 'PASS') ? 1 : 0;
}

main().catch(error => { console.error(`FAIL browser-two-user-transport: ${error.message}`); process.exitCode = 1; });
