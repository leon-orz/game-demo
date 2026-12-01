'use strict';

const { BrowserWindow, Menu, shell } = require('electron');
const config = require('./config');
const { gameWebPreferences } = require('./switches');
const { appendLog, writeDiagnostics } = require('./diagnostics');
const { addRecent } = require('./store');

const gameWindows = new Set();

function wireShortcuts(win) {
  win.webContents.setUserAgent(config.UA);
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = String(input.key || '');
    if (key === 'F12') win.webContents.toggleDevTools();
    if (key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (key === 'F5' || (input.control && key.toLowerCase() === 'r')) win.webContents.reload();
    if (input.control && key.toLowerCase() === 'w') win.close();
    if (input.control && (key === '=' || key === '+')) win.webContents.setZoomLevel(win.webContents.getZoomLevel() + 0.5);
    if (input.control && key === '-') win.webContents.setZoomLevel(win.webContents.getZoomLevel() - 0.5);
    if (input.control && key === '0') win.webContents.setZoomLevel(0);
    if (input.alt && key === 'Left' && win.webContents.canGoBack()) win.webContents.goBack();
    if (input.alt && key === 'Right' && win.webContents.canGoForward()) win.webContents.goForward();
  });
}

function wireContextMenu(win) {
  win.webContents.on('context-menu', (event, params) => {
    const items = [];
    if (params.isEditable) {
      items.push({ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { type: 'separator' }, { role: 'selectAll' });
    } else if (params.selectionText) {
      items.push({ role: 'copy' });
    }
    items.push({ label: '后退', enabled: win.webContents.canGoBack(), click: () => win.webContents.goBack() });
    items.push({ label: '前进', enabled: win.webContents.canGoForward(), click: () => win.webContents.goForward() });
    items.push({ label: '刷新', click: () => win.webContents.reload() });
    items.push({ type: 'separator' });
    items.push({ label: '开发者工具', click: () => win.webContents.toggleDevTools() });
    Menu.buildFromTemplate(items).popup({ window: win });
  });
}

function normalizeUrl(input) {
  const text = String(input || '').trim();
  if (!text) return config.GAME_URL;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text) || /^(about|data|file):/i.test(text)) return text;
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(text)) return 'https://' + text;
  return 'https://www.bing.com/search?q=' + encodeURIComponent(text);
}

function createHomeWindow() {
  const win = new BrowserWindow({
    width: 980,
    height: 720,
    minWidth: 720,
    minHeight: 520,
    title: '游戏匣',
    icon: config.ICON,
    backgroundColor: '#0f1216',
    autoHideMenuBar: true,
    webPreferences: {
      preload: config.HOME_PRELOAD,
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  Menu.setApplicationMenu(null);
  wireShortcuts(win);
  wireContextMenu(win);
  win.loadFile(config.HOME_PAGE);
  return win;
}

function createGameWindow(url, options) {
  const opts = options || {};
  const win = new BrowserWindow({
    width: opts.width || 1280,
    height: opts.height || 800,
    minWidth: 1024,
    minHeight: 700,
    title: opts.title || '游戏匣',
    icon: config.ICON,
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    show: false,
    webPreferences: gameWebPreferences()
  });

  Menu.setApplicationMenu(null);
  wireShortcuts(win);
  wireContextMenu(win);

  win.webContents.on('new-window', (event, target, frameName, disposition, windowOptions) => {
    if (!/^(https?:|about:|data:|blob:)/i.test(target)) {
      // tencent:// 交给系统（本机有 QQ 时会拉起快捷登录）；qqpet:// 是微端协议，忽略
      event.preventDefault();
      if (!/^qqpet:/i.test(target)) shell.openExternal(target).catch(() => {});
      return;
    }
    windowOptions = windowOptions || {};
    windowOptions.webPreferences = gameWebPreferences(windowOptions.webPreferences);
    windowOptions.autoHideMenuBar = true;
    if (!windowOptions.width) windowOptions.width = 1000;
    if (!windowOptions.height) windowOptions.height = 720;
  });

  win.webContents.on('will-navigate', (event, target) => {
    if (!/^https?:/i.test(target) && !target.startsWith('about:')) {
      event.preventDefault();
      if (!/^qqpet:/i.test(target)) shell.openExternal(target).catch(() => {});
    }
  });

  win.webContents.on('did-fail-load', (event, code, description, failedUrl, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    const html = `<html><body style="background:#111;color:#ddd;font:14px/1.6 'Microsoft YaHei',sans-serif;padding:40px">
      <h2>页面加载失败</h2><p>${description} (${code})</p><p>${failedUrl}</p>
      <p>检查网络后重开本窗口。按 F12 可以看控制台。</p></body></html>`;
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html)).catch(() => {});
  });

  win.webContents.on('did-navigate', (event, url) => {
    addRecent(url);
  });

  win.webContents.on('did-finish-load', () => {
    setTimeout(() => writeDiagnostics(win), 4000);
  });

  win.once('ready-to-show', () => win.show());
  setTimeout(() => {
    if (!win.isDestroyed() && !win.isVisible()) win.show();
  }, 5000);

  win.on('closed', () => {
    gameWindows.delete(win);
    appendLog('game window closed');
  });
  gameWindows.add(win);

  win.loadURL(url || config.GAME_URL).catch((error) => appendLog('loadURL: ' + error.message));
  return win;
}

module.exports = { createHomeWindow, createGameWindow, normalizeUrl, gameWindows };
