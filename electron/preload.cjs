const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('aqarDesktop', {
  isDesktop: true,
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
});
