// Ein Gerät ohne WebGL: statt eines schwarzen Bildes eine Karte, die sagt, was los ist und wohin es weitergeht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seite } from './helper/umgebung.mjs';

const s = seite({ sprache: 'de' });
Object.getPrototypeOf(s.doc.body).getContext = () => null;
s.doc.body.constructor.prototype.getContext = () => null;
await s.start();

test('Ohne WebGL: Karte mit „Nochmal versuchen“ und dem Weg zur Eltern-Seite', async () => {
  await s.tauche();
  assert.match(s.text('.no-sea'), /Das Meer .*Nochmal versuchen/);
  assert.equal(s.$('.no-sea a').getAttribute('href'), '/eltern');
  assert.equal(s.zu('#hud'), true);
  assert.equal(sessionStorage.getItem('satoshisgrid_entered'), null, 'Neuladen führt wieder zur Startseite');
  s.klick('.no-sea-again');
  assert.equal(s.ort.geladen, 1);
});
