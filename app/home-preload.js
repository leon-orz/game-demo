'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  open: (url) => ipcRenderer.send('home:open', url),
  openEntry: (entry) => ipcRenderer.invoke('home:openEntry', entry),
  getGames: () => ipcRenderer.invoke('home:games'),
  getRecent: () => ipcRenderer.invoke('home:recent')
});
