// RUHIG, einmal ganz: eintauchen, Zahlen lesen, Tiere antippen, füttern, Tierbuch, Logbuch, neuer Block, teilen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seite, HOEHE, Klang, Leitung } from './helper/umgebung.mjs';

const antworten = {};
const s = seite({ sprache: 'de', handy: true, antworten, lokal: { satoshisgrid_logbook_v1: JSON.stringify({ v: 1, firstSeen: '2026-12-20', days: ['2026-12-21', '2026-12-22'], blocks: 3 }) } });
const app = await s.start();

test('Startseite: deutsch, begrüßt Wiederkehrende, ruft vor dem Eintauchen nichts Fremdes ab', async () => {
  await s.lauf(1000);
  assert.equal(s.doc.documentElement.lang, 'de');
  assert.equal(s.text('#enter-btn .btn-text'), 'EINTAUCHEN');
  assert.match(s.text('#home-welcome-text'), /3 Blöcke/);
  assert.deepEqual(s.aufrufe.filter((u) => /^https?:/.test(u)), []);
  assert.equal(Leitung.alle.length, 0);
});

test('Eintauchen: die Zahlen kommen an, in deutscher Schreibweise', async () => {
  await s.tauche();
  await s.lauf(6000);
  assert.equal(s.zu('#splash'), true);
  assert.equal(s.zu('#hud'), false);
  assert.equal(s.text('#block-height'), '979.123');
  assert.equal(s.text('#halving-countdown .v-s'), '70.877 Blöcke');
  assert.equal(s.text('#hash-rate'), '1.040 EH/s');
  assert.equal(s.text('#btc-price'), '98.765 $');
  assert.equal(s.text('#last-block'), 'vor 4 Min.');
  assert.equal(s.text('.congestion-display'), 'Mempool: wenig Gedränge');
  assert.deepEqual(s.fehler(), []);
});

test('Zitat erscheint in deutschen Anführungszeichen', async () => {
  await s.lauf(1000);
  assert.match(s.text('.floating-quote'), /^„.+“/);
});

test('Zahlen antippen: jede öffnet ihre Karte, Esc schließt sie', async () => {
  const karten = { '#block-height': 'Block-Nummer', '#halving-countdown': 'Halving', '#last-block': 'Letzter Block', '#difficulty-adj': 'Schwierigkeit', '#btc-price': 'Preis',
    '#hash-rate': 'Hashrate', '#chain-size': 'Größe der Blockchain', '#mempool-size': 'Mempool', '#fee-rate': 'Gebühr', '#lightning-capacity': 'Lightning' };
  for (const [id, name] of Object.entries(karten)) {
    s.klick(id);
    assert.equal(s.text('.story-card h2'), name);
    s.taste('Escape');
    assert.ok(!s.$('.story-card'));
  }
});

test('Karte ohne „Wusstest du schon?“ zeigt keine leere Zeile', () => {
  s.klick('#last-block');
  assert.ok(!s.$('.story-wow'));
  assert.match(s.text('.story-pay'), /alle drei Tage/);
  s.klick('.story-close');
});

test('Tastatur: Enter auf einer Zahl öffnet die Karte, der Fokus geht hinein und zurück', () => {
  const zahl = s.$('#last-block').closest('.hud-item');
  assert.equal(zahl.getAttribute('role'), 'button');
  s.doc.tastatur = true; zahl.focus();
  s.taste('Enter');
  assert.ok(s.doc.activeElement === s.$('.story-close'));
  s.taste('Escape');
  assert.ok(s.doc.activeElement === zahl);
});

test('Vorlesen: die Aufnahme läuft, der Knopf hält sie an und startet sie wieder', () => {
  app.game.say('octopus', true);
  const stimme = Klang.alle.at(-1);
  assert.match(stimme.src, /assets\/voice\/octopus-de\.mp3$/);
  assert.equal(stimme.paused, false);
  s.klick('.story-play');
  assert.equal(stimme.paused, true);
  s.klick('.story-play');
  assert.equal(Klang.alle.at(-1).paused, false);
  Klang.alle.at(-1).melde('ended');
  s.klick('.story-close');
});

test('mehr Zahlen: der Schalter merkt sich die Wahl', () => {
  s.klick('#hud-more');
  assert.equal(s.doc.documentElement.classList.contains('hud-full'), true);
  assert.equal(localStorage.getItem('satoshisgrid_hud_full'), '1');
  s.klick('#hud-more');
  assert.equal(localStorage.getItem('satoshisgrid_hud_full'), '0');
});

test('Zahlungen werden Tiere: klein ein Fisch, mittel ein Meerestier, groß ein Wal', async () => {
  s.sende(s.zahlung(0.004), s.zahlung(0.05), s.zahlung(0.35), s.zahlung(22), s.zahlung(80));
  await s.lauf(400);
  const tiere = app.game.things().map(([id]) => id);
  assert.ok(tiere.includes('fish-small') || tiere.includes('fish-medium'), String(tiere));
  assert.ok(app.ocean.sealife.swimmers.some((x) => x.active && x.tx?.value === 35000000), 'Delfin trägt die Zahlung');
  s.klick('#log-toggle');
  await s.lauf(50);
  assert.match(s.text('#log-panel-body'), /WALE \/ MEGA \/ MEGALODON\s?1 \/ 1 \/ 0/);
  assert.match(s.text('#log-panel-body'), /ERSTER BESUCH\s?20\. Dez\. 2026/);
  s.klick('#log-panel-close');
});

test('Füttern: der Manta frisst Fische und wächst', async () => {
  const vorher = app.game.growth.food;
  const P = app.game.P, C = app.sceneManager.camera.position;
  for (let i = 0; i < 40 && app.game.growth.food < vorher + 3; i++) {
    s.sende(s.zahlung(0.003 + i / 1e5));
    await s.lauf(300);
    for (const tx of app.transactionManager.transactions) if (tx.fish && tx.active && !tx.pull) tx.mesh.position.lerpVectors(C, P, 1.2);   // genau hinter dem Manta, von der Kamera aus
    app.game.updateCalm(0.016);
    await s.lauf(1200);
  }
  assert.ok(app.game.growth.food >= vorher + 3);
  assert.equal(JSON.parse(localStorage.getItem('satoshisgrid_manta')).food, app.game.growth.food);
});

test('Quallen klingen und Wale singen, wenn der Manta sie berührt', async () => {
  const j = app.ocean.sealife.jellies[0], P = app.game.P;
  j.off = false; j.glow = 0; j.mesh.position.set(P.x, P.y, P.z - 2);
  app.game.updateCalm(0.016);
  assert.equal(j.glow, 1);
  s.sende(s.zahlung(30));
  await s.lauf(200);
  const wal = app.transactionManager.transactions.find((x) => x.whale);
  if (wal) { wal.mesh.position.set(P.x, P.y, P.z - 5); app.game.updateCalm(0.016); assert.equal(wal.sang, true); }
});

test('Tippen: aufs Tier eine Karte mit der echten Zahlung, ins Wasser eine Rolle, dreimal auf den Stein Satoshi', async () => {
  const { game } = app;
  const echt = game.pick;
  game.pick = () => { game.paid = 35000000; return 'dolphin'; };
  await s.tipp(200, 400);
  assert.equal(s.text('.story-card h2'), 'Delfin');
  assert.match(s.text('.story-pay'), /0,35 Bitcoin/);
  await s.tipp(200, 400);
  assert.ok(!s.$('.story-card'));
  game.pick = () => null;
  app.lightCycle.loopT = 0;
  await s.tipp(200, 400);
  assert.ok(app.lightCycle.loopT > 0);
  game.pick = () => 'monolith';
  for (let i = 0; i < 3; i++) await s.tipp(100, 200);
  assert.equal(s.text('.story-card h2'), 'Satoshis Botschaft');
  s.taste('Escape');
  game.pick = echt;
  assert.ok(!game.pick(-5000, -5000));
});

test('Steuern mit Finger und Pfeiltasten', async () => {
  const p = app.game.pilot;
  s.zeiger('pointerdown', 195, 500); s.zeiger('pointermove', 60, 500);
  await s.lauf(300);
  const links = p.x;
  s.zeiger('pointermove', 330, 480);
  await s.lauf(900);
  assert.ok(p.x > links);
  s.zeiger('pointerup', 330, 480);
  const vorher = p.tx;
  window.dispatchEvent(new Event('keydown', { code: 'ArrowLeft', key: 'ArrowLeft', target: s.doc.body }));
  await s.lauf(300);
  window.dispatchEvent(new Event('keyup', { code: 'ArrowLeft', key: 'ArrowLeft', target: s.doc.body }));
  assert.ok(p.tx < vorher);
});

test('Tierbuch: gefundene Tiere mit Namen, der Rest als Schatten; antippen öffnet die Karte', () => {
  s.klick('.book-btn');
  assert.equal(s.zu('.book-panel'), false);
  const da = s.doc.querySelectorAll('.book-item.on').filter((x) => x.dataset.id !== 'satoshi').length;
  assert.ok(da >= 11);
  assert.match(s.$('.book-btn').getAttribute('aria-label'), new RegExp(`^Tierbuch ${da}/41$`));
  s.klick(s.$('.book-item.on[data-id="octopus"]'));
  assert.equal(s.zu('.book-panel'), true);
  assert.equal(s.text('.story-card h2'), 'Oktopus');
  s.klick('.story-close');
  s.klick('.book-btn'); s.klick('.book-btn');
  assert.equal(s.zu('.book-panel'), true);
});

test('Neuer Block: Höhe springt, Logbuch zählt, die Kiste sinkt auf den Grund', async () => {
  s.block(HOEHE + 1);
  assert.equal(s.text('#block-height'), '979.124');
  assert.equal(JSON.parse(localStorage.getItem('satoshisgrid_logbook_v1')).blocks, 4);
  await s.lauf(9000, 60);
  assert.equal(s.text('#last-block'), 'gerade eben');
  s.block(980000);
  assert.match(s.doc.body.textContent, /980\.000/);
  s.block(1050000);
  await s.lauf(16000, 60);
  assert.equal(s.text('#block-height'), '1.050.000');
});

test('Teilen: Bild und Text mit den Zahlen, ohne Teilen-Menü wird kopiert', async () => {
  s.klick('#share-toggle');
  await s.lauf(200);
  assert.equal(s.zu('#share-modal'), false);
  s.klick('#share-native');
  await s.lauf(100);
  const kopie = navigator.clipboard.texte.at(-1);
  assert.match(kopie, /SatoshisGrid\.com · Block 1\.050\.000/);
  assert.doesNotMatch(kopie, /warten.*warten/);
  s.klick('#share-copy'); s.klick('#share-download');
  await s.lauf(1500);
  s.taste('Escape');
  assert.equal(s.zu('#share-modal'), true);
});

test('Menü und Kurztasten: Musik, Töne, Vollbild, Logbuch, Verfolgen', async () => {
  s.klick('#logo-btn'); assert.equal(s.zu('#side-menu'), false);
  s.taste('Escape'); assert.equal(s.zu('#side-menu'), true);
  for (const k of ['m', 'm', 'x', 'x', 'f', 'f']) s.taste(k);
  s.taste('l'); assert.equal(s.zu('#log-panel'), false);
  s.taste('t'); assert.equal(s.zu('#track-panel'), false);
  s.taste('Escape'); assert.equal(s.zu('#track-panel') && s.zu('#log-panel'), true);
  s.klick('.dock-tuck'); assert.equal(s.$('.hud-dock').classList.contains('tucked'), false);
  await s.lauf(6500); assert.equal(s.$('.hud-dock').classList.contains('tucked'), true);
});

test('Sender: wechseln im laufenden Meer, zurück zum Soundtrack', async () => {
  const wahl = (id) => s.klick(`#side-menu .station[data-choice="${id}"]`);
  wahl('dronezone'); await s.lauf(200);
  assert.equal(localStorage.getItem('satoshisgrid_radio_station'), 'dronezone');
  wahl('soundtrack'); await s.lauf(9000, 100);
  assert.equal(localStorage.getItem('satoshisgrid_radio_enabled'), 'false');
  wahl('musicbox'); await s.lauf(9000, 100);
});

test('Anzeige für Geübte: Zahlung und Block im Kasten', async () => {
  const { transactionManager: tm } = app;
  tm.showTransactionInfo(s.zahlung(1.5));
  assert.equal(s.zu('#tx-panel'), false);
  tm.showBlockInfo({ height: HOEHE, tx_count: 3120, size: 1650000, timestamp: 1798000000, id: 'a'.repeat(64) });
  await s.lauf(100);
  assert.match(s.text('#block-panel'), /3\.120/);
  s.taste('Escape');
});

test('Bild verloren und wieder da: Meer hält an und läuft weiter; Fenster ändert die Größe', async () => {
  const c = s.$('#canvas-container canvas');
  c.dispatchEvent(new Event('webglcontextlost', { bubbles: false }));
  assert.equal(app.sceneManager.contextLost, true);
  c.dispatchEvent(new Event('webglcontextrestored', { bubbles: false }));
  assert.equal(app.sceneManager.contextLost, false);
  window.innerWidth = 844; window.innerHeight = 390;
  window.dispatchEvent(new Event('resize'));
  assert.ok(Math.abs(app.sceneManager.camera.aspect - 844 / 390) < 1e-9);
  await s.lauf(300);
});

test('Riff: acht Korallen aus den letzten Blöcken, eine neue wächst und kommt in den Garten', async () => {
  const riff = app.ocean.reef;
  assert.ok(riff.items.length > 0 && riff.items.length < 8, 'bisher nur die live gesehenen Blöcke');
  s.letzte();
  assert.equal(riff.items.length, 8);
  s.letzte(3);
  assert.equal(riff.items.length, 8, 'kein Block steht doppelt da');
  s.block(HOEHE + 40);
  await s.lauf(200);
  assert.equal(riff.items.length, 8);
  assert.equal(riff.items[0].block.height, HOEHE + 40);
  assert.ok(riff.items[0].grown < 0.2);
  await s.lauf(9000);
  assert.equal(riff.items[0].grown, 1);
  assert.equal(JSON.parse(localStorage.getItem('satoshisgrid_corals'))[0].height, HOEHE + 40);
  await s.lauf(130000, 100);
  assert.ok(riff.items.every((it) => it.mesh.position.z <= 45), 'sie ziehen im Kreis');
  assert.ok(riff.items.some((it) => it.mesh.visible) && riff.items.some((it) => !it.mesh.visible), 'gezeichnet wird nur, was zu sehen ist');
});

test('Neuer Block: die einfache Abfrage ist schneller als die Live-Verbindung, gefeiert wird einmal', async () => {
  const riff = app.ocean.reef, neu = { id: 'c'.padStart(64, '0'), height: HOEHE + 41, timestamp: Date.now() / 1000 - 5, tx_count: 2501 };
  const garten = () => JSON.parse(localStorage.getItem('satoshisgrid_corals')).filter((b) => b.height === neu.height).length;
  const gesehen = app.logbook.log.blocks;
  antworten['/blocks/tip/height'] = neu.height; antworten['/api/blocks'] = [neu];
  await s.lauf(31000, 200);
  assert.equal(s.text('#block-height'), '979.164');
  assert.match(s.text('#last-block'), /gerade eben/);
  assert.equal(riff.items[0].block.id, neu.id);
  Leitung.jetzt.empfange({ block: neu });
  await s.lauf(200);
  assert.equal(garten(), 1);
  assert.equal(app.logbook.log.blocks, gesehen + 1);
  assert.equal(riff.items.filter((it) => it.block.id === neu.id).length, 1);
  delete antworten['/blocks/tip/height']; delete antworten['/api/blocks'];
});

test('Riff nach langer Pause: verpasste Blöcke ersetzen die ältesten, der Garten bleibt bei den miterlebten', async () => {
  const riff = app.ocean.reef, garten = localStorage.getItem('satoshisgrid_corals');
  const neu = [...Array(8)].map((_, i) => ({ id: String(i).padStart(64, '0'), height: 1100000 + i, timestamp: Date.now() / 1000 - (8 - i) * 600, tx_count: 3000 }));
  app.wsManager.reef.setBlocks(neu);
  assert.deepEqual(riff.items.map((it) => it.block.height).sort((a, b) => a - b), neu.map((b) => b.height));
  riff.setBlocks([{ ...neu[7], id: 'a'.padStart(64, '0') }, { ...neu[0], id: 'b'.padStart(64, '0'), height: HOEHE }]);
  assert.equal(riff.items.length, 8, 'ältere Blöcke verdrängen nichts');
  assert.ok(riff.items.some((it) => it.block.id.endsWith('a')), 'eine längere Kette ersetzt den Block gleicher Höhe');
  assert.equal(localStorage.getItem('satoshisgrid_corals'), garten);
});

test('Korallenkarte: Fingerabdruck, Bild sichern, auch aus dem Garten im Tierbuch', async () => {
  const [name, ort] = app.ocean.reef.places()[0];
  assert.ok(ort.y > 0);
  app.game.say(name, true);
  assert.match(s.text('.story-card h2'), /^Koralle von Block [\d.]+$/);
  assert.match(s.text('.coral-hash'), /^0{20}[0-9a-f]{44}$/);
  assert.ok(s.$('.story-play')); assert.match(Klang.alle.at(-1).src, /voice\/reef-de\.mp3$/);
  s.klick('.coral-save'); await s.lauf(4100);
  assert.equal(s.text('.coral-save'), 'Gesichert!');
  const geteilt = [];                                     // mit Teilen-Menü (Handy, App): dorthin statt in die Downloads
  Object.assign(navigator, { canShare: (d) => d.files.length === 1, share: async (d) => { geteilt.push(d.files[0].name); throw new Error('abgebrochen'); } });
  s.klick('.coral-save'); await s.lauf(50);
  assert.match(geteilt[0], /^satoshisgrid-coral-\d+\.png$/);
  delete navigator.canShare; delete navigator.share;
  s.taste('Escape');
  s.klick('.book-btn');
  s.klick('.garden [data-coral="0"]');
  assert.equal(s.text('.story-card h2'), 'Koralle von Block 979.164');
  s.klick('.story-close');
});

test('Verlassen räumt auf: keine Verbindung, kein Zeitgeber der Daten', async () => {
  window.dispatchEvent(new Event('pagehide', { persisted: true }));
  assert.equal(app.isDestroyed, false);
  window.dispatchEvent(new Event('pagehide', { persisted: false }));
  assert.equal(app.isDestroyed, true);
  const n = s.aufrufe.length;
  await s.lauf(70000, 1000);
  assert.equal(s.aufrufe.filter((u) => u.includes('mempool')).length, s.aufrufe.slice(0, n).filter((u) => u.includes('mempool')).length);
});
