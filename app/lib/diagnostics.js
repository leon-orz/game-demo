'use strict';

const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');
const config = require('./config');
const { gameWebPreferences } = require('./switches');

function logPath() {
  return path.join(config.APP_DIR, 'electron.log');
}

function appendLog(line) {
  try {
    fs.appendFileSync(logPath(), line + '\n');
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
    const features = app.getGPUFeatureStatus();
    let info = {};
    try {
      info = await app.getGPUInfo('complete');
    } catch (error) {
      info = { error: String(error) };
    }
    fs.writeFileSync(path.join(config.APP_DIR, 'gpu.json'), JSON.stringify({ features, info }, null, 2));
  } catch (error) {
    fs.writeFileSync(path.join(config.APP_DIR, 'gpu.json'), JSON.stringify({ error: String(error) }, null, 2));
  }
}

async function readPlugins(win) {
  return win.webContents.executeJavaScript(`(() => ({
    plugins: Array.from(navigator.plugins).map(p => ({
      name: p.name,
      filename: p.filename,
      description: p.description,
      version: p.version
    })),
    mimeTypes: Array.from(navigator.mimeTypes).map(m => m.type),
    userAgent: navigator.userAgent
  }))()`);
}

async function writeDiagnostics(win) {
  try {
    const page = await win.webContents.executeJavaScript(`(() => ({
      url: location.href,
      title: document.title,
      plugins: Array.from(navigator.plugins).map(p => ({ name: p.name, filename: p.filename, description: p.description, version: p.version })),
      mimeTypes: Array.from(navigator.mimeTypes).map(m => m.type),
      hasFlashObject: !!document.querySelector('object[type="application/x-shockwave-flash"], embed[type="application/x-shockwave-flash"]')
    }))()`);
    const data = {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      flashPath: app.commandLine.getSwitchValue('ppapi-flash-path'),
      flashVersion: app.commandLine.getSwitchValue('ppapi-flash-version'),
      noSandbox: app.commandLine.hasSwitch('no-sandbox'),
      inProcessGpu: app.commandLine.hasSwitch('in-process-gpu'),
      page
    };
    fs.writeFileSync(path.join(config.APP_DIR, 'diagnostics.json'), JSON.stringify(data, null, 2));
  } catch (error) {
    fs.writeFileSync(path.join(config.APP_DIR, 'diagnostics.json'), JSON.stringify({ error: String(error) }, null, 2));
  }
}

async function runSelfTest() {
  await writeGpuInfo();
  const win = new BrowserWindow({ show: false, webPreferences: gameWebPreferences() });
  win.webContents.setUserAgent(config.UA);
  await win.loadURL('data:text/html,<html><body>hyrz selftest</body></html>');
  const info = await readPlugins(win);
  fs.writeFileSync(path.join(config.APP_DIR, 'selftest.json'), JSON.stringify(info, null, 2));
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
    await Promise.race([
      win.loadURL(config.GAME_URL).catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 20000))
    ]);
    await new Promise((resolve) => setTimeout(resolve, 8000));
    const info = await win.webContents.executeJavaScript(`(() => ({
      url: location.href,
      title: document.title,
      plugins: Array.from(navigator.plugins).map(p => p.name),
      flashObject: !!document.querySelector('object[type="application/x-shockwave-flash"], embed[type="application/x-shockwave-flash"]')
    }))()`);
    const image = await win.webContents.capturePage();
    fs.writeFileSync(path.join(config.APP_DIR, 'probe.png'), image.toPNG());
    fs.writeFileSync(path.join(config.APP_DIR, 'probe.json'), JSON.stringify(info, null, 2));
  } catch (error) {
    fs.writeFileSync(path.join(config.APP_DIR, 'probe.json'), JSON.stringify({ error: String(error) }, null, 2));
  }
  app.quit();
}

module.exports = { appendLog, initLog, writeGpuInfo, readPlugins, writeDiagnostics, runSelfTest, runProbe };
