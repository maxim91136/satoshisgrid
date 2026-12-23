// Neu geladen mit wenig Grafik, und nichts antwortet: keine erfundenen Zahlen, eine klare Zeile, dann erholt sich alles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seite, HOEHE, Leitung } from './helper/umgebung.mjs';

const antworten = { 'https://': new Error('offline') };
const s = seite({ sprache: 'en', handy: true, hash: '#halving', lokal: { satoshisgrid_quality: 'low' },
  sitzung: { satoshisgrid_entered: 'true', satoshisgrid_aquarium: '1', satoshisgrid_music: 'off', satoshisgrid_sfx: 'off' },
  antworten });
s.doc.visibilityState = 'visible';
let sperren = 0; navigator.wakeLock = { request: async () => { sperren++; return { addEventListener() {}, release() {} }; } };
Leitung.tot = true;
const app = await s.start();

test('Beim Neuladen geht es ohne Startseite weiter, das Aquarium bleibt an', async () => {
  await s.lauf(500);
  assert.equal(s.zu('#splash'), true);
  assert.equal(s.doc.body.classList.contains('aquarium'), true);
  assert.equal(sperren, 1);
  await s.lauf(5000);
  assert.equal(s.doc.body.classList.contains('aq-awake'), false, 'Knöpfe verschwinden nach ein paar Sekunden');
  s.zeiger('pointermove', 10, 10);
  assert.equal(s.doc.body.classList.contains('aq-awake'), true);
});

test('Ohne Verbindung: Hinweis und keine erfundene Zahl', async () => {
  await s.lauf(60000, 200);
  assert.match(s.text('#offline-bar'), /^No live connection to the Bitcoin data .*No real data yet/);
  assert.doesNotMatch(s.text('#block-height'), /\d/);
  assert.ok(Leitung.alle.some((l) => l.url.includes('emzy')), 'die zweite Quelle wird versucht');
  assert.ok(Leitung.alle.length >= 3);
});

test('Nur die Live-Verbindung ist gesperrt (Schulnetz): Höhe und Korallen kommen über die einfache Abfrage', async () => {
  assert.equal(app.ocean.reef.items.length, 0, 'ohne echte Blöcke keine Korallen');
  delete antworten['https://'];
  await s.lauf(65000, 200);
  assert.equal(s.text('#block-height'), '979,123');
  assert.ok(app.ocean.reef.items.length >= 1);
  assert.match(s.text('#offline-bar'), /Block, fee and corals are real/);
  antworten['https://'] = new Error('offline');
});

test('Verbindung kommt wieder: der Hinweis geht, echte Zahlen erscheinen', async () => {
  Leitung.tot = false;
  await s.lauf(70000, 200);
  assert.equal(s.$('#offline-bar') === null, true);
  Leitung.jetzt.empfange({ blocks: [2, 1, 0].map((n) => ({ height: HOEHE - n, timestamp: Date.now() / 1000 - 180 - n * 600 })), mempoolInfo: { size: 30000 }, 'mempool-blocks': [{ medianFee: 4.2 }], da: { currentHashrate: 1.1e21 } });
  assert.equal(s.text('#block-height'), '979,123');
  assert.match(s.text('#fee-rate'), /4/);
  await s.lauf(6000);
  assert.match(s.text('#last-block'), /^3 min/, 'die Liste beginnt mit dem ältesten Block, gezählt wird der neueste');
});

test('Abbruch danach: die letzten echten Zahlen bleiben, mit Alter', async () => {
  Leitung.tot = true; Leitung.jetzt.abbruch();
  await s.lauf(200000, 500);
  assert.match(s.text('#offline-bar'), /from \d+ min ago/);
  assert.equal(s.text('#block-height'), '979,123');
});

test('Kaputte Nachricht wirft nichts um', () => {
  app.wsManager.onMessage({ data: '{kaputt' });
  assert.ok(s.fehler().some((f) => /parsing message/.test(f)));
});

test('Erster Tipp startet den Ton so, wie er eingestellt war: aus', async () => {
  s.klick(s.doc.body); await s.lauf(300);
  assert.equal(app.audioManager.isInitialized, true);
  assert.equal(app.audioManager.isSfxMuted, true);
});

test('Aquarium verlassen', () => {
  s.klick('#aq-exit');
  assert.equal(s.doc.body.classList.contains('aquarium'), false);
  assert.equal(sessionStorage.getItem('satoshisgrid_aquarium'), null);
});
