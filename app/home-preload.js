'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  open: (entry) => ipcRenderer.invoke('home:open', entry),
  getGames: () => ipcRenderer.invoke('home:games'),
  getRecent: () => ipcRenderer.invoke('home:recent')
});
