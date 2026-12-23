// Langsame Leitung: getippt wird, bevor die Seite fertig geladen ist. Dazu: eine längst beendete Besuchsreihe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seite } from './helper/umgebung.mjs';

const s = seite({ sprache: 'de', lokal: { satoshisgrid_logbook_v1: JSON.stringify({ v: 1, firstSeen: '2020-12-08', days: ['2020-12-08', '2020-12-09', '2020-12-10', '2020-12-11'], blocks: 19 }) } });

test('Der erste Tipp geht nicht verloren, der letzte vor dem Laden zählt', async () => {
  await import('../js/frueh.js');
  s.klick('#splash-more');
  s.klick('#enter-btn');
  assert.equal(s.$('#splash-more').hasAttribute('aria-busy'), false);
  assert.equal(s.$('#enter-btn').getAttribute('aria-busy'), 'true');
  assert.equal(s.zu('#splash'), false);
  const app = await s.start();
  await s.lauf(1000);
  assert.equal(s.$('#enter-btn').hasAttribute('aria-busy'), false);
  assert.equal(s.zu('#splash'), true);
  assert.equal(app.isInitialized, true);
  assert.equal(window.sgReady, null);
});

test('„Tage in Folge“ nur, wenn die Reihe noch läuft', () => {
  assert.match(s.text('#home-welcome-text'), /19 Blöcke/);
  assert.doesNotMatch(s.text('#home-welcome-text'), /Folge/);
});
