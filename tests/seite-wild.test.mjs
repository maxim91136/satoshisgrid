// WILD, eine ganze Runde: Rechentor, Anleitung, fangen, schießen, zusammenstoßen, voller Block, Ergebnis, Rekord.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seite, HOEHE } from './helper/umgebung.mjs';

const s = seite({ sprache: 'en', abfragen: {} });
const app = await s.start();
const { doc } = s;
const ereignisse = [];
window.addEventListener('sg:game', (e) => ereignisse.push(e.detail));
let game;

test('Tor: eine falsche Antwort und Esc lassen niemanden hinein, die richtige schon', () => {
  s.klick('.ride-option[data-ride="wild"]');
  const rechne = () => { const [a, op, b] = s.text('.wild-gate-q').replace(' = ?', '').split(' '); return op === '+' ? +a + +b : op === '×' ? a * b : a - b; };
  assert.equal(s.$('.wild-gate-box').getAttribute('role'), 'dialog');
  assert.equal(doc.activeElement.closest('.wild-gate-opts') !== null, true);
  s.klick(doc.querySelectorAll('.wild-gate [data-v]').find((b) => +b.dataset.v !== rechne()));
  assert.equal(doc.documentElement.dataset.ride, 'calm');
  s.klick('.ride-option[data-ride="wild"]');
  s.taste('Escape', { ziel: doc.activeElement });
  assert.ok(!s.$('.wild-gate'));
  assert.equal(doc.documentElement.dataset.ride, 'calm');
  s.klick('.ride-option[data-ride="wild"]');
  s.klick(`.wild-gate [data-v="${rechne()}"]`);
  assert.equal(doc.documentElement.dataset.ride, 'wild');
});

test('Anleitung kommt einmal und lässt sich mit Enter schließen', async () => {
  await s.tauche();
  await s.lauf(1500);
  game = app.game;
  assert.match(s.text('.game-howto'), /How to play WILD/);
  s.taste('Enter');
  assert.ok(!s.$('.game-howto'));
  s.klick('.game-help'); assert.ok(s.$('.game-howto'));
  s.klick('.howto-go'); assert.ok(!s.$('.game-howto'));
  assert.equal(s.text('[data-g="pct"]'), '0%');
});

test('Leer schießen: nur ein Hinweis', () => {
  s.klick('.game-btn');
  assert.match(s.text('.game-toast'), /EAT FISH FIRST/i);
});

test('Fangen und schießen: die Gebühr des Fisches landet als Punkte im Block', async () => {
  s.sende(s.zahlung(0.01, 12, 200));
  await s.lauf(200);
  const fisch = app.transactionManager.transactions.find((x) => x.fish);
  fisch.mesh.position.set(game.P.x, game.P.y, game.P.z - 1);
  game.update(0.016);
  await s.lauf(900);
  assert.equal(s.text('[data-g="cargo"]'), '1');
  s.taste(' ');
  await s.lauf(1200);
  assert.equal(s.text('[data-g="cargo"]'), '0');
  assert.match(s.text('[data-g="fees"]'), /2,400 sats/);
  assert.ok(game.growth.food >= 1);
});

test('Zusammenstoß: die Fracht verstreut sich und lässt sich wieder einsammeln', async () => {
  game.stow([{ vsize: 200, fee: 900 }, { vsize: 150, fee: 300 }, { vsize: 400, fee: 500 }]);
  assert.deepEqual(game.hold.map((x) => x.fee), [900, 300, 500], 'beste Gebühr je vB zuerst');
  game.safeT = 0;
  game.crash(1, 'CRASH! CARGO SCATTERED');
  assert.equal(game.cargo, 0);
  assert.equal(game.loose.length, 3);
  game.safeT = 1;
  for (const o of game.loose) o.p.copy(game.P);
  game.update(0.001);
  assert.equal(game.cargo, 3);
  await s.lauf(200);
});

test('Hindernisse: Stein, Krakenarm, Strudel und Wal treffen, ein Megalodon lässt sich umfliegen', async () => {
  const treffer = async (bau) => { game.safeT = 0; const n = game.crashes; bau(); game.update(0.001); assert.equal(game.crashes, n + 1); await s.lauf(80); };
  game.rockIn = game.armIn = game.swirlIn = 0;
  game.update(0.001);
  assert.equal(game.rocks.length && game.arms.length && game.swirls.length, 1);
  await treffer(() => game.rocks[0].mesh.position.copy(game.P));
  await treffer(() => { game.P.y = 1; game.lc.bike.position.y = 0; game.arms[0].mesh.position.set(game.P.x, 0, game.P.z); });
  await treffer(() => game.swirls[0].mesh.position.copy(game.lc.bike.position).setY(game.lc.bike.position.y + 1.1));
  s.sende(s.zahlung(15));
  await s.lauf(80);
  const wal = () => app.transactionManager.transactions.find((x) => x.whale && x.active);
  await treffer(() => wal().mesh.position.copy(game.P));
  wal().active = false;
  await s.lauf(6000, 100);   // Wal-Hinweise kommen nicht dichter
  s.sende(s.zahlung(700));
  await s.lauf(80);
  assert.match(s.text('.game-toast'), /MEGALODON/);
  const mega = wal();
  mega.mesh.position.set(60, 20, game.P.z - 20); game.update(0.001);
  mega.mesh.position.set(60, 20, game.P.z + 14); game.update(0.001);
  assert.ok(ereignisse.some((e) => e.dodged === 1));
  mega.active = false;
});

test('Voller Block: danach kommen nur bessere Gebühren hinein', async () => {
  game.stow(Array.from({ length: 60 }, (_, i) => ({ vsize: 600, fee: 1800 + i * 20 })));
  for (let i = 0; i < 22; i++) { game.fire(); await s.lauf(200); }
  await s.lauf(1000);
  assert.ok(game.block.vb <= 30000);
  assert.ok(ereignisse.some((e) => e.full === 1));
  const vorher = game.block.fees;
  game.stow([{ vsize: 300, fee: 9000 }]);
  await s.lauf(200); game.fire(); await s.lauf(1200);
  assert.ok(game.block.fees > vorher);
});

test('Echter Block: Ergebnis mit Duell und Rekord, teilen und speichern', async () => {
  s.block(HOEHE + 1);
  await s.lauf(300);
  assert.match(s.text('.game-result'), /NEW RECORD!/);
  assert.match(s.text('.game-result'), /979,124/);
  assert.match(s.text('.duel-row'), /You/);
  assert.match(s.text('.game-result'), /Testminer/);
  assert.ok(Number(localStorage.getItem('satoshisgrid_game_best') ?? game.best) > 0);
  s.klick('.res-share');
  await s.lauf(50);
  assert.match(navigator.clipboard.texte.at(-1), /My block at SatoshisGrid.*https:\/\/satoshisgrid\.com\//);
  s.klick('.res-save'); await s.lauf(4100);
  s.taste(' ', { ziel: doc.body });
  assert.ok(!s.$('.game-result'));
});

test('Teilen-Menü des Geräts bekommt Bild und Text', async () => {
  const geteilt = [];
  navigator.share = async (d) => { geteilt.push(d); }; navigator.canShare = () => true;
  game.stow([{ vsize: 200, fee: 600 }]); await s.lauf(200); game.fire(); await s.lauf(1000);
  s.block(HOEHE + 2); await s.lauf(100);
  s.klick('.res-share'); await s.lauf(50);
  assert.equal(geteilt[0].files[0].name, 'satoshisgrid-block.png');
  s.klick('#share-toggle'); await s.lauf(100);
  s.klick('#share-native'); await s.lauf(100);
  assert.equal(geteilt[1].files[0].name, 'satoshisgrid.png');
  s.klick('#share-close');
  assert.ok(s.$('.game-result'), 'wer teilt, behält die Karte');
  s.taste(' ', { ziel: doc.body });
  assert.ok(!s.$('.game-result'));
});

test('Runde ohne Fang: nur ein Hinweis; die Uhr läuft weiter', async () => {
  s.block(HOEHE + 3);
  assert.match(s.text('.game-toast'), /NEW ROUND/);
  await s.lauf(65000, 500);
  assert.match(s.text('[data-g="round"]'), /^1:0/);
});

test('Lange im Meer: Tricks, Wale, Quallen, nichts geht kaputt', async () => {
  for (let i = 0; i < 30; i++) {
    s.sende(...Array.from({ length: 6 }, (_, k) => s.zahlung([0.002, 0.03, 0.12, 0.5, 1.2, 6][k], 1 + k * 9)), ...(i % 10 ? [] : [s.zahlung(12), s.zahlung(60)]));
    await s.lauf(3000, 50);
  }
  assert.deepEqual(s.fehler(), []);
  assert.ok(app.transactionManager.transactions.length <= app.transactionManager.maxTransactions);
  assert.ok(app.sceneManager.scene.children.length < 400, 'keine Reste in der Szene');
  assert.ok(app.transactionManager.getStats && app.lightCycle.getStats());
});

test('Beenden räumt auf', () => { app.destroy(); assert.ok(!s.$('.game-hud')); });
