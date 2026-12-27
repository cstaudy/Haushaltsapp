'use strict';

const path = require('node:path');
const { app, BrowserWindow, dialog, session } = require('electron');
const { startStaticServer } = require('./local-server.cjs');

const APP_ORIGIN = 'http://localhost:41739';
let localServer;
let mainWindow;

function isLocalAppUrl(value) {
  try { return new URL(value).origin === APP_ORIGIN; } catch { return false; }
}

async function createWindow() {
  const appSession = session.defaultSession;
  appSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const requestingUrl = details?.requestingUrl || webContents.getURL();
    callback(isLocalAppUrl(requestingUrl) && permission === 'media');
  });
  appSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    return isLocalAppUrl(requestingOrigin) && permission === 'media';
  });
  appSession.webRequest.onBeforeRequest((details, callback) => {
    let allowed = isLocalAppUrl(details.url);
    if (!allowed && /^(?:data|blob):/.test(details.url)) allowed = true;
    callback({ cancel: !allowed });
  });

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 720,
    minHeight: 560,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f5f7f8',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
      spellcheck: false,
    },
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isLocalAppUrl(url)) event.preventDefault();
  });
  mainWindow.once('ready-to-show', () => mainWindow?.show());
  mainWindow.on('closed', () => { mainWindow = null; });
  await mainWindow.loadURL(APP_ORIGIN);
}

app.whenReady().then(async () => {
  try {
    const rendererRoot = app.isPackaged ? path.join(app.getAppPath(), 'renderer') : path.join(__dirname, 'renderer');
    localServer = await startStaticServer({ root: rendererRoot, originHost: 'localhost' });
    if (localServer.origin !== APP_ORIGIN) throw new Error('Desktop localhost origin does not match the persistent storage origin');
    await createWindow();
  } catch (error) {
    dialog.showErrorBox('Haushaltsplaner konnte nicht starten', error?.message || 'Lokale App-Dateien konnten nicht geladen werden.');
    app.quit();
  }
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => { if (localServer) void localServer.close().catch(() => {}); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0 && localServer) void createWindow(); });
