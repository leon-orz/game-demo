'use strict';

const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');
const config = require('./config');
const { gameWebPreferences } = require('./switches');

const LOG = path.join(config.APP_DIR, 'electron.log');

function writeJson(name, data) {
  try {
    fs.writeFileSync(path.join(config.APP_DIR, name), JSON.stringify(data, null, 2));
  } catch (error) {
    /* ignore */
  }
}

function appendLog(line) {
  try {
    fs.appendFileSync(LOG, line + '\n');
  } catch (error) {
    /* ignore */
  }
}

function initLog() {
  appendLog('startup packaged=' + app.isPackaged +
    ' flash=' + config.FLASH_PATH +
    ' exists=' + fs.existsSync(config.FLASH_PATH) +
    ' noSandbox=' + app.commandLine.hasSwitch('no-sandbox') +
    ' inProcessGpu=' + app.commandLine.hasSwitch('in-process-gpu'));
}

async function writeGpuInfo() {
  try {
    writeJson('gpu.json', {
      features: app.getGPUFeatureStatus(),
      info: await app.getGPUInfo('complete')
    });
  } catch (error) {
    writeJson('gpu.json', { features: app.getGPUFeatureStatus(), error: String(error) });
  }
}

// 页面侧的事实：插件是否加载、有没有 Flash 对象
function pageInfo(win) {
  return win.webContents.executeJavaScript(`(() => ({
    url: location.href,
    title: document.title,
    userAgent: navigator.userAgent,
    plugins: Array.from(navigator.plugins).map(p => ({
      name: p.name, filename: p.filename, description: p.description, version: p.version
    })),
    mimeTypes: Array.from(navigator.mimeTypes).map(m => m.type),
    flashObject: !!document.querySelector('object[type="application/x-shockwave-flash"], embed[type="application/x-shockwave-flash"]')
  }))()`);
}

async function writeDiagnostics(win) {
  try {
    writeJson('diagnostics.json', {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      flashPath: app.commandLine.getSwitchValue('ppapi-flash-path'),
      flashVersion: app.commandLine.getSwitchValue('ppapi-flash-version'),
      noSandbox: app.commandLine.hasSwitch('no-sandbox'),
      inProcessGpu: app.commandLine.hasSwitch('in-process-gpu'),
      page: await pageInfo(win)
    });
  } catch (error) {
    writeJson('diagnostics.json', { error: String(error) });
  }
}

async function runSelfTest() {
  await writeGpuInfo();
  const win = new BrowserWindow({ show: false, webPreferences: gameWebPreferences() });
  win.webContents.setUserAgent(config.UA);
  await win.loadURL('data:text/html,<html><body>hyrz selftest</body></html>');
  writeJson('selftest.json', await pageInfo(win));
  app.quit();
}

async function runProbe() {
  await writeGpuInfo();
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    webPreferences: gameWebPreferences()
  });
  win.webContents.setUserAgent(config.UA);
  try {
    // 游戏页首次加载慢，最多等 20 秒再额外留 8 秒跑完初始化
    await Promise.race([
      win.loadURL(config.GAME_URL).catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 20000))
    ]);
    await new Promise((resolve) => setTimeout(resolve, 8000));
    const image = await win.webContents.capturePage();
    fs.writeFileSync(path.join(config.APP_DIR, 'probe.png'), image.toPNG());
    writeJson('probe.json', await pageInfo(win));
  } catch (error) {
    writeJson('probe.json', { error: String(error) });
  }
  app.quit();
}

module.exports = { appendLog, initLog, writeGpuInfo, writeDiagnostics, runSelfTest, runProbe };
