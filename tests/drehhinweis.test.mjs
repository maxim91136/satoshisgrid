// Der Hinweis „Dreh dein Handy“: kommt nach dem Eintauchen, wartet auf offene Fenster und macht Platz, wenn eines aufgeht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seite } from './helper/umgebung.mjs';

const s = seite({ sprache: 'de', handy: true });
await s.start();
await s.tauche();
const da = () => !!s.$('.turn-hint.show');
const karte = () => { const k = s.doc.createElement('div'); k.className = 'story-card'; s.doc.body.appendChild(k); return k; };

test('wartet hinter einer offenen Karte, kommt danach und geht, sobald die nächste aufgeht', async () => {
  const erste = karte();
  await s.zeit.lauf(4000);
  assert.ok(!da());
  erste.remove();
  await s.zeit.lauf(3000);
  assert.ok(da());
  assert.match(s.text('.turn-hint'), /Dreh dein Handy/);
  karte();
  await s.zeit.lauf(300);
  assert.ok(!da());
  await s.zeit.lauf(600);
  assert.ok(!s.$('.turn-hint'));
});
