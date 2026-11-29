import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { stripDirs } = createRequire(import.meta.url)('../electron/kuro-stats.cjs');

test('stripDirs: path absolut jadi nama file saja (huruf besar/kecil, file:///, di luar home, share jaringan, nama ter-encode)', () => {
  const out = stripDirs([
    'at f (file:///C:/Users/Jos%C3%A9%20M/AppData/Local/Programs/Waku/resources/app.asar/server.js:10:5)',
    String.raw`EPERM: open 'c:\users\budi santoso\appdata\roaming\Waku\layout.json'`,
    String.raw`at g (D:\Andi Wijaya\Waku\resources\app.asar\electron\main.js:3:1)`,
    String.raw`at h (\\nas\Rahasia\Waku\x.js:1:1)`,
    'frame 1/2 gagal: read/write',
  ].join('\n'));
  for (const bad of ['Jos', 'budi', 'Andi', 'Users', 'users', 'AppData', 'appdata', 'nas', 'Rahasia']) assert.ok(!out.includes(bad), bad + ' bocor: ' + out);
  for (const keep of ['server.js:10:5', 'layout.json', 'main.js:3:1', 'x.js:1:1', 'EPERM', 'frame 1/2 gagal: read/write']) assert.ok(out.includes(keep), keep);
});
