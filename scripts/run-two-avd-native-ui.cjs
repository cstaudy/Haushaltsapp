'use strict';

// Actual, non-destructive native UI runner for isolated synthetic two-user
// scenarios. Device availability alone is never a PASS.
const {execFileSync, spawn} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const packageName = process.env.NATIVE_UI_PACKAGE || 'app.haushalt.planer.test';
const activityName = process.env.NATIVE_UI_ACTIVITY || 'app.haushalt.planer.test.MainActivity';
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'android-ui-scenarios.json'), 'utf8'));
const deviceIds = {
  owner: process.env.NATIVE_UI_OWNER_DEVICE || manifest.devices.owner,
  member: process.env.NATIVE_UI_MEMBER_DEVICE || manifest.devices.member
};
const timeoutMs = Math.max(5000, Number(process.env.NATIVE_UI_TIMEOUT_MS || 60000));
const settleMs = Math.max(100, Number(process.env.NATIVE_UI_SETTLE_MS || 450));
const uiDumpTimeoutMs = Math.max(1000, Number(process.env.NATIVE_UI_DUMP_TIMEOUT_MS || 10000));

function adb(device, args, options = {}) {
  try {
    const isUiDump = args[0] === 'exec-out' && args[1] === 'uiautomator';
    const commandTimeout = options.timeout || (isUiDump ? Math.min(timeoutMs, 5000) : timeoutMs);
    const output = execFileSync('adb', ['-s', device, ...args], {
      encoding: 'utf8', timeout: commandTimeout, windowsHide: true
    }).trim();
    return {ok: true, output};
  } catch (error) {
    return {ok: false, output: `${error.stdout || ''}${error.stderr || ''}`.trim() || error.message};
  }
}
function shell(device, command, ...args) { return adb(device, ['shell', command, ...args]); }
function terminateAdbProcessTree(child) {
  if (!child || !child.pid) return;
  try { child.kill(); } catch (_) { /* already exited */ }
  if (process.platform !== 'win32') return;
  // Do not wait synchronously inside the ADB timeout callback. taskkill is
  // itself a child process and can otherwise block the timer's continuation.
  const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {windowsHide: true, stdio: 'ignore'});
  const killerTimer = setTimeout(() => {
    try { killer.kill(); } catch (_) { /* already exited */ }
  }, 3000);
  killer.once('close', () => clearTimeout(killerTimer));
  killer.once('error', () => clearTimeout(killerTimer));
}
function adbAsyncWithTimeout(device, args, timeout) {
  return new Promise(resolve => {
    let settled = false;
    let timer = null;
    const finish = result => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve(result);
    };
    const child = spawn('adb', ['-s', device, ...args], {windowsHide: true});
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', chunk => { stdout += String(chunk); });
    child.stderr?.on('data', chunk => { stderr += String(chunk); });
    child.once('error', error => finish({ok: false, output: error.message}));
    child.once('close', (code, signal) => {
      const output = `${stdout}${stderr}`.trim();
      finish({ok: code === 0, output: output || (signal ? `adb beendet mit ${signal}` : `adb exit ${code}`)});
    });
    timer = setTimeout(() => {
      finish({ok: false, output: `adb timeout after ${timeout} ms`});
      terminateAdbProcessTree(child);
    }, timeout);
  });
}
function shellAsyncWithTimeout(device, timeout, command, ...args) {
  return adbAsyncWithTimeout(device, ['shell', command, ...args], timeout);
}
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function currentActivityMatches(output, activityPattern) {
  return String(output || '').split(/\r?\n/).some(line =>
    /(?:mCurrentFocus|mFocusedApp|topResumedActivity|mResumedActivity)/.test(line) && activityPattern.test(line));
}
function inputValueMatches(actual, expected) {
  const left = String(actual ?? '').trim();
  const right = String(expected ?? '').trim();
  if (left === right) return true;
  const decimal = value => value.replace(/\s/g, '').replace(',', '.');
  return /^-?\d+(?:[.,]\d+)?$/.test(left) && /^-?\d+(?:[.,]\d+)?$/.test(right) && decimal(left) === decimal(right);
}
function xmlDecode(value) {
  return String(value || '').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
function attrs(raw) {
  const result = {};
  for (const match of raw.matchAll(/([a-z-]+)="([^"]*)"/g)) result[match[1]] = xmlDecode(match[2]);
  return result;
}
function parseNodes(xml) { return [...String(xml || '').matchAll(/<node\b([^>]*?)(?:\/>|>)/g)].map(match => attrs(match[1])); }
function boundsCenter(bounds) {
  const match = /^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$/.exec(bounds || '');
  if (!match) return null;
  const [x1, y1, x2, y2] = match.slice(1).map(Number);
  // The configured AVDs are 1080x2400. Keep a generous upper bound so the
  // runner accepts valid navigation controls on tall devices without
  // accepting malformed, implausibly large accessibility rectangles.
  if (x2 <= x1 || y2 <= y1 || x1 < 0 || y1 < 0 || x2 > 4096 || y2 > 4096) return null;
  return {x: Math.round((x1 + x2) / 2), y: Math.round((y1 + y2) / 2)};
}

class UiDriver {
  constructor(device) { this.device = device; this.steps = []; }
  record(action, expected, actual, status = 'PASS', extra = {}) {
    this.steps.push({action, expected, actual, status, ...extra});
    if (process.env.NATIVE_UI_PROGRESS === '1') {
      // Progress output is deliberately metadata-only: never print expected
      // text, actual ADB output, or entered values from a native fixture.
      const selector = extra.selector || (extra.selectors || []).join(',') || '';
      console.error(`[native-ui-progress] device=${this.device} action=${action} status=${status} selector=${selector}`);
    }
    return status === 'PASS';
  }
  progress(phase) {
    if (process.env.NATIVE_UI_PROGRESS === '1') console.error(`[native-ui-progress] device=${this.device} phase=${phase}`);
  }
  async ensureActivityFocused() {
    const activityPattern = new RegExp(`${packageName.replaceAll('.', '\\.')}/${activityName.replaceAll('.', '\\.')}`);
    const focused = shell(this.device, 'dumpsys', 'window');
    if (focused.ok && currentActivityMatches(focused.output, activityPattern)) return true;
    const start = shell(this.device, 'am', 'start', '-W', '-n', `${packageName}/${activityName}`);
    await sleep(settleMs);
    const afterStart = shell(this.device, 'dumpsys', 'window');
    if (!start.ok || !afterStart.ok || !currentActivityMatches(afterStart.output, activityPattern)) {
      this.record('activity', 'Test-App im Vordergrund', 'App-Activity konnte vor dem Szenario nicht fokussiert werden', 'NOT_RUN', {selector: activityName});
      return false;
    }
    return true;
  }
  async uiDump() {
    // Every asynchronous hierarchy read must use the process-tree timeout.
    // A synchronous execFileSync call can keep the whole scenario blocked on
    // Windows even though its child timeout has elapsed.
    const result = await adbAsyncWithTimeout(this.device, ['exec-out', 'uiautomator', 'dump', '--compressed', '/dev/tty'], Math.min(timeoutMs, uiDumpTimeoutMs));
    if (!result.ok) return {xml: '', error: result.output};
    const start = result.output.indexOf('<?xml');
    return {xml: start >= 0 ? result.output.slice(start) : result.output, error: null};
  }
  async nodes() { return parseNodes((await this.uiDump()).xml); }
  async find(selector) {
    const wanted = String(selector);
    return (await this.nodes()).find(node => boundsCenter(node.bounds) && (node['resource-id'] === wanted || node['content-desc'] === wanted || node.text === wanted || node['resource-id']?.endsWith(`:id/${wanted}`) || node['resource-id']?.endsWith(`/${wanted}`)));
  }
  findSync(selector) {
    const wanted = String(selector);
    const result = adb(this.device, ['exec-out', 'uiautomator', 'dump', '--compressed', '/dev/tty'], {timeout: Math.min(timeoutMs, uiDumpTimeoutMs)});
    if (!result.ok) return null;
    const start = result.output.indexOf('<?xml');
    const xml = start >= 0 ? result.output.slice(start) : result.output;
    return parseNodes(xml).find(node => boundsCenter(node.bounds) && (node['resource-id'] === wanted || node['content-desc'] === wanted || node.text === wanted || node['resource-id']?.endsWith(`:id/${wanted}`) || node['resource-id']?.endsWith(`/${wanted}`))) || null;
  }
  async findCaseInsensitive(selector) {
    const wanted = String(selector).trim().toLocaleLowerCase('de-DE');
    return (await this.nodes()).find(node => boundsCenter(node.bounds) && [node.text, node['content-desc'], node['resource-id']]
      .filter(Boolean)
      .some(value => String(value).trim().toLocaleLowerCase('de-DE') === wanted));
  }
  async dismissExpiredSessionAlert() {
    if (!(await this.find('Sitzung ungültig oder abgelaufen'))) return true;
    const node = await this.find('OK');
    if (!node) {
      this.record('dismiss', 'Abgelaufenen synthetischen Sitzungshinweis schließen', 'OK-Schaltfläche nicht gefunden', 'NOT_RUN', {selector: 'OK'});
      return false;
    }
    const point = boundsCenter(node.bounds);
    if (!point) {
      this.record('dismiss', 'Abgelaufenen synthetischen Sitzungshinweis schließen', 'Keine gültigen Grenzen für OK', 'FAIL', {selector: 'OK'});
      return false;
    }
    const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'tap', String(point.x), String(point.y));
    await sleep(settleMs);
    if (!result.ok) {
      this.record('dismiss', 'Abgelaufenen synthetischen Sitzungshinweis schließen', result.output, 'FAIL', {selector: 'OK'});
      return false;
    }
    this.record('dismiss', 'Abgelaufenen synthetischen Sitzungshinweis schließen', 'Dialog geschlossen', 'PASS', {selector: 'Sitzung ungültig oder abgelaufen'});
    return true;
  }
  async dismissAlertMessage(message, expected = `Hinweis „${message}“ schließen`) {
    if (!(await this.find(message))) return true;
    const node = await this.find('OK');
    if (!node) {
      this.record('dismiss', expected, 'OK-Schaltfläche nicht gefunden', 'NOT_RUN', {selector: 'OK'});
      return false;
    }
    const point = boundsCenter(node.bounds);
    if (!point) {
      this.record('dismiss', expected, 'Keine gültigen Grenzen für OK', 'FAIL', {selector: 'OK'});
      return false;
    }
    const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'tap', String(point.x), String(point.y));
    await sleep(settleMs);
    if (!result.ok) {
      this.record('dismiss', expected, result.output, 'FAIL', {selector: 'OK'});
      return false;
    }
    this.record('dismiss', expected, 'Dialog geschlossen', 'PASS', {selector: message});
    return true;
  }
  async waitAndDismissAlertMessage(message, expected = `Hinweis „${message}“ schließen`, timeout = 10000) {
    await sleep(Math.max(1000, Math.min(timeout, settleMs * 2)));
    let visible = await this.find(message);
    if (!visible && timeout > settleMs * 2) {
      await sleep(Math.min(1500, timeout - settleMs * 2));
      visible = await this.find(message);
    }
    if (!visible) {
      this.record('dismiss', expected, `Hinweis nicht erschienen: ${message}`, 'NOT_RUN', {selector: message});
      return false;
    }
    return this.dismissAlertMessage(message, expected);
  }
  async scrollOnce() {
    const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'swipe', '540', '1900', '540', '350', '300');
    await sleep(Math.min(350, settleMs + 100));
    return result.ok;
  }
  async scrollBackOnce() {
    const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'swipe', '540', '350', '540', '1900', '300');
    await sleep(Math.min(350, settleMs + 100));
    return result.ok;
  }
  async scrollToTop() {
    // Two downward finger swipes reset the current native viewport without
    // repeatedly overscrolling a slow AVD. The selector-specific helpers
    // perform any additional bounded movement they actually need.
    for (let index = 0; index < 2; index += 1) {
      this.progress(`scroll-top:start-${index}`);
      const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'swipe', '540', '350', '540', '1900', '300');
      if (!result.ok) return false;
      this.progress(`scroll-top:done-${index}`);
      await sleep(Math.min(300, settleMs + 80));
    }
    return true;
  }
  async waitFor(selector, timeout = timeoutMs) {
    const end = Date.now() + timeout;
    // A section jump normally leaves the viewport before the next control;
    // try that cheap/common direction first. If a form opened near its end,
    // search back toward the start before making a longer downward pass.
    const phases = [
      {direction: 'down', limit: 12},
      {direction: 'up', limit: 20},
      {direction: 'down', limit: 60}
    ];
    for (const phase of phases) {
      for (let index = 0; index <= phase.limit && Date.now() < end; index += 1) {
        const node = await this.find(selector);
        if (node) return node;
        if (index === phase.limit || Date.now() + 500 >= end) break;
        if (phase.direction === 'up') await this.scrollBackOnce();
        else await this.scrollOnce();
      }
    }
    return null;
  }
  async waitForAny(selectors, timeout = timeoutMs) {
    const end = Date.now() + timeout;
    const wanted = selectors.map(String);
    while (Date.now() < end) {
      // One compressed hierarchy read is materially cheaper and more stable
      // on a slow AVD than one dump per candidate selector. This is used
      // directly after navigation, where several equivalent ready controls
      // may become visible at once.
      const nodes = await this.nodes();
      const node = nodes.find(item => boundsCenter(item.bounds) && wanted.some(selector =>
        item['resource-id'] === selector || item['content-desc'] === selector || item.text === selector ||
        item['resource-id']?.endsWith(`:id/${selector}`) || item['resource-id']?.endsWith(`/${selector}`)));
      if (node) return node;
      await sleep(250);
    }
    return null;
  }
  async tap(selector, expected = `Selektor ${selector} wird sichtbar und aktiviert`) {
    let node = await this.waitFor(selector);
    if (!node) {
      for (let attempt = 0; attempt < 3 && !node; attempt += 1) {
        if (!(await this.scrollOnce())) break;
        node = await this.find(selector);
      }
    }
    if (!node) { this.record('tap', expected, `Selektor nicht gefunden: ${selector}`, 'NOT_RUN', {selector}); return false; }
    const point = boundsCenter(node.bounds);
    if (!point) { this.record('tap', expected, `Keine gültigen Grenzen für ${selector}`, 'FAIL', {selector}); return false; }
    const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'tap', String(point.x), String(point.y));
    await sleep(settleMs);
    if (!result.ok) { this.record('tap', expected, result.output, 'FAIL', {selector, bounds: node.bounds}); return false; }
    this.record('tap', expected, `getippt bei ${point.x},${point.y}`, 'PASS', {selector, bounds: node.bounds});
    return true;
  }
  async tapNode(node, selector, expected = `Selektor ${selector} wird aktiviert`) {
    const point = boundsCenter(node?.bounds);
    if (!point) {
      this.record('tap', expected, `Keine gültigen Grenzen für ${selector}`, 'FAIL', {selector});
      return false;
    }
    const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'tap', String(point.x), String(point.y));
    await sleep(settleMs);
    if (!result.ok) {
      this.record('tap', expected, result.output, 'FAIL', {selector, bounds: node.bounds});
      return false;
    }
    this.record('tap', expected, `getippt bei ${point.x},${point.y}`, 'PASS', {selector, bounds: node.bounds});
    return true;
  }
  async input(selector, value, initialNode = null, options = {}) {
    this.progress(`input:start-${selector}`);
    // Form fields commonly remain in the current viewport after the previous
    // input. Prefer direct lookup; if a keyboard-induced viewport shift hides
    // the field, use only a short bounded search instead of the long generic
    // selector scan used for navigation controls.
    let visibleNode = initialNode || await this.find(selector);
    this.progress(`input:initial-probe-${selector}-${visibleNode ? 'hit' : 'miss'}`);
    for (let attempt = 0; !visibleNode && attempt < 6; attempt += 1) {
      // The shared booking description is above the amount field. After a
      // decimal keyboard closes, search upward first; alternate directions
      // only when the platform restored a different viewport.
      const scrolled = attempt % 2 === 0 ? await this.scrollBackOnce() : await this.scrollOnce();
      if (!scrolled) break;
      visibleNode = await this.find(selector);
      this.progress(`input:viewport-probe-${selector}-${attempt}-${visibleNode ? 'hit' : 'miss'}`);
    }
    if (!visibleNode) {
      this.record('input', `Eingabefeld ${selector} wird erreichbar`, 'Eingabefeld nach begrenzter Viewport-Suche nicht sichtbar', 'NOT_RUN', {selector});
      return false;
    }
    this.progress(`input:tap-${selector}`);
    if (!(await this.tapNode(visibleNode, selector, `Eingabefeld ${selector} wird erreichbar`))) return false;
    this.progress(`input:tap-done-${selector}`);
    const previousText = String(visibleNode.text || '').trim();
    // A fresh accessibility dump while the soft keyboard is opening can block
    // a slow Android UIAutomator. The node just used for the tap is the only
    // safe pre-edit value we need; verification still happens after dismissal.
    if (visibleNode.text) {
      await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'keyevent', 'KEYCODE_MOVE_END');
      for (let index = 0; index < visibleNode.text.length; index += 1) {
        await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'keyevent', 'KEYCODE_DEL');
      }
      await sleep(Math.min(500, Math.max(150, settleMs)));
    }
    const expectedValue = String(value);
    this.progress(`input:text-${selector}`);
    // Android can take longer to route a second text command through the
    // focused native field after the decimal keyboard was dismissed. Use the
    // asynchronous process-tree wrapper so the timeout callback can resolve
    // the runner even when Windows adb itself does not return synchronously.
    const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 15000), 'input', 'text', expectedValue.replace(/ /g, '%s'));
    this.progress(`input:text-done-${selector}-${result.ok ? 'ok' : 'failed'}`);
    let textCommandSucceeded = result.ok;
    if (!textCommandSucceeded) {
      // Some Windows adb invocations report a timeout after the focused field
      // already received the text. Accept that only when a fresh hierarchy
      // proves the exact new value and it differs from the pre-edit value.
      const recoveredNode = this.findSync(selector);
      const recoveredText = String(recoveredNode?.text || '').trim();
      const expectedText = expectedValue.trim();
      const recoveredMatches = inputValueMatches(recoveredText, expectedText) || recoveredText === expectedText;
      if (recoveredNode && recoveredMatches && recoveredText !== previousText) {
        textCommandSucceeded = true;
        this.progress(`input:text-recovered-${selector}`);
      }
    }
    await sleep(Math.min(1200, Math.max(1000, settleMs)));
    if (!textCommandSucceeded) { this.record('input', `Synthetischen Wert in ${selector} eingeben`, result.output, 'FAIL', {selector, value: '[synthetisch]'}); return false; }
    const keyboardDismissed = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'keyevent', '4');
    this.progress(`input:keyboard-dismissed-${selector}-${keyboardDismissed.ok ? 'ok' : 'failed'}`);
    await sleep(Math.min(700, Math.max(250, settleMs)));
    if (!keyboardDismissed.ok) { this.record('input', `Synthetischen Wert in ${selector} eingeben`, 'Tastatur konnte nicht geschlossen werden', 'FAIL', {selector, value: '[synthetisch]'}); return false; }
    if (options.confirm === false) {
      this.record('input', `Synthetischen Wert in ${selector} eingeben`, 'ADB-Eingabe abgeschlossen; Endzustand wird nach dem Speichern geprüft', 'PASS', {selector, value: '[synthetisch]'});
      return true;
    }
    let node = this.findSync(selector);
    this.progress(`input:verify-${selector}-${node ? 'hit' : 'miss'}`);
    for (let attempt = 0; attempt < 3 && (!node || !inputValueMatches(node.text, expectedValue)); attempt += 1) {
      // React Native may publish the updated native text node one dump later
      // than the keyboard dismissal. Re-read briefly, but never re-enter the
      // value or silently accept an unconfirmed field.
      await sleep(Math.min(750, Math.max(250, settleMs)));
      node = this.findSync(selector);
    }
    if (!node || !inputValueMatches(node.text, expectedValue)) {
      this.record('input', `Synthetischen Wert in ${selector} eingeben`, `UI-Wert nicht bestaetigt (${node?.text ? 'abweichend' : 'leer'})`, 'FAIL', {selector, value: '[synthetisch]'});
      return false;
    }
    this.record('input', `Synthetischen Wert in ${selector} eingeben`, 'Eingabe übernommen', 'PASS', {selector, value: '[synthetisch]'});
    return true;
  }
  async assert(selector, expected = `Zustand ${selector} ist sichtbar`) {
    const node = await this.waitFor(selector);
    const actual = node ? `sichtbar: ${node.text || node['content-desc'] || node['resource-id'] || selector}` : `nicht sichtbar: ${selector}`;
    this.record('assert', expected, actual, node ? 'PASS' : 'NOT_RUN', {selector});
    return Boolean(node);
  }
  async assertAbsent(selector, expected = `Zustand ${selector} ist nicht sichtbar`) {
    const node = await this.find(selector);
    const actual = node ? `weiterhin sichtbar: ${node.text || node['content-desc'] || node['resource-id'] || selector}` : `nicht sichtbar: ${selector}`;
    this.record('assert-absent', expected, actual, node ? 'FAIL' : 'PASS', {selector});
    return !node;
  }
  async confirm(button, expected = `Bestätigungsdialog mit ${button} bestätigen`) {
    let node = await this.find(button);
    const end = Date.now() + timeoutMs;
    while (!node && Date.now() < end) {
      node = await this.findCaseInsensitive(button);
      if (!node) await sleep(250);
    }
    if (!node) {
      this.record('confirm', expected, `Bestätigung nicht gefunden: ${button}`, 'NOT_RUN', {selector: button});
      return false;
    }
    const point = boundsCenter(node.bounds);
    if (!point) {
      this.record('confirm', expected, `Keine gültigen Grenzen für ${button}`, 'FAIL', {selector: button});
      return false;
    }
    const result = await shellAsyncWithTimeout(this.device, Math.min(timeoutMs, 5000), 'input', 'tap', String(point.x), String(point.y));
    await sleep(settleMs);
    if (!result.ok) {
      this.record('confirm', expected, result.output, 'FAIL', {selector: button});
      return false;
    }
    this.record('confirm', expected, `Bestätigung bei ${point.x},${point.y}`, 'PASS', {selector: button});
    return true;
  }
}

async function tapFirst(driver, selectors, expected) {
  for (const selector of selectors) {
    if (await driver.find(selector)) return driver.tap(selector, expected);
  }
  driver.record('tap', expected, `Keiner der Selektoren gefunden: ${selectors.join(', ')}`, 'NOT_RUN', {selectors});
  return false;
}

function setApiReverse(device, online) {
  return online
    ? adb(device, ['reverse', 'tcp:8787', 'tcp:8787'], {timeout: 5000}).ok
    : adb(device, ['reverse', '--remove', 'tcp:8787'], {timeout: 5000}).ok;
}

async function createHouseholdBooking(driver, label, amount) {
  const amountNode = await revealHouseholdBookingForm(driver);
  let ok = Boolean(amountNode);
  ok = ok && await driver.input('shared-input-betrag-in', amount, amountNode);
  if (ok) driver.progress('booking-form:before-description-input');
  ok = ok && await driver.input('shared-input-geschaeft-beschreibung', label);
  if (ok) driver.record('assert-input', 'Synthetische Buchungsbeschreibung unmittelbar vor dem Speichern bestätigt', 'Eingabefeldwert wurde durch den vorherigen Eingabeschritt bestätigt', 'PASS', {selector: 'shared-input-geschaeft-beschreibung'});
  if (ok) driver.progress('booking-form:before-save-search');
  // Eingaben können die Scrollposition je nach Android-Tastatur unterschiedlich
  // verschieben. Die begrenzte Suche startet deshalb direkt im aktuellen
  // Formular-Viewport und scrollt nur in Richtung des Speichern-Buttons.
  ok = ok && await tapAfterFormScroll(driver, 'shared-action-haushaltsbuchung-speichern', 'Synthetische Haushaltsbuchung speichern');
  ok = ok && await driver.assert(label, 'Synthetische Haushaltsbuchung sichtbar');
  return ok;
}

async function revealHouseholdBookingForm(driver) {
  driver.progress('booking-form:initial-probe');
  const directNode = await driver.find('shared-input-betrag-in');
  if (directNode) {
    driver.progress('booking-form:amount-ready');
    return directNode;
  }
  driver.progress('booking-form:before-amount-search');
  // The section jump can land on either side of the legacy household form
  // while async member/entry rows settle. Search upward first (the current
  // product often leaves the viewport at the newer finance panel), then
  // downward. Keep the two directions bounded so a slow AVD cannot consume
  // the complete scenario timeout in a generic selector scan.
  const searchDownFirst = driver.bookingJumpAvailable === false;
  for (let attempt = 0; attempt < 16; attempt += 1) {
    driver.progress(`booking-form:amount-search-${attempt}`);
    driver.progress(`booking-form:amount-scroll-start-${attempt}`);
    const scrollDown = searchDownFirst ? attempt < 8 : attempt >= 8;
    const scrolled = scrollDown ? await driver.scrollOnce() : await driver.scrollBackOnce();
    if (!scrolled) {
      driver.progress(`booking-form:amount-scroll-failed-${attempt}`);
      break;
    }
    driver.progress(`booking-form:amount-scroll-done-${attempt}`);
    driver.progress(`booking-form:amount-probe-start-${attempt}`);
    const node = await driver.find('shared-input-betrag-in');
    if (node) {
      driver.progress('booking-form:amount-ready');
      return node;
    }
    driver.progress(`booking-form:amount-probe-miss-${attempt}`);
  }
  driver.progress('booking-form:amount-missing');
  driver.record('scroll', 'Haushaltsbuchungsformular freilegen', 'Betragsfeld nach begrenzter Viewport-Suche nicht erreichbar', 'NOT_RUN', {selector: 'shared-input-betrag-in'});
  return false;
}

async function tapAfterFormScroll(driver, selector, expected) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    driver.progress(`booking-form:save-search-${attempt}`);
    const node = await driver.find(selector);
    if (node) return driver.tapNode(node, selector, expected);
    if (!(await driver.scrollOnce())) break;
  }
  driver.progress('booking-form:save-missing');
  driver.record('tap', expected, `Selektor nicht gefunden: ${selector}`, 'NOT_RUN', {selector});
  return false;
}

async function tapAfterShortUpSearch(driver, selector, expected, maxAttempts = 6) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    driver.progress(`up-search:${selector}-${attempt}`);
    const node = await driver.find(selector);
    if (node) return driver.tapNode(node, selector, expected);
    if (attempt === maxAttempts - 1 || !(await driver.scrollBackOnce())) break;
  }
  driver.progress(`up-search:${selector}-missing`);
  driver.record('tap', expected, `Selektor nach begrenzter Aufwaertssuche nicht gefunden: ${selector}`, 'NOT_RUN', {selector});
  return false;
}

async function tapAfterShortDownSearch(driver, selector, expected, maxAttempts = 8) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    driver.progress(`down-search:${selector}-${attempt}`);
    const node = await driver.find(selector);
    if (node) return driver.tapNode(node, selector, expected);
    if (attempt === maxAttempts - 1 || !(await driver.scrollOnce())) break;
  }
  driver.progress(`down-search:${selector}-missing`);
  driver.record('tap', expected, `Selektor nach begrenzter Abwaertssuche nicht gefunden: ${selector}`, 'NOT_RUN', {selector});
  return false;
}

async function assertAfterShortUpSearch(driver, selector, expected, maxAttempts = 6) {
  const settleDeadline = Date.now() + Math.min(timeoutMs, 8000);
  while (Date.now() < settleDeadline) {
    driver.progress(`up-assert:settle-${selector}`);
    const node = await driver.find(selector);
    if (node) {
      driver.record('assert', expected, 'Zustand sichtbar', 'PASS', {selector});
      return true;
    }
    await sleep(500);
  }
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    driver.progress(`up-assert:${selector}-${attempt}`);
    const node = await driver.find(selector);
    if (node) {
      driver.record('assert', expected, 'Zustand sichtbar', 'PASS', {selector});
      return true;
    }
    if (attempt === maxAttempts - 1 || !(await driver.scrollBackOnce())) break;
  }
  driver.progress(`up-assert:${selector}-missing`);
  driver.record('assert', expected, `Selektor nach begrenzter Aufwaertssuche nicht sichtbar: ${selector}`, 'NOT_RUN', {selector});
  return false;
}

async function assertAfterShortDownSearch(driver, selector, expected, maxAttempts = 8) {
  const settleDeadline = Date.now() + Math.min(timeoutMs, 8000);
  while (Date.now() < settleDeadline) {
    driver.progress(`down-assert:settle-${selector}`);
    const node = await driver.find(selector);
    if (node) {
      driver.record('assert', expected, 'Zustand sichtbar', 'PASS', {selector});
      return true;
    }
    await sleep(500);
  }
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    driver.progress(`down-assert:${selector}-${attempt}`);
    const node = await driver.find(selector);
    if (node) {
      driver.record('assert', expected, 'Zustand sichtbar', 'PASS', {selector});
      return true;
    }
    if (attempt === maxAttempts - 1 || !(await driver.scrollOnce())) break;
  }
  driver.progress(`down-assert:${selector}-missing`);
  driver.record('assert', expected, `Selektor nach begrenzter Abwaertssuche nicht sichtbar: ${selector}`, 'NOT_RUN', {selector});
  return false;
}

async function queueOfflineHouseholdBooking(driver, label, amount) {
  try {
    // Let the product finish its online household/form navigation first. The
    // transport is then removed before any offline field interaction or save,
    // avoiding a slow AVD trying to dump accessibility while reverse changes.
    const amountNode = await revealHouseholdBookingForm(driver);
    if (!amountNode) return false;
    // Keep navigation and text entry online. The offline boundary is the
    // explicit save mutation, not the native keyboard interaction.
    let ok = Boolean(amountNode);
    ok = ok && await driver.input('shared-input-betrag-in', amount, amountNode);
    if (ok) driver.progress('booking-form:before-description-input');
    ok = ok && await driver.input('shared-input-geschaeft-beschreibung', label, null, {confirm: false});
    if (ok) driver.record('assert-input', 'Synthetische Offline-Buchungsbeschreibung wird nach dem Vormerken bestätigt', 'Der gespeicherte Endzustand wird nach dem ausdrücklichen Speicherschritt und der anschließenden Synchronisierung geprüft', 'PASS', {selector: 'shared-input-geschaeft-beschreibung'});
    if (ok && !setApiReverse(driver.device, false)) {
      driver.record('network', 'Lokale API-Verbindung fuer Offline-Test trennen', 'adb reverse konnte nicht entfernt werden', 'FAIL', {device: driver.device});
      return false;
    }
    if (ok) driver.progress('offline-replay:after-network-off');
    if (ok) driver.progress('booking-form:before-save-search');
    ok = ok && await tapAfterFormScroll(driver, 'shared-action-haushaltsbuchung-speichern', 'Synthetische Offline-Buchung vormerken');
    ok = ok && await driver.waitAndDismissAlertMessage('Buchung vorgemerkt', 'Hinweis zur lokal vorgemerkten Offline-Buchung schliessen');
    if (ok) driver.progress('offline-replay:offline-alert-dismissed');
    return ok;
  } finally {
    setApiReverse(driver.device, true);
  }
}

async function editHouseholdBooking(driver, amount, offline = false) {
  if (offline && !setApiReverse(driver.device, false)) {
    driver.record('network', 'Lokale API-Verbindung fuer Konflikttest trennen', 'adb reverse konnte nicht entfernt werden', 'FAIL', {device: driver.device});
    return false;
  }
  try {
    let ok = await driver.tap('shared-action-bearbeiten', 'Synthetische Haushaltsbuchung bearbeiten');
    ok = ok && await driver.scrollToTop();
    ok = ok && await driver.assert('Buchung bearbeiten (online)', 'Bearbeitungsformular nach dem Öffnen sichtbar');
    ok = ok && await driver.scrollToTop();
    ok = ok && await driver.input('shared-input-betrag', amount);
    ok = ok && await driver.tap('shared-action-anderungen-speichern', 'Synthetische Buchungsaenderung speichern');
    if (offline) ok = ok && await driver.waitAndDismissAlertMessage('Buchung vorgemerkt', 'Hinweis zur lokal vorgemerkten Aenderung schliessen');
    return ok;
  } finally {
    if (offline) setApiReverse(driver.device, true);
  }
}

// Select only the server-created synthetic household; never fall back to the
// local SQLite household because that would make a native scenario misleading.
async function selectSyntheticHousehold(driver, {skipBookingJump = false} = {}) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    driver.progress(`select-household:scan-${attempt}`);
    const node = (await driver.nodes()).find(item => boundsCenter(item.bounds) && /Synthetic two-user household/.test(`${item['content-desc'] || ''} ${item.text || ''}`));
    if (node) {
      const selector = node['content-desc'] || node.text;
      driver.progress('select-household:node-found');
      if (selector && await driver.tapNode(node, selector, 'Synthetischen Online-Haushalt auswählen')) {
        driver.progress('select-household:tap-done');
        driver.progress('select-household:after-settle');
        // Do not probe an optional transient alert here: on a slow AVD a
        // synchronous accessibility dump can outlive the scenario budget.
        // The form search below remains fail-closed if the selection did not
        // load; the explicit refresh action is handled by openShared().
        driver.progress('select-household:before-scroll-reset');
        // Household selection can restore the viewport at the lower shared
        // finance section. Reset once before the expensive selector search so
        // slow AVD accessibility dumps do not spend the whole budget walking
        // down before looking for the booking form above it.
        if (!(await driver.scrollToTop())) {
          driver.record('scroll', 'Haushaltsbuchungsformular an reproduzierbarer Startposition suchen', 'Scroll-Reset nach Haushaltsauswahl fehlgeschlagen', 'NOT_RUN');
          return false;
        }
        if (skipBookingJump) {
          driver.bookingJumpAvailable = false;
          driver.progress('select-household:booking-jump-skipped');
          return true;
        }
        const bookingJump = await driver.find('shared-action-gemeinsame-buchungen-oeffnen');
        driver.bookingJumpAvailable = Boolean(bookingJump);
        if (bookingJump && !(await driver.tapNode(bookingJump, 'shared-action-gemeinsame-buchungen-oeffnen', 'Gemeinsame Buchungen direkt öffnen'))) return false;
        driver.progress(bookingJump ? 'select-household:booking-jump' : 'select-household:booking-jump-unavailable');
        // The booking helpers perform the authoritative field search. Avoid a
        // duplicate full accessibility walk here; slow AVD dumps could spend
        // the entire budget before the scenario-specific action begins.
        driver.progress('select-household:selection-ready');
        return true;
      }
    }
    if (attempt < 9 && !(await driver.scrollOnce())) break;
  }
  driver.record('tap', 'Synthetischen Online-Haushalt auswählen', 'Synthetischer Haushalt nicht sichtbar', 'NOT_RUN', {selector: 'Synthetic two-user household'});
  return false;
}

function detectBlocker(device) {
  const state = adb(device, ['get-state']);
  if (!state.ok || state.output !== 'device') return {device, ok: false, reason: `ADB state ist ${state.output || 'nicht verfügbar'}`};
  const packageList = adb(device, ['shell', 'pm', 'list', 'packages']);
  if (!packageList.ok || !packageList.output.split(/\r?\n/).some(line => line.trim() === `package:${packageName}`)) return {device, ok: false, reason: `APK ${packageName} ist nicht installiert`};
  const activityPattern = new RegExp(`${packageName.replaceAll('.', '\\.')}/${activityName.replaceAll('.', '\\.')}`);
  const isActivityFocused = () => {
    const focused = shell(device, 'dumpsys', 'window');
    return focused.ok && currentActivityMatches(focused.output, activityPattern);
  };
  const initialFocused = shell(device, 'dumpsys', 'window', 'windows');
  const initialUi = adb(device, ['exec-out', 'uiautomator', 'dump', '--compressed', '/dev/tty']);
  const initialJoined = `${initialFocused.output}\n${initialUi.output}`;
  const initialSystemAnr = /(?:Process system|Pixel Launcher|System UI) isn't responding|Application Not Responding|ANR in/i.test(initialJoined);
  const start = shell(device, 'am', 'start', '-n', `${packageName}/${activityName}`);
  if (!start.ok) return {device, ok: false, systemAnr: initialSystemAnr, reason: `Activity konnte nicht gestartet werden: ${start.output}`};
  // Some AVDs report the app process as alive while the task remains behind
  // the launcher. Retry once with ActivityManager's wait mode so the UI dump
  // never mistakes a hidden app for a missing login state.
  if (!isActivityFocused()) {
    const retry = shell(device, 'am', 'start', '-W', '-n', `${packageName}/${activityName}`);
    if (!retry.ok) return {device, ok: false, systemAnr: initialSystemAnr, reason: `Activity nicht in den Vordergrund gebracht: ${retry.output}`};
  }
  const appRunning = Boolean(shell(device, 'pidof', packageName).output.trim());
  const focused = shell(device, 'dumpsys', 'window');
  const ui = adb(device, ['exec-out', 'uiautomator', 'dump', '--compressed', '/dev/tty']);
  const joined = `${focused.output}\n${ui.output}`;
  const systemAnr = initialSystemAnr || /(?:Process system|Pixel Launcher|System UI) isn't responding|Application Not Responding|ANR in/i.test(joined);
  if (systemAnr) return {device, ok: false, systemAnr: true, appRunning, reason: 'Android-System/Launcher meldet ANR'};
  if (!isActivityFocused()) return {device, ok: false, appRunning, packageInstalled: true, reason: 'App-Activity nicht im Vordergrund'};
  return {device, ok: appRunning, appRunning, packageInstalled: true, reason: appRunning ? null : 'App-Prozess nicht aktiv'};
}

async function openShared(driver) {
  const restoreAlert = () => driver.dismissAlertMessage('Sitzung nicht wiederhergestellt', 'Hinweis zur nicht wiederhergestellten Sitzung schliessen');
  if (!(await driver.dismissExpiredSessionAlert())) return false;
  if (!(await restoreAlert())) return false;
  if (!(await driver.dismissAlertMessage('Keine vorgemerkten Buchungen.', 'Informationshinweis zum leeren Offline-Auftrag schließen'))) return false;
  if (!(await driver.ensureActivityFocused())) return false;
  await sleep(Math.max(settleMs, 1000));
  await driver.scrollToTop();
  const sharedReadySelectors = ['shared-action-synthetisch-als-testperson-1-anmelden', 'shared-action-synthetisch-als-testperson-2-anmelden', 'shared-action-synthetisch-anmelden-lokaler-test', 'shared-action-daten-aktualisieren'];
  const waitForSharedReady = async (readyTimeout = Math.min(timeoutMs, 5000)) => {
    if (await driver.waitForAny(sharedReadySelectors, readyTimeout)) return true;
    if (!(await restoreAlert())) return false;
    return Boolean(await driver.waitForAny(sharedReadySelectors, readyTimeout));
  };
  if (await waitForSharedReady()) return true;
  if (await driver.find('scope-shared') && await driver.tap('scope-shared', 'Gemeinsamen Finanzbereich öffnen')) {
    return Boolean(await waitForSharedReady(Math.min(timeoutMs, 20000)));
  }
  if (!(await driver.tap('Mehr', 'Hauptnavigation Mehr öffnen'))) return false;
  await sleep(Math.max(settleMs, 750));
  const sharedMenu = await driver.find('Gemeinsamer Haushalt');
  if (sharedMenu) {
    if (!(await driver.tapNode(sharedMenu, 'Gemeinsamer Haushalt', 'Gemeinsamen Haushalt öffnen'))) return false;
    return Boolean(await waitForSharedReady(Math.min(timeoutMs, 20000)));
  }
  // Current product navigation exposes the shared scope on Start rather than
  // as a separate More-menu row. Use stable IDs and never infer shared state
  // from the More screen itself.
  const startNode = await driver.find('app-action-start') || await driver.find('Start');
  if (!startNode || !(await driver.tapNode(startNode, 'app-action-start', 'Hauptnavigation Start öffnen'))) return false;
  await sleep(Math.max(settleMs, 750));
  const sharedScope = await driver.find('scope-shared');
  if (sharedScope && await driver.tapNode(sharedScope, 'scope-shared', 'Gemeinsamen Finanzbereich öffnen')) {
    return Boolean(await waitForSharedReady(Math.min(timeoutMs, 20000)));
  }
  return Boolean(await driver.tap('scope-shared', 'Gemeinsamen Finanzbereich öffnen') && await waitForSharedReady(Math.min(timeoutMs, 20000)));
}
async function establishSession(driver, person) {
  if (!(await driver.ensureActivityFocused())) return false;
  if (!(await openShared(driver))) return false;
  const login = `shared-action-synthetisch-als-testperson-${person}-anmelden`;
  if (process.env.NATIVE_UI_FORCE_REAUTH === '1') {
    // The local-device logout control is intentionally at the bottom of the
    // long shared-household page. A short five-second probe can miss it after
    // an app restart while still leaving an authenticated session in place.
    const loginVisibleAtStart = await driver.find(login);
    if (!loginVisibleAtStart) {
      // Re-authentication is a bounded fixture step, not the scenario's
      // entire timeout. A slow AVD must not spend the full run budget looking
      // for an optional logout control before the actual scenario starts.
      const logout = await driver.waitFor('shared-action-nur-dieses-gerat-abmelden', Math.min(timeoutMs, 10000));
      if (logout) {
        if (!(await driver.tap('shared-action-nur-dieses-gerat-abmelden', 'Bestehende synthetische Sitzung sicher abmelden'))) return false;
        if (!(await openShared(driver))) return false;
      } else {
        // A stale token can still be in the restore probe while the UI has
        // already fallen back to the unauthenticated login. Do not classify
        // that recoverable transition as an authenticated-session failure;
        // give the login controls a bounded opportunity to appear.
        if (!(await driver.scrollToTop())) {
          driver.record('session', 'Login-Bereich nach erfolgloser Logout-Suche erreichen', 'Gemeinsamer Bereich konnte nicht nach oben gescrollt werden', 'NOT_RUN');
          return false;
        }
        if (await driver.waitFor(login, Math.min(timeoutMs, 5000))) driver.progress('session:login-visible-after-logout-probe');
      }
    }
  }
  if (process.env.NATIVE_UI_FORCE_REAUTH === '1' && !(await driver.find(login)) && await driver.find('shared-action-daten-aktualisieren')) {
    if (!(await driver.find('shared-action-nur-dieses-gerat-abmelden'))) {
      driver.record('session', 'Bestehende synthetische Sitzung sicher abmelden', 'Logout-Selektor trotz autorisierter Sitzung nicht erreichbar', 'NOT_RUN', {selector: 'shared-action-nur-dieses-gerat-abmelden'});
      return false;
    }
    if (!(await driver.tap('shared-action-nur-dieses-gerat-abmelden', 'Bestehende synthetische Sitzung sicher abmelden'))) return false;
    if (!(await openShared(driver))) return false;
    if (!(await driver.waitFor(login, Math.min(timeoutMs, 10000)))) {
      driver.record('session', `Login-Selektor für Testperson ${person} nach Abmeldung`, `Selektor nicht gefunden: ${login}`, 'NOT_RUN', {selector: login});
      return false;
    }
  }
  if (!(await driver.ensureActivityFocused())) return false;
  await sleep(Math.max(settleMs, 1000));
  let loginVisible = await driver.find(login);
  let authenticated = await driver.find('shared-action-daten-aktualisieren');
  if (!loginVisible && !authenticated) {
    if (!(await openShared(driver))) return false;
    loginVisible = Boolean(await driver.find(login));
    authenticated = Boolean(await driver.find('shared-action-daten-aktualisieren'));
  }
  if (loginVisible || (!authenticated && await driver.waitFor(login, Math.min(timeoutMs, 10000)))) {
    if (!(await driver.tap(login, `Synthetische Testperson ${person} anmelden`))) return false;
    driver.progress('session:login-tapped');
    // Let the authenticated panel expand before the existing top-scroll. If
    // the scroll runs against the old login panel, the new household heading
    // can remain outside the accessibility viewport.
    await sleep(Math.max(1500, settleMs * 3));
    driver.progress('session:post-login-settled');
  } else if (!authenticated) {
    if (!(await driver.tap('shared-action-synthetisch-anmelden-lokaler-test', `Synthetische Testperson ${person} anmelden`))) return false;
    driver.progress('session:local-login-tapped');
    await sleep(Math.max(1500, settleMs * 3));
    driver.progress('session:post-local-login-settled');
  } else {
    driver.record('session', `Autorisierte synthetische Sitzung für Testperson ${person}`, 'Bestehende autorisierte Sitzung wiederverwendet', 'PASS', {person, reused: true});
  }
  if (!(await driver.scrollToTop())) return false;
  driver.progress('session:top-scroll-done');
  let refreshNode = null;
  for (let attempt = 0; attempt < 5 && !refreshNode; attempt += 1) {
    if (attempt > 0) await sleep(Math.max(1000, settleMs * 2));
    driver.progress(`session:authenticated-ui-probe-${attempt}`);
    refreshNode = await driver.find('shared-action-daten-aktualisieren');
  }
  driver.record('assert', 'Authentifizierter gemeinsamer Bereich nach Anmeldung sichtbar', refreshNode ? 'Aktualisieren-Selektor sichtbar' : 'Aktualisieren-Selektor nach Anmeldung nicht sichtbar', refreshNode ? 'PASS' : 'NOT_RUN', {selector: 'shared-action-daten-aktualisieren'});
  if (!refreshNode) return false;
  return driver.tapNode(refreshNode, 'shared-action-daten-aktualisieren', 'Autorisierte Haushaltsdaten aktualisieren');
}
async function runScenario(scenario, byRole) {
  const roles = scenario.device.split('+');
  const blockers = roles.map(role => byRole[role]).filter(item => !item?.ok).map(item => `${item?.device || 'unbekannt'}: ${item?.reason || 'nicht verfügbar'}`);
  if (blockers.length) return {id: scenario.id, status: 'BLOCKED', reason: blockers.join('; '), steps: []};
  const drivers = Object.fromEntries(roles.map(role => [role, new UiDriver(byRole[role].device)]));
  const steps = [];
  let ok = true;
  if (scenario.id === 'owner-session') ok = await establishSession(drivers.owner, 1);
  else if (scenario.id === 'member-session') ok = await establishSession(drivers.member, 2);
  else if (scenario.id === 'shared-account-permission') {
    ok = await establishSession(drivers.owner, 1);
    ok = ok && await selectSyntheticHousehold(drivers.owner, {skipBookingJump: true});
    // selectSyntheticHousehold already performs the bounded scroll reset and
    // returns with the shared section ready. A second full accessibility walk
    // can deadlock on slower AVDs before the account selector is reached.
    ok = ok && await tapAfterShortUpSearch(drivers.owner, 'shared-action-gemeinsame-konten-oeffnen', 'Gemeinsame Konten gezielt öffnen');
    ok = ok && await assertAfterShortDownSearch(drivers.owner, 'shared-account-create', 'Kontoanlage im gemeinsamen Bereich sichtbar');
    ok = ok && await drivers.owner.input('shared-account-input-kontoname', `UI-Testkonto-${Date.now()}`);
    ok = ok && await drivers.owner.input('shared-account-input-saldo-in-eur', '1234.56');
    ok = ok && await drivers.owner.tap('shared-account-visibility', 'Privates synthetisches Konto auf gemeinsam schalten');
    ok = ok && await tapAfterShortDownSearch(drivers.owner, 'shared-account-create', 'Synthetisches Konto speichern');
    ok = ok && await assertAfterShortUpSearch(drivers.owner, 'Privat machen', 'Freigabestatus gemeinsam sichtbar');
    ok = ok && await tapAfterShortUpSearch(drivers.owner, 'Privat machen', 'Synthetisches Konto wieder auf privat schalten');
    ok = ok && await assertAfterShortUpSearch(drivers.owner, 'Für Haushalt freigeben', 'Freigabestatus privat sichtbar');
  } else if (scenario.id === 'concurrent-conflict') {
    ok = await establishSession(drivers.owner, 1) && await establishSession(drivers.member, 2);
    ok = ok && await selectSyntheticHousehold(drivers.owner) && await selectSyntheticHousehold(drivers.member);
    const conflictLabel = `UI-Konflikt-${Date.now()}`;
    ok = ok && await createHouseholdBooking(drivers.member, conflictLabel, '23.45');
    ok = ok && await drivers.owner.scrollToTop();
    ok = ok && await drivers.owner.tap('shared-action-daten-aktualisieren', 'Owner-Daten fuer Konflikttest aktualisieren');
    ok = ok && await editHouseholdBooking(drivers.owner, '24.45', true);
    ok = ok && await editHouseholdBooking(drivers.member, '25.45');
    ok = ok && await drivers.owner.tap('shared-action-jetzt-synchronisieren', 'Konfliktbehaftete Owner-Aenderung synchronisieren');
    ok = ok && await drivers.owner.dismissAlertMessage('Synchronisierung unvollständig', 'Konflikt-Hinweis schliessen');
    ok = ok && await drivers.owner.assert('shared-action-mit-aktuellem-serverstand-vergleichen', 'Konfliktvergleich nach konkurrierender Aenderung sichtbar');
  } else if (scenario.id === 'offline-replay') {
    ok = await establishSession(drivers.owner, 1);
    ok = ok && await selectSyntheticHousehold(drivers.owner);
    const offlineLabel = `UI-Offline-Replay-${Date.now()}`;
    ok = ok && await queueOfflineHouseholdBooking(drivers.owner, offlineLabel, '17.34');
    if (ok) drivers.owner.progress('offline-replay:before-online-sync');
    ok = ok && await drivers.owner.scrollToTop();
    if (ok) drivers.owner.progress('offline-replay:after-online-scroll');
    ok = ok && await drivers.owner.tap('shared-action-jetzt-synchronisieren', 'Vorgemerkte Offline-Buchung nach Wiederverbindung synchronisieren');
    if (ok) drivers.owner.progress('offline-replay:sync-tapped');
    ok = ok && await drivers.owner.waitAndDismissAlertMessage('Synchronisierung', 'Synchronisierungsbestaetigung schliessen');
    if (ok) drivers.owner.progress('offline-replay:sync-alert-dismissed');
    ok = ok && await drivers.owner.assert(offlineLabel, 'Offline-Buchung nach Wiederverbindung sichtbar');
    ok = ok && await drivers.owner.scrollToTop();
    ok = ok && await drivers.owner.assert('shared-action-daten-aktualisieren', 'Aktualisierung nach Offline-Replay sichtbar');
  } else if (scenario.id === 'delete-sync') {
    ok = await establishSession(drivers.owner, 1) && await establishSession(drivers.member, 2);
    ok = ok && await selectSyntheticHousehold(drivers.owner) && await selectSyntheticHousehold(drivers.member);
    const deleteLabel = `UI-Loeschsynchronisierung-${Date.now()}`;
    ok = ok && await createHouseholdBooking(drivers.owner, deleteLabel, '31.45');
    ok = ok && await drivers.owner.assert('shared-action-haushaltsbuchung-loschen', 'Bestätigte synthetische Löschung ist berechtigt');
    ok = ok && await drivers.owner.tap('shared-action-haushaltsbuchung-loschen', 'Löschbestätigung öffnen');
    ok = ok && await drivers.owner.confirm('Löschen', 'Synthetische Löschung ausdrücklich bestätigen');
    ok = ok && await drivers.member.scrollToTop();
    ok = ok && await drivers.member.tap('shared-action-daten-aktualisieren', 'Löschung auf dem zweiten Gerät prüfen');
    ok = ok && await drivers.member.assertAbsent(deleteLabel, 'Gelöschte synthetische Buchung auf dem zweiten Gerät nicht mehr sichtbar');
  } else if (scenario.id === 'revoke-access') {
    ok = await establishSession(drivers.owner, 1) && await establishSession(drivers.member, 2);
    ok = ok && await selectSyntheticHousehold(drivers.owner) && await selectSyntheticHousehold(drivers.member);
    ok = ok && await drivers.owner.scrollToTop();
    ok = ok && await drivers.owner.assert('shared-action-mitglied-entfernen', 'Rechteentzug für Mitglied sichtbar');
    ok = ok && await drivers.owner.tap('shared-action-mitglied-entfernen', 'Mitgliedsrechte entziehen');
    ok = ok && await drivers.owner.confirm('Entfernen', 'Rechteentzug ausdrücklich bestätigen');
    ok = ok && await drivers.member.scrollToTop();
    ok = ok && await drivers.member.tap('shared-action-daten-aktualisieren', 'Schutzprüfung nach Rechteentzug ausführen');
    // The generic panel heading remains visible for the signed-in test area.
    // The protected household itself must disappear after the server refresh.
    ok = ok && await drivers.member.assertAbsent('Synthetic two-user household', 'Entzogenes Mitglied darf keinen geschützten Haushalt mehr sehen');
  } else if (scenario.id === 'household-separation') {
    ok = await establishSession(drivers.member, 2);
    ok = ok && await selectSyntheticHousehold(drivers.member);
    ok = ok && await drivers.member.scrollToTop();
    ok = ok && await drivers.member.assert('shared-action-haushalt-verlassen', 'Haushaltstrennung ist sichtbar');
    ok = ok && await drivers.member.tap('shared-action-haushalt-verlassen', 'Haushalt verlassen');
    ok = ok && await drivers.member.confirm('Verlassen', 'Haushaltstrennung ausdrücklich bestätigen');
    ok = ok && await drivers.member.scrollToTop();
    ok = ok && await drivers.member.tap('shared-action-daten-aktualisieren', 'Private Daten nach Trennung aktualisieren');
  } else ok = false;
  for (const driver of Object.values(drivers)) steps.push(...driver.steps);
  return {id: scenario.id, status: ok ? 'PASS' : steps.some(step => step.status === 'FAIL') ? 'FAIL' : 'NOT_RUN', steps, reason: ok ? 'Alle geplanten UI-Aktionen und Soll-Zustände beobachtet.' : 'Mindestens ein geplanter UI-Schritt oder Soll-Zustand wurde nicht erreicht.'};
}

(async () => {
  const devices = Object.values(deviceIds).map(device => detectBlocker(device));
  const byRole = Object.fromEntries(Object.entries(deviceIds).map(([role, device]) => [role, devices.find(item => item.device === device)]));
  const scenarios = [];
  const requested = process.env.NATIVE_UI_SCENARIOS ? new Set(process.env.NATIVE_UI_SCENARIOS.split(',').map(value => value.trim()).filter(Boolean)) : null;
  for (const scenario of manifest.scenarios) if (!requested || requested.has(scenario.id)) scenarios.push(await runScenario(scenario, byRole));
  const summary = {pass: scenarios.filter(item => item.status === 'PASS').length, fail: scenarios.filter(item => item.status === 'FAIL').length, blocked: scenarios.filter(item => item.status === 'BLOCKED').length, notRun: scenarios.filter(item => item.status === 'NOT_RUN').length};
  const result = {schema: 'two-avd-native-ui-runner-v2', packageName, activityName, syntheticOnly: true, dataReset: false, devices, scenarios, summary};
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = summary.fail || summary.blocked || summary.notRun ? 2 : 0;
})().catch(error => { console.error(JSON.stringify({schema: 'two-avd-native-ui-runner-v2', status: 'FAIL', error: error.message}, null, 2)); process.exitCode = 1; });
