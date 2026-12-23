// Rätsel aus dem Tierbuch: eine Runde zusammenstellen, falsch raten, richtig raten, Sterne füttern den Manta.
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { seite, Klang } from './helper/umgebung.mjs';

const s = seite({ sprache: 'de', handy: true, lokal: { satoshisgrid_book: JSON.stringify(['orca', 'octopus', 'turtle']), satoshisgrid_manta: JSON.stringify({ food: 3 }) } });
const app = await s.start();
await s.tauche();
const { RIDDLES, makeRound, NEEDED } = await import('../js/quiz.js');
const { ENTRIES } = await import('../js/storybook.js');
const alle = (q) => s.doc.querySelectorAll(q);

test('Tierbuch: Jeder Eintrag hat ein eigenes Bild, auch die Zahlen-Karten', () => {
  const bilder = Object.values(ENTRIES).map((e) => e.img);
  for (const b of bilder) assert.ok(existsSync(new URL(`../assets/${b}.webp`, import.meta.url)), b);
  assert.equal(bilder.filter((b) => b.startsWith('card-')).length, 11);
});

test('Jedes Rätsel gehört zu einer Karte mit Bild und „Wusstest du schon?“, in beiden Sprachen', () => {
  for (const [id, [de, en]] of Object.entries(RIDDLES)) {
    assert.ok(ENTRIES[id]?.img && ENTRIES[id].de.wow && ENTRIES[id].en.wow, id);
    assert.match(de, /\?$/); assert.match(en, /\?$/); assert.notEqual(de, en);
    assert.ok(!de.toLowerCase().includes(ENTRIES[id].de.name.toLowerCase()), `${id} verrät sich selbst`);
  }
});

test('Jedes Rätsel hat seine Aufnahme, in beiden Sprachen, dazu Schatten, „Richtig!“ und die Koralle', () => {
  for (const id of ['reef', 'q-shadow', 'q-right', ...Object.keys(RIDDLES).map((x) => `q-${x}`)]) for (const l of ['de', 'en']) assert.ok(existsSync(new URL(`../assets/voice/${id}-${l}.mp3`, import.meta.url)), `${id}-${l}`);
});

test('Eine Runde: nur Bekanntes, jedes Tier einmal, die richtige Antwort ist dabei', () => {
  assert.deepEqual(makeRound(['orca', 'crab', 'seal']), []);
  let n = 1; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 200; i++) {
    const kennt = ['orca', 'crab', 'seal', 'jelly', 'squid', 'hud-fee', 'block'], runde = makeRound(kennt, rnd);
    assert.equal(runde.length, 5);
    assert.equal(new Set(runde.map((r) => r.id)).size, 5);
    for (const r of runde) { assert.equal(new Set(r.choices).size, 3); assert.ok(r.choices.includes(r.id)); assert.ok(r.choices.every((c) => RIDDLES[c] && kennt.includes(c))); }
  }
});

test('Die Tür zu den Rätseln öffnet sich mit dem vierten Tier', () => {
  assert.equal(NEEDED, 4);
  assert.match(s.text('.quiz-door'), /Triff noch 1 Tier,/);
  s.klick('.quiz-door button'); assert.ok(!s.$('.quiz'));
  app.game.say('squid', true); s.klick('.story-close');
  assert.doesNotMatch(s.text('.quiz-door'), /Triff/);
});

test('Falsch kostet nichts, richtig beim ersten Mal ist ein Stern und Futter', async () => {
  const futter = app.game.growth.food;
  s.klick('.book-btn'); s.klick('.quiz-door button');
  assert.equal(alle('.quiz-choice').length, 3);
  assert.match(Klang.alle.at(-1).src, /voice\/q-shadow-de\.mp3$/, 'das Rätsel wird vorgelesen');
  const vorher = Klang.alle.length; s.klick('.quiz .story-play'); assert.equal(Klang.alle.length, vorher + 1, 'noch einmal hören');
  const richtig = () => { const ziel = s.$('.quiz-pic.shadow img')?.getAttribute('src'); return alle('.quiz-choice').find((b) => (ziel ? ENTRIES[b.dataset.id].img === ziel.slice(7, -5) : RIDDLES[b.dataset.id][0] === s.text('.quiz h2'))); };
  let r = richtig();
  s.klick(alle('.quiz-choice').find((b) => b !== r));
  assert.match(s.text('.quiz-say'), /^Fast!/);
  s.klick(r);
  assert.match(s.text('.quiz-say'), /^Richtig!/);
  assert.match(Klang.alle.at(-1).src, /voice\/q-right-de\.mp3$/); assert.ok(!s.$('.quiz .story-play'));
  s.klick(r);
  s.klick('.quiz-read'); assert.match(Klang.alle.at(-1).src, /voice\/.+-de\.mp3$/);
  const karte = Klang.alle.at(-1); s.klick('.quiz-next');
  assert.equal(karte.paused, true, 'Weiter hält die Karte an'); assert.match(Klang.alle.at(-1).src, /voice\/q-(?!shadow)\w+-de\.mp3$/, 'und stellt das nächste Rätsel');
  for (let i = 0; i < 3; i++) { r = richtig(); s.taste(String(alle('.quiz-choice').indexOf(r) + 1)); s.klick('.quiz-next'); }
  assert.equal(alle('.quiz-stars .on').length, 3);
  assert.equal(app.game.growth.food, futter + 3);
  s.klick('.quiz-again'); assert.match(s.text('.quiz-kicker'), /Rätsel 1\/4/);
  s.taste('Escape'); assert.ok(!s.$('.quiz'));
  assert.equal(Klang.alle.at(-1).paused, true, 'Schließen hält die Stimme an');
  // Ton aus: die Stimme schweigt, bis man sie bittet
  app.audioManager.isSfxMuted = true;
  const still = Klang.alle.length; s.klick('.book-btn'); s.klick('.quiz-door button');
  assert.equal(Klang.alle.filter((k, i) => i >= still && /voice/.test(k.src)).length, 0);
  s.klick('.quiz .story-play'); assert.match(Klang.alle.at(-1).src, /q-shadow-de/);
  app.audioManager.isSfxMuted = false; s.taste('Escape');
  assert.deepEqual(s.fehler(), []);
});
