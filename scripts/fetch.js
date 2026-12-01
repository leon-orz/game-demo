#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const [, , url, out] = process.argv;
if (!url || !out) {
  console.error('usage: node fetch.js <url> <out>');
  process.exit(2);
}

(async () => {
  const response = await fetch(url, {
    redirect: 'follow',
    headers: { 'user-agent': 'Mozilla/5.0' }
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, buffer);
  console.log('downloaded ' + (buffer.length / 1048576).toFixed(1) + 'MB -> ' + out);
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
