// Eine Koralle aus einem Block: gleich für alle, ganz aus dem Hash, unabhängig vom Browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { growCoral, isHash, colourAt, FORMS, COLOURS } from '../js/coral.js';

const GENESIS = '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f';
const hash = (n) => '0'.repeat(20) + createHash('sha256').update(String(n)).digest('hex').slice(20);
const druck = (k) => createHash('sha256').update(JSON.stringify(k.twigs.map((t) => t.b.map((x) => x.toFixed(6))))).digest('hex').slice(0, 16);

test('Block 0 hat für immer dieselbe Koralle', () => {
  const k = growCoral(GENESIS, 1);
  assert.equal(k.form, 'candles');
  assert.equal(k.colours, COLOURS[3]);
  assert.equal(druck(k), druck(growCoral(GENESIS, 1)));
  assert.equal(druck(k), 'be02574bee7dabac');
});

test('Eine einzige andere Ziffer: eine andere Koralle', () => {
  assert.equal(growCoral(GENESIS.replace(/6f$/, '61')).form, 'fan');
  assert.notEqual(druck(growCoral(GENESIS)), druck(growCoral(GENESIS.slice(0, 40) + '7' + GENESIS.slice(41))));
});

test('Tausend Blöcke: steht auf dem Boden, reicht bis oben, alle Formen und Farben kommen vor', () => {
  const formen = {}, farben = new Set();
  for (let n = 0; n < 1000; n++) {
    const k = growCoral(hash(n), n * 7);
    formen[k.form] = (formen[k.form] || 0) + 1; farben.add(k.colours);
    const y = k.twigs.map((t) => t.b[1]);
    assert.ok(Math.min(...y) >= -1e-9 && Math.abs(Math.max(...y) - 1) < 1e-9);
    assert.ok(k.twigs.length > 40 && k.twigs.length < 1500, `${k.form} ${k.twigs.length}`);
    assert.ok(k.twigs.every((t) => t.ra > 0 && t.rb > 0 && t.born >= 0 && t.born < 1));
  }
  assert.deepEqual(Object.keys(formen).sort(), [...FORMS].sort());
  for (const f of FORMS) assert.ok(formen[f] > 180, `${f}: ${formen[f]}`);
  assert.equal(farben.size, 8);
});

test('Mehr Zahlungen: größer, mit fester Grenze; kein Hash: keine Koralle', () => {
  assert.equal(growCoral(GENESIS, 0).size, 0.55);
  assert.equal(growCoral(GENESIS, 5000).size, 1);
  assert.equal(growCoral(GENESIS, 90000).size, 1);
  assert.equal(growCoral('abc'), null);
  assert.equal(isHash(undefined), false);
  assert.match(colourAt(COLOURS[0], 1), /^#[0-9a-f]{6}$/);
});
