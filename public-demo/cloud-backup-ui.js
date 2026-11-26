'use strict';

(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.HaushaltsappCloudBackupUi = api;
}(typeof window !== 'undefined' ? window : null, function () {
  const DEFAULT_INTERVALS = Object.freeze([
    [60, 'Stündlich'], [360, 'Alle 6 Stunden'], [1440, 'Täglich'], [10080, 'Wöchentlich']
  ]);

  function disabledFeature() {
    return { enabled: () => false };
  }

  function createCloudBackupUi({ document, feature = disabledFeature(), featureEnabled = false, requestProvider = () => ({}), onMessage = () => {} } = {}) {
    if (!document || typeof document.createElement !== 'function') throw new Error('Browser-Dokument fehlt');
    const view = document.getElementById('view');
    if (!view || !view.parentNode) throw new Error('Haushaltsapp-Ansicht fehlt');

    const panel = document.createElement('section');
    panel.id = 'cloud-backup-panel';
    panel.className = 'card';
    panel.setAttribute('aria-labelledby', 'cloud-backup-title');
    panel.innerHTML = `
      <div class="row"><div><div class="eyebrow">Privat & verschlüsselt</div><h2 id="cloud-backup-title">Cloud-Sicherung</h2></div><span class="chip private" data-cloud-status>Deaktiviert</span></div>
      <p class="muted" data-cloud-message>Cloud-Funktionen sind in diesem Build standardmäßig deaktiviert. Es werden keine Daten übertragen.</p>
      <div class="stack" data-cloud-content>
        <button type="button" class="btn" data-cloud-create>Sicherung jetzt erstellen</button>
        <div class="small" role="status" data-cloud-progress>Kein Upload aktiv.</div>
        <div class="row"><label for="cloud-interval">Automatische Sicherung</label><select id="cloud-interval" data-cloud-interval></select></div>
        <label><span>Nur über WLAN sichern</span><input type="checkbox" data-cloud-wifi></label>
        <div class="small" data-cloud-last>Letzte erfolgreiche Sicherung: noch keine</div>
        <div class="small" data-cloud-next>Nächste geplante Sicherung: nicht konfiguriert</div>
        <div class="small" data-cloud-usage>Speicherverbrauch: nicht verfügbar</div>
        <button type="button" class="btn secondary" data-cloud-list>Sicherungen anzeigen</button>
        <div class="stack small" data-cloud-list-output></div>
        <div class="actions"><button type="button" class="btn secondary" data-cloud-key-setup>Wiederherstellungsschlüssel einrichten</button><button type="button" class="btn secondary" data-cloud-key-check>Schlüssel überprüfen</button></div>
        <button type="button" class="btn secondary" data-cloud-restore>Wiederherstellung vorbereiten</button>
      </div>`;
    view.parentNode.insertBefore(panel, view);

    const q = selector => panel.querySelector(selector);
    const controls = [...panel.querySelectorAll('button,select,input')];
    const enabled = featureEnabled === true && typeof feature.enabled === 'function' && feature.enabled() === true;
    q('[data-cloud-status]').textContent = enabled ? 'Bereit' : 'Deaktiviert';
    q('[data-cloud-message]').textContent = enabled ? 'Verschlüsselte Sicherungen bleiben privat. Wiederherstellung überschreibt erst nach ausdrücklicher Bestätigung.' : 'Cloud-Funktionen sind in diesem Build standardmäßig deaktiviert. Es werden keine Daten übertragen.';
    controls.forEach(control => { control.disabled = !enabled; });
    DEFAULT_INTERVALS.forEach(([value, label]) => { const option = document.createElement('option'); option.value = String(value); option.textContent = label; q('[data-cloud-interval]').appendChild(option); });
    q('[data-cloud-interval]').insertAdjacentHTML('afterbegin', '<option value="0">Deaktiviert</option>');

    const report = (message, error = false) => { q('[data-cloud-message]').textContent = message; q('[data-cloud-message]').className = error ? 'danger' : 'muted'; onMessage({ message, error }); };
    const run = async (operation, success) => { try { const result = await operation(); if (success) success(result); return result; } catch (error) { report(error?.message || 'Cloud-Sicherung fehlgeschlagen', true); return null; } };
    const refresh = () => run(async () => {
      if (typeof feature.lastSuccessful === 'function') { const last = await feature.lastSuccessful(requestProvider()); if (last) q('[data-cloud-last]').textContent = `Letzte erfolgreiche Sicherung: ${new Date(last.completedAt).toLocaleString('de-DE')}`; }
      if (typeof feature.storageUsage === 'function') { const usage = await feature.storageUsage(requestProvider()); q('[data-cloud-usage]').textContent = `Speicherverbrauch: ${usage.bytes ?? 0} Bytes, ${usage.objects ?? 0} Objekte`; }
    });
    q('[data-cloud-create]').addEventListener('click', () => run(() => feature.createNow(requestProvider(), { onProgress: value => { q('[data-cloud-progress]').textContent = `Upload: ${value.uploadedBytes} / ${value.totalBytes} Bytes`; } }), result => { if (result) { q('[data-cloud-progress]').textContent = 'Upload abgeschlossen.'; report('Sicherung erfolgreich erstellt.'); refresh(); } }));
    q('[data-cloud-interval]').addEventListener('change', event => run(() => feature.configureSchedule(requestProvider(), { enabled: event.target.value !== '0', intervalMinutes: Number(event.target.value) || 1440, wifiOnly: q('[data-cloud-wifi]').checked }), () => report('Automatische Sicherung gespeichert.')));
    q('[data-cloud-wifi]').addEventListener('change', () => q('[data-cloud-interval]').dispatchEvent(new Event('change')));
    q('[data-cloud-list]').addEventListener('click', () => run(() => feature.list(requestProvider()), list => { q('[data-cloud-list-output]').replaceChildren(...list.map(item => { const row = document.createElement('div'); row.className = 'pill'; row.textContent = `${item.completedAt ? new Date(item.completedAt).toLocaleString('de-DE') : 'Unvollständig'} · ${item.bytes ?? '?'} Bytes · ${item.state}`; return row; })); report(`${list.length} Sicherung(en) gefunden.`); }));
    q('[data-cloud-key-setup]').addEventListener('click', () => run(() => feature.setupRecoveryKey(requestProvider()), () => report('Wiederherstellungsschlüssel eingerichtet. Bitte separat sicher verwahren.')));
    q('[data-cloud-key-check]').addEventListener('click', () => run(() => feature.verifyRecoveryKey(requestProvider()), result => report(result ? 'Wiederherstellungsschlüssel ist gültig.' : 'Wiederherstellungsschlüssel konnte nicht bestätigt werden.', !result)));
    q('[data-cloud-restore]').addEventListener('click', () => run(async () => { const list = await feature.list(requestProvider()); const latest = list.find(item => item.state === 'complete'); if (!latest) throw new Error('Keine vollständige Sicherung verfügbar'); return feature.prepareRestore(requestProvider(), latest.id); }, preview => { if (preview) report(`Vorschau bereit: ${Object.values(preview.counts || {}).reduce((sum, value) => sum + value, 0)} Datensätze. Bestätigung ist noch erforderlich.`); }));
    if (enabled) refresh();
    return Object.freeze({ panel, refresh, enabled });
  }

  function boot(options = {}) { return createCloudBackupUi({ document: options.document || document, feature: options.feature || (window.HaushaltsappCloudBackup || disabledFeature()), featureEnabled: options.featureEnabled === true || window.__HAUSHALTSAPP_CLOUD_BACKUP_FEATURE_ENABLED__ === true, requestProvider: options.requestProvider || (() => ({})) }); }
  return Object.freeze({ DEFAULT_INTERVALS, createCloudBackupUi, boot });
}));

if (typeof window !== 'undefined' && window.document) {
  const start = () => { if (!window.document.getElementById('cloud-backup-panel')) window.HaushaltsappCloudBackupUi.boot(); };
  if (window.document.readyState === 'loading') window.document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
}
