const PERSISTENT_SQLITE_STORAGE_ERROR = /AccessHandlePoolVFS|createSyncAccessHandle|navigator\.storage|getDirectory|Backend does not support this operation|unknown transient reason|Die lokale Datenbank antwortet nicht|SQLite-Web-Header/i;

export function describeDatabaseStartupError(error) {
  const message = typeof error === 'string' ? error : error?.message;
  if (typeof message === 'string' && PERSISTENT_SQLITE_STORAGE_ERROR.test(message)) {
    return 'Die App konnte den dauerhaften Gerätespeicher nicht öffnen. Deine vorhandenen Daten werden nicht durch einen leeren Ersatz ersetzt. Erlaube den Website-Speicher und versuche es erneut. In Safari bitte ein normales Fenster statt „Privates Surfen“ verwenden. Wenn der Fehler bleibt, bleibt die App geschlossen; es wurden keine Daten gelöscht.';
  }
  return typeof message === 'string' && message.trim()
    ? message
    : 'Die App konnte lokal nicht gestartet werden.';
}
