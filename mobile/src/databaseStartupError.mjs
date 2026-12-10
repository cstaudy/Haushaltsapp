const PERSISTENT_SQLITE_STORAGE_ERROR = /AccessHandlePoolVFS|createSyncAccessHandle|navigator\.storage|getDirectory|Backend does not support this operation|unknown transient reason/i;

export function describeDatabaseStartupError(error) {
  const message = typeof error === 'string' ? error : error?.message;
  if (typeof message === 'string' && PERSISTENT_SQLITE_STORAGE_ERROR.test(message)) {
    return 'Dieser Browser kann den benötigten dauerhaften SQLite-Speicher nicht öffnen. Die App startet deshalb ohne Datenbank und verwendet keinen flüchtigen Ersatzspeicher. Aktualisiere Safari oder iOS und versuche es erneut. Wenn der Fehler bleibt, nutze vorerst die Android-App. Es wurden keine Buchungen in einen temporären Speicher geschrieben.';
  }
  return typeof message === 'string' && message.trim()
    ? message
    : 'Die App konnte lokal nicht gestartet werden.';
}
