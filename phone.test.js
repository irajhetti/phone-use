'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parse, pick, autoConnect } = require('./phone.js');

const n = (attrs) => `<node ${Object.entries({ text: '', 'resource-id': '', class: 'android.view.View', package: 'p', 'content-desc': '', checkable: 'false', checked: 'false', clickable: 'false', enabled: 'true', focused: 'false', scrollable: 'false', password: 'false', bounds: '[0,0][100,100]', ...attrs }).map(([k, v]) => `${k}="${v}"`).join(' ')} />`;
const xml = `<hierarchy>${[
  n({ class: 'android.widget.FrameLayout' }), // empty container: dropped
  n({ text: 'Wi-Fi &amp; network', clickable: 'true', bounds: '[0,100][1080,200]' }),
  n({ text: 'Airplane mode', checkable: 'true', checked: 'true', bounds: '[0,200][1080,300]' }),
  n({ class: 'android.widget.EditText', password: 'true', text: 'secret' }),
  n({ 'content-desc': 'Search', clickable: 'true' }),
  n({ text: 'Search results' }),
].join('')}</hierarchy>`;

test('parse keeps labelled and interactive elements, hides passwords', () => {
  const els = parse(xml);
  assert.deepStrictEqual(els.map((e) => `${e.id} ${e.kind} ${e.label}${e.state}`), [
    'e1 btn Wi-Fi & network', 'e2 sw Airplane mode=on', 'e3 field [password]', 'e4 btn Search', 'e5 text Search results',
  ]);
  assert.deepStrictEqual([els[0].x, els[0].y], [540, 150]);
});

test('pick prefers exact label, then the only tappable contains-match, else refuses', () => {
  const els = parse(xml);
  assert.strictEqual(pick(els, 'search').id, 'e4');
  assert.strictEqual(pick(els, 'airplane').id, 'e2');
  assert.throws(() => pick(els, 'nope'), /nothing labelled/);
  assert.throws(() => pick(parse(xml + xml), 'Airplane mode'), /matches 2/);
});

test('a button and its own caption show once', () => {
  const dupXml = `<hierarchy>${n({ text: 'Chrome', clickable: 'true' })}${n({ text: 'Chrome' })}${n({ text: 'Chrome' })}</hierarchy>`;
  assert.deepStrictEqual(parse(dupXml).map((e) => `${e.id} ${e.kind} ${e.label}`), ['e1 btn Chrome']);
});

test('auto connect: skips a phone that is off, backs off while adb is off, starts over when the phone comes back', async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'phone-')), 'retry.json');
  const MIN = 60000;
  let scans = 0, up = true, listening = false, devices = 'List of devices attached\n';
  const tick = (min) => autoConnect('10.0.0.5', { file, now: min * MIN, alive: () => up, listed: () => devices, tryConnect: async () => { scans++; if (!listening) throw new Error('nothing listening'); return 'connected'; } }).catch((e) => e.message);
  for (let m = 0; m < 60; m += 2) await tick(m);
  assert.strictEqual(scans, 8); // 0, 2, 6, 14, then every 10; was 30
  up = false;
  assert.match(await tick(60), /off the network/);
  assert.strictEqual(scans, 8);
  up = listening = true;
  assert.strictEqual(await tick(62), 'connected');
  devices += '10.0.0.5:40001\tdevice\n';
  assert.match(await tick(64), /already connected/);
  assert.strictEqual(scans, 9);
});
