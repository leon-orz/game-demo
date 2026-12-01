'use strict';

const fs = require('fs');
const path = require('path');
const config = require('./config');

function gamesPath() {
  return path.join(config.APP_ROOT, 'games.json');
}

function recentPath() {
  return path.join(config.DATA_DIR, 'recent.json');
}

function readGames() {
  try {
    const data = JSON.parse(fs.readFileSync(gamesPath(), 'utf8'));
    return Array.isArray(data.games) ? data.games : [];
  } catch (error) {
    return [];
  }
}

function readRecent() {
  try {
    const list = JSON.parse(fs.readFileSync(recentPath(), 'utf8'));
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
}

function addRecent(url) {
  if (!/^https?:/i.test(url)) return;
  const list = readRecent().filter((item) => item !== url);
  list.unshift(url);
  const trimmed = list.slice(0, 10);
  try {
    fs.mkdirSync(config.DATA_DIR, { recursive: true });
    fs.writeFileSync(recentPath(), JSON.stringify(trimmed, null, 2));
  } catch (error) {
    /* ignore */
  }
}

module.exports = { readGames, readRecent, addRecent };
