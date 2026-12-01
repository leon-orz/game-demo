'use strict';

const path = require('path');

const APP_DIR = path.dirname(process.execPath);
const APP_ROOT = path.join(__dirname, '..');

module.exports = {
  APP_DIR,
  APP_ROOT,
  DATA_DIR: path.join(APP_DIR, 'data'),
  FLASH_PATH: path.join(APP_ROOT, 'flash', 'pepflashplayer64_34_0_0_376.dll'),
  FLASH_VERSION: '34.0.0.376',
  HOME_PAGE: path.join(APP_ROOT, 'home.html'),
  HOME_PRELOAD: path.join(APP_ROOT, 'home-preload.js'),
  ICON: path.join(APP_ROOT, 'icon.ico'),
  GAME_URL: 'https://huoying.qq.com/server/website/',
  UA: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.141 Safari/537.36'
};
