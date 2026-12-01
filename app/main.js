'use strict';

const fs = require('fs');
const path = require('path');
const { app, session, ipcMain, BrowserWindow } = require('electron');
const config = require('./lib/config');
const { applySwitches } = require('./lib/switches');
const { appendLog, initLog, writeGpuInfo, runSelfTest, runProbe } = require('./lib/diagnostics');
const { createHomeWindow, createGameWindow, normalizeUrl } = require('./lib/windows');
const { startStaticServer } = require('./lib/localserver');
const store = require('./lib/store');

const SELFTEST = process.argv.includes('--selftest');
const PROBE = process.argv.includes('--probe');
const DIRECT_GAME = process.argv.includes('--game');
const SINGLE_INSTANCE = !SELFTEST && !PROBE;
const localServers = new Map();

if (SINGLE_INSTANCE && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  // 所有数据都留在程序目录，保持绿色；目录不可写时退回系统默认位置
  try {
    fs.mkdirSync(config.DATA_DIR, { recursive: true });
    app.setPath('userData', config.DATA_DIR);
  } catch (error) {
    console.error('userData fallback:', error.message);
  }

  applySwitches({ verbose: SELFTEST || PROBE });
  initLog();

  app.on('child-process-gone', (event, details) => {
    appendLog('child-process-gone ' + JSON.stringify(details));
  });

  app.on('web-contents-created', (event, contents) => {
    contents.setUserAgent(config.UA);
  });

  ipcMain.on('home:open', (event, url) => {
    createGameWindow(normalizeUrl(url));
  });
  ipcMain.handle('home:games', () => store.readGames());
  ipcMain.handle('home:recent', () => store.readRecent());

  async function resolveEntry(entry) {
    if (entry && entry.path) {
      const dir = path.resolve(entry.path);
      if (!fs.existsSync(dir)) throw new Error('本地目录不存在: ' + dir);
      let info = localServers.get(dir);
      if (!info) {
        info = await startStaticServer(dir);
        localServers.set(dir, info);
        appendLog('local server ' + dir + ' -> http://127.0.0.1:' + info.port + '/');
      }
      return 'http://127.0.0.1:' + info.port + '/';
    }
    return normalizeUrl(entry && (entry.url || entry));
  }

  ipcMain.handle('home:openEntry', async (event, entry) => {
    try {
      createGameWindow(await resolveEntry(entry));
    } catch (error) {
      appendLog('openEntry failed: ' + error.message);
    }
  });

  app.on('will-quit', () => {
    for (const info of localServers.values()) {
      try {
        info.server.close();
      } catch (error) {
        /* ignore */
      }
    }
  });

  function setupDownloads() {
    const dir = path.join(config.DATA_DIR, 'downloads');
    fs.mkdirSync(dir, { recursive: true });
    session.defaultSession.on('will-download', (event, item) => {
      item.setSavePath(path.join(dir, item.getFilename()));
      item.on('done', (downloadEvent, state) => {
        appendLog('download ' + state + ' ' + item.getFilename());
      });
    });
  }

  if (SELFTEST) {
    app.whenReady().then(runSelfTest).catch((error) => {
      console.error(error);
      app.quit();
    });
  } else if (PROBE) {
    app.whenReady().then(runProbe).catch((error) => {
      console.error(error);
      app.quit();
    });
  } else {
    app.whenReady().then(() => {
      setupDownloads();
      writeGpuInfo();
      setTimeout(() => writeGpuInfo(), 10000);
      if (DIRECT_GAME) {
        createGameWindow(config.GAME_URL);
      } else {
        createHomeWindow();
      }
    });
    app.on('window-all-closed', () => app.quit());
  }
}
