'use strict';

const path = require('path');
const { app } = require('electron');
const config = require('./config');

// 这台机器上 Chromium 87 的独立 GPU 进程会崩（0xC0000005），
// 用 in-process-gpu 把 GPU 放进主进程，硬件加速才能生效。
// Flash 插件则必须配 --no-sandbox 才能加载。
function applySwitches(options = {}) {
  app.commandLine.appendSwitch('ppapi-flash-path', config.FLASH_PATH);
  app.commandLine.appendSwitch('ppapi-flash-version', config.FLASH_VERSION);
  app.commandLine.appendSwitch('allow-outdated-plugins');
  app.commandLine.appendSwitch('ignore-gpu-blocklist');
  app.commandLine.appendSwitch('enable-gpu-rasterization');
  app.commandLine.appendSwitch('enable-zero-copy');
  app.commandLine.appendSwitch('disable-gpu-driver-bug-workarounds');
  // 网页游戏的静态资源走 Chromium 自己的磁盘缓存；把上限调大，重复进游戏不用重下
  app.commandLine.appendSwitch('disk-cache-size', String(1024 * 1024 * 1024));
  app.commandLine.appendSwitch('media-cache-size', String(256 * 1024 * 1024));
  app.commandLine.appendSwitch('no-sandbox');
  app.commandLine.appendSwitch('disable-gpu-sandbox');
  app.commandLine.appendSwitch('in-process-gpu');
  app.commandLine.appendSwitch('disable-background-timer-throttling');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');

  // 只有诊断模式才开 Chromium 日志（正常启动开它会多出一个控制台黑窗）
  if (options.verbose) {
    app.commandLine.appendSwitch('enable-logging');
    app.commandLine.appendSwitch('log-file', path.join(config.APP_DIR, 'electron.log'));
  }
}

function gameWebPreferences(extra) {
  return Object.assign({
    plugins: true,
    sandbox: false,
    contextIsolation: true,
    nodeIntegration: false,
    backgroundThrottling: false
  }, extra || {});
}

module.exports = { applySwitches, gameWebPreferences };
