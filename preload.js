const { contextBridge, ipcRenderer } = require('electron');

let lastWatchCall = 0;
let lastPage = '';

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,

  // Controles da janela
  minimize: () => ipcRenderer.send('win-minimize'),
  maximize: () => ipcRenderer.send('win-maximize'),
  close: () => ipcRenderer.send('win-close'),
  openExternal: (url) => ipcRenderer.send('open-external', url),

  // Ponte API
  apiRequest: (payload) => ipcRenderer.invoke('api-request', payload),

  // Navegação
  onNavigate: (cb) => ipcRenderer.on('navigate-to', (_, route) => cb(route)),

  // Configurações de desempenho e app
  getAppConfig: () => ipcRenderer.invoke('get-app-config'),
  updateAppConfig: (partial) => ipcRenderer.invoke('update-app-config', partial),
  relaunchApp: () => ipcRenderer.send('relaunch-app'),
  clearAppCache: () => ipcRenderer.invoke('clear-app-cache'),
  getCacheSize: () => ipcRenderer.invoke('get-cache-size'),

  // Discord RPC
  updateWatch: (mediaInfo) => {
    const now = Date.now();
    if (now - lastWatchCall > 1000) {
      lastWatchCall = now;
      ipcRenderer.send('watch-update', mediaInfo);
    }
  },
  pauseWatch: (mediaInfo) => {
    lastWatchCall = 0;
    ipcRenderer.send('watch-update', { ...mediaInfo, pause: true });
  },
  clearWatch: () => {
    lastWatchCall = 0;
    ipcRenderer.send('watch-update', null);
  },
  updateDetails: (detailsInfo) => {
    lastWatchCall = 0;
    ipcRenderer.send('details-update', detailsInfo);
  },
  setPage: (pageName) => {
    lastWatchCall = 0;
    ipcRenderer.send('page-update', pageName);
  },
  setRpcEnabled: (enabled) => ipcRenderer.send('toggle-rpc', enabled)
});