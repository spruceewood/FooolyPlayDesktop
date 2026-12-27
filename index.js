const { app, BrowserWindow, ipcMain, Tray, Menu, shell, session, net } = require('electron');
const path = require('path');
const fs = require('fs');

const API_BASE = 'https://play.foooly.com';
// API do Foooly Play para interpretar usuários, addons e serviços
// NECESSÁRIO*: retirar essa url o aplicativo não irá funcionar
// Você pode criar sua própria api e adicionar acima
// Saiba mais aqui 👉 https://support.foooly.com

const customUserDataPath = path.join(app.getPath('appData'), 'fooolyplay');
if (!fs.existsSync(customUserDataPath)) {
  fs.mkdirSync(customUserDataPath, { recursive: true });
}
app.setPath('userData', customUserDataPath);

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.exit(0);
}

const configPath = path.join(app.getPath('userData'), 'app-config.json');
const DEFAULT_CONFIG = {
  rpcEnabled: true,
  hideToTray: false,
  ultraLightTray: true,       
  ecoMode: false,             
  hardwareAcceleration: true, 
  autoLaunch: false,
  devMode: false
};

function loadConfigSync() {
  try {
    if (fs.existsSync(configPath)) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(fs.readFileSync(configPath, 'utf-8')) };
    }
  } catch (e) {
    console.error('Erro ao ler app-config.json:', e);
  }
  return { ...DEFAULT_CONFIG };
}

function saveConfig(partial) {
  appConfig = { ...appConfig, ...partial };
  fs.promises.writeFile(configPath, JSON.stringify(appConfig, null, 2), 'utf-8').catch(console.error);
  return appConfig;
}

let appConfig = loadConfigSync();

if (!appConfig.hardwareAcceleration) {
  app.disableHardwareAcceleration();
} else {
  app.commandLine.appendSwitch('enable-gpu-rasterization');
  app.commandLine.appendSwitch('enable-zero-copy');
}

if (appConfig.ecoMode) {
  app.commandLine.appendSwitch('enable-low-end-device-mode');
  app.commandLine.appendSwitch('js-flags', '--max-old-space-size=512');
}

app.commandLine.appendSwitch('no-proxy-server');

const {
  connectRPC,
  setActivity,
  clearActivity,
  setPageActivity,
  setPauseActivity,
  setDetailsActivity,
  toggleRPC
} = require('./rpc');

let mainWindow = null;
let tray = null;
let isQuitting = false;

function createWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'foooly Play',
    icon: path.join(__dirname, 'assets/icon.png'),
    frame: false,
    backgroundColor: '#0e0e0e',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: appConfig.ecoMode,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.loadFile(path.join(__dirname, 'src/index.html'));

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && appConfig.hideToTray) {
      event.preventDefault();
      if (appConfig.ultraLightTray) {
        clearActivity();
        mainWindow.destroy();
        mainWindow = null;
      } else {
        mainWindow.hide();
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => createWindow());

app.whenReady().then(() => {
  app.setAppUserModelId('com.fooolyplay.desktop');

  if (appConfig.rpcEnabled) connectRPC();
  else toggleRPC(false);

  createWindow();

  tray = new Tray(path.join(__dirname, 'assets/icon.png'));
  tray.setToolTip('Foooly Play');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir foooly Play', click: () => createWindow() },
    { type: 'separator' },
    {
      label: 'Links úteis',
      submenu: [
        { label: 'Foooly', click: () => shell.openExternal('https://foooly.com') },
        { label: 'Discord', click: () => shell.openExternal('https://dsc.gg/foooly') },
        { label: 'Instagram', click: () => shell.openExternal('https://instagram.com/br.foooly') }
      ]
    },
    {
      label: 'Configurações',
      click: () => {
        createWindow();
        mainWindow?.webContents.send('navigate-to', '/settings');
      }
    },
    { type: 'separator' },
    {
      label: 'Fechar foooly Play',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]));
  tray.on('double-click', () => createWindow());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && (!appConfig.hideToTray || isQuitting)) {
    app.quit();
  }
});

// CONTROLES DA BARRA DE TÍTULO
ipcMain.on('win-minimize', () => mainWindow?.minimize());
ipcMain.on('win-maximize', () => {
  if (!mainWindow) return;
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on('win-close', () => mainWindow?.close());
ipcMain.on('open-external', (_, url) => shell.openExternal(url));

ipcMain.handle('api-request', async (_, { endpoint, method = 'GET', body = null, rawUrl = null }) => {
  try {
    const url = rawUrl || `${API_BASE}${endpoint}`;
    const options = {
      method,
      headers: {
        'User-Agent': 'FooolyPlayDesktop/2.0',
        'Accept': 'application/json, text/plain, */*'
      },
      redirect: 'follow'
    };

    if (body !== null) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    const res = await net.fetch(url, options);
    const contentType = res.headers.get('content-type') || '';

    let data = null;
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    return {
      ok: res.ok,
      status: res.status,
      redirected: res.redirected,
      finalUrl: res.url,
      data
    };
  } catch (err) {
    console.error('[API Bridge Error]', rawUrl || endpoint, err.message);
    return { ok: false, status: 0, error: err.message };
  }
});

// CONFIGURAÇÕES
ipcMain.handle('get-app-config', () => appConfig);

ipcMain.handle('update-app-config', (_, partial) => {
  const updated = saveConfig(partial);

  if (typeof partial.rpcEnabled === 'boolean') {
    toggleRPC(partial.rpcEnabled);
  }
  if (typeof partial.autoLaunch === 'boolean') {
    app.setLoginItemSettings({ openAtLogin: partial.autoLaunch, path: process.execPath });
  }
  if (typeof partial.ecoMode === 'boolean' && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.setBackgroundThrottling(partial.ecoMode);
  }

  return updated;
});

ipcMain.on('relaunch-app', () => {
  app.relaunch();
  isQuitting = true;
  app.exit(0);
});

// CACHE E MEMÓRIA
ipcMain.handle('clear-app-cache', async () => {
  try {
    const ses = session.defaultSession;
    await ses.clearCache();
    await ses.clearStorageData({ storages: ['shadercache', 'cachestorage', 'serviceworkers'] });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-cache-size', async () => {
  try {
    const bytes = await session.defaultSession.getCacheSize();
    return { success: true, sizeMB: (bytes / (1024 * 1024)).toFixed(2) };
  } catch (err) {
    return { success: false, sizeMB: '0.00' };
  }
});

// DISCORD RPC
ipcMain.on('watch-update', (_, mediaInfo) => {
  if (!mediaInfo) clearActivity();
  else if (mediaInfo.pause) setPauseActivity(mediaInfo);
  else setActivity(mediaInfo);
});
ipcMain.on('details-update', (_, detailsInfo) => setDetailsActivity(detailsInfo));
ipcMain.on('page-update', (_, pageName) => setPageActivity(pageName));
ipcMain.on('toggle-rpc', (_, enabled) => {
  saveConfig({ rpcEnabled: enabled });
  toggleRPC(enabled);
});