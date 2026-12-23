// Startseite auf Englisch am Rechner: Menüs, Sprache, Grafik, Radio, Aquarium und die eigene Zahlung verfolgen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seite, HOEHE, Klang } from './helper/umgebung.mjs';

const TXID = 'b'.repeat(64);
let stand = { koerper: { confirmed: false }, status: 200 };
const s = seite({ sprache: 'en', antworten: {
  [`/tx/${TXID}/status`]: () => stand,
  [`/tx/${TXID}`]: { fee: 846, weight: 564, vout: [{ value: 5000000 }, { value: 12345 }] },
  '/tx/': { status: 404, koerper: null },
} });
const app = await s.start();
const { doc } = s;
const offen = (q) => !s.zu(q);

test('„More“ klappt die leisen Links auf, die Fächer öffnen einzeln', () => {
  s.klick('#splash-more');
  assert.equal(s.$('#splash-more').getAttribute('aria-expanded'), 'true');
  assert.equal(s.text('#splash-more span'), 'Less');
  const knoepfe = doc.querySelectorAll('[data-splash-panel]');
  for (const k of knoepfe) { s.klick(k); assert.equal(doc.querySelectorAll('.splash-panel:not(.hidden)').length, 1); }
  s.klick(knoepfe.at(-1));
  assert.equal(doc.querySelectorAll('.splash-panel:not(.hidden)').length, 0);
  s.klick('#splash-more');
  assert.equal(s.text('#splash-more span'), 'More');
});

test('Sprache und Grafik umschalten: die Wahl bleibt und die Seite lädt neu, der aktive Knopf tut nichts', () => {
  s.klick('.splash [data-set-lang="en"]'); s.klick('[data-set-quality="high"]');
  assert.equal(s.ort.geladen, 0);
  s.klick('[data-set-quality="low"]');
  assert.equal(localStorage.getItem('satoshisgrid_quality'), 'low');
  s.klick('.splash [data-set-lang="de"]');
  assert.equal(s.ort.geladen + (s.ort.ersetzt ? 1 : 0), 2);
  s.ort.geladen = 0;
});

test('Zahlung verfolgen: Unsinn wird freundlich abgelehnt, vor dem Eintauchen geht nichts hinaus', () => {
  s.$('#home-track-input').value = 'hallo';
  s.$('#home-track-form').requestSubmit();
  assert.match(s.text('#home-track-error'), /valid TXID/);
  assert.equal(s.aufrufe.some((u) => u.includes('/tx/')), false);
});

test('Tippen in ein Feld taucht nicht ein', () => {
  s.taste('Enter', { ziel: s.$('#home-track-input') });
  assert.equal(offen('#splash'), true);
});

test('Mit einer TXID eintauchen: die Zahlung schwimmt mit und wird verfolgt', async () => {
  s.$('#home-track-input').value = `https://mempool.space/tx/${TXID}`;
  s.$('#home-track-form').requestSubmit();
  await s.lauf(2000);
  assert.equal(s.zu('#splash'), true);
  assert.equal(offen('#track-panel'), true);
  assert.equal(s.$('#track-status').dataset.kind, 'pending');
  assert.equal(s.text('#track-info'), '0.050123 BTC · 6.0 sat/vB');
  assert.equal(s.ort.hash, `#tx=${TXID}`);
  assert.equal(s.$('#track-link').href, `https://mempool.space/tx/${TXID}`);
  assert.ok(app.transactionManager.transactions.some((x) => x.data.tracked));
});

test('Bestätigt im nächsten Block: Meldung, dann ist Ruhe', async () => {
  stand = { koerper: { confirmed: true, block_height: HOEHE + 1 }, status: 200 };
  s.block(HOEHE + 1);
  await s.lauf(500);
  assert.equal(s.$('#track-status').dataset.kind, 'confirmed');
  const n = s.aufrufe.filter((u) => u.includes('/tx/')).length;
  await s.lauf(60000, 500);
  assert.equal(s.aufrufe.filter((u) => u.includes('/tx/')).length, n);
});

test('Unbekannte TXID, Unsinn im Feld, Stopp', async () => {
  s.$('#track-input').value = 'x'; s.$('#track-form').requestSubmit();
  assert.equal(s.$('#track-status').dataset.kind, 'error');
  s.$('#track-input').value = 'c'.repeat(64); s.$('#track-form').requestSubmit();
  await s.lauf(200);
  assert.equal(s.$('#track-status').dataset.kind, 'unknown');
  await s.lauf(21000, 200);
  s.klick('#track-stop');
  assert.equal(s.ort.hash, '');
  assert.equal(s.zu('#track-link'), true);
  s.klick('#track-panel-close'); assert.equal(s.zu('#track-panel'), true);
  s.taste('t'); assert.equal(offen('#track-panel'), true);
  s.taste('t'); assert.equal(s.zu('#track-panel'), true);
});

test('Tasten: Musik, Geräusche, Logbuch und Teilen', async () => {
  app.audioManager.setMusicEnabled(true);
  const an = app.audioManager.isMusicMuted; s.taste('m'); assert.equal(app.audioManager.isMusicMuted, !an); s.taste('m');
  const ton = app.audioManager.isSfxMuted; s.taste('x'); assert.equal(app.audioManager.isSfxMuted, !ton); s.taste('x');
  s.klick('#log-toggle'); assert.equal(offen('#log-panel'), true);
  s.klick('#log-toggle');
  s.klick('#share-toggle'); await s.lauf(100); assert.equal(offen('#share-modal'), true);
  s.klick('#share-copy'); await s.lauf(50); s.klick('#share-download'); await s.lauf(50);
  s.klick('#share-close');
});

test('Radio im Menü: ruhige Sender, bei Störung eine klare Zeile, zurück zum eigenen Klang', async () => {
  const kacheln = doc.querySelectorAll('#side-menu .station');
  const waehle = (id) => s.klick(kacheln.find((k) => k.dataset.choice === id));
  const ruhig = kacheln.filter((k) => !k.classList.contains('wild-only') && !['soundtrack', 'musicbox'].includes(k.dataset.choice))[0].dataset.choice;
  waehle(ruhig); await s.lauf(100);
  assert.equal(s.text('#side-menu .station-status'), 'Live');
  app.radioAudio.melde('waiting'); assert.equal(s.text('#side-menu .station-status'), 'Connecting…');
  app.radioAudio.melde('error'); assert.equal(s.text('#side-menu .station-status'), 'Stream not reachable');
  Klang.gesperrt = true; waehle(ruhig); await s.lauf(100);
  assert.equal(s.text('#side-menu .station-status'), 'Stream not reachable'); Klang.gesperrt = false;
  waehle('musicbox'); await s.lauf(1000); assert.equal(s.text('#side-menu .station-status'), 'Live');
  waehle('soundtrack'); await s.lauf(100); assert.equal(s.text('#side-menu .station-status'), '');
  waehle('custom');
  s.$('#side-menu .station-url').value = 'http://unsicher'; s.klick('#side-menu .station-go');
  assert.equal(s.$('#side-menu .station-url').classList.contains('bad'), true);
  s.$('#side-menu .station-url').value = 'https://example.org/strom.mp3'; s.klick('#side-menu .station-go');
  assert.equal(localStorage.getItem('satoshisgrid_radio_url'), 'https://example.org/strom.mp3');
});

test('Ton nach einer Unterbrechung: ein Tipp holt ihn zurück', async () => {
  app.audioManager.audioContext.state = 'suspended';
  doc.visibilityState = 'visible'; doc.dispatchEvent(new Event('visibilitychange', {})); await s.lauf(200);
  assert.equal(offen('#audio-resume-overlay'), true);
  s.klick('#audio-resume-overlay'); await s.lauf(100);
  assert.equal(s.zu('#audio-resume-overlay'), true);
  assert.equal(app.audioManager.audioContext.state, 'running');
});

test('Umschalt-Klick in WILD zeigt die Angaben einer Zahlung', async () => {
  sessionStorage.setItem('satoshisgrid_ride', 'wild');
  s.sende(s.zahlung(0.02)); await s.lauf(100);
  const tm = app.transactionManager, tx = tm.transactions.at(-1);
  tm.showTransactionInfo(tx.data);
  assert.equal(offen('#tx-panel'), true); assert.match(s.text('#tx-panel'), /0\.02/);
  s.klick('#tx-panel-close'); assert.equal(s.zu('#tx-panel'), true);
  tm.calm = false;
  tm.raycaster.intersectObjects = () => [{ object: { userData: { blockData: { height: HOEHE + 1, tx_count: 3120, size: 1650000, timestamp: Date.now() / 1000 } } } }];
  window.dispatchEvent(new Event('click', { shiftKey: true, clientX: 700, clientY: 400, target: doc.body }));
  assert.equal(offen('#block-panel'), true);
  s.klick('#block-panel-close'); assert.equal(s.zu('#block-panel'), true);
});

test('Versuchsknöpfe der Konsole: Gedränge und Halving', async () => {
  window.testLoadDemo(); await s.lauf(12000, 100);
  window.testLoad(4); assert.match(s.text('.congestion-display'), /Mempool/);
  window.doBlock(1050000); await s.lauf(70000, 100);
  assert.deepEqual(s.fehler(), []);
});

test('„Change ride“ führt zur Startseite zurück', () => {
  s.klick('#change-ride');
  assert.equal(sessionStorage.getItem('satoshisgrid_entered'), null);
  assert.equal(s.ort.geladen, 1);
});
