// Universal Links: Die App öffnet nur die Pfade, die die Seite selbst teilt (js/game.js: Block-Karte → / und /de).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const aasa = JSON.parse(readFileSync('.well-known/apple-app-site-association', 'utf8'));
const detail = aasa.applinks.details[0];

test('AASA: Bundle-ID und nur die geteilten Pfade', () => {
  assert.equal(aasa.applinks.details.length, 1);
  assert.match(detail.appIDs[0], /^[A-Z0-9]{10}\.com\.dreierlabs\.satoshisgrid$/);
  assert.deepEqual(detail.components.map((c) => c['/']), ['/', '/de']);
});

test('AASA: ausgeliefert als JSON', () => {
  const h = readFileSync('_headers', 'utf8');
  assert.match(h, /\/\.well-known\/apple-app-site-association\n\s+Content-Type: application\/json/);
});

test('Teilen-Link der Block-Karte ist einer der freigegebenen Pfade', () => {
  const g = readFileSync('js/game.js', 'utf8');
  assert.match(g, /'https:\/\/satoshisgrid\.com' \+ \(document\.documentElement\.lang === 'de' \? '\/de' : '\/'\)/);
});
