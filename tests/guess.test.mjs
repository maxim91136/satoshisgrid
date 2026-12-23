// The guess: real waiting times, three equally likely answers, and a missed block settles nothing
import test from 'node:test';
import assert from 'node:assert/strict';
import { seite, HOEHE } from './helper/umgebung.mjs';

const s = seite({ sprache: 'en', handy: true });
await s.start();
const { noteBlocks, waits, settle, answerFor, LIMITS, guessSection } = await import('../js/guess.js');

test('Drei Antworten, ungefähr gleich wahrscheinlich bei zehn Minuten im Mittel', () => {
    const late = (min) => Math.exp(-min / 10);
    for (const p of [1 - late(LIMITS[0]), late(LIMITS[0]) - late(LIMITS[1]), late(LIMITS[1])]) assert.ok(Math.abs(p - 1 / 3) < 0.005, p);
    assert.deepEqual([0, 3.99, 4, 10.9, 11, 80].map(answerFor), [0, 0, 1, 1, 2, 2]);
});

test('Wartezeiten nur zwischen Nachbarn, nie unter null, höchstens acht', () => {
    const T = 1_700_000_000;
    noteBlocks([{ height: 103, timestamp: T + 1500 }, { height: 101, timestamp: T }, { height: 100, timestamp: T - 60 }, { height: 102, timestamp: T - 30 }, { height: 98, timestamp: T - 900 }, {}, null]);
    assert.deepEqual(waits(), [{ height: 101, min: 1 }, { height: 102, min: 0 }, { height: 103, min: 26 }]);
    noteBlocks(Array.from({ length: 12 }, (_, i) => ({ height: 200 + i, timestamp: T + i * 600 })));
    assert.deepEqual(waits().map((w) => w.min), Array(8).fill(10));
});

test('Schätzen, Block kommt, Auflösung; ein verpasster Block zählt nicht', () => {
    const { el, remove } = guessSection();
    const pick = (i) => el.querySelector(`[data-guess="${i}"]`).click(), at = (min) => Date.now() + min * 60000;
    assert.equal(settle({ height: 212, timestamp: 1_700_007_200 }), '', 'ohne Schätzung keine Meldung');
    pick(1);
    assert.equal(el.querySelectorAll('[data-guess]').length, 0);
    assert.equal(settle({ height: 213, timestamp: 1_700_007_900 }, at(7.5)), '7 minutes: good guess!');
    assert.match(el.textContent, /equally likely/);
    pick(0);
    assert.equal(settle({ height: 214, timestamp: 1_700_008_900 }, at(15)), 'It took 15 minutes');
    pick(2);
    assert.equal(settle({ height: 216, timestamp: 1_700_009_900 }), '');
    assert.match(el.textContent, /does not count/);
    pick(0);
    assert.equal(settle({ height: 217, timestamp: 1_700_010_900 }, at(0.4)), 'less than a minute: good guess!');
    remove();
});

test('Im Meer: Die Wartezeiten stehen im Tierbuch, der echte Block löst die Schätzung auf', async () => {
    await s.tauche();
    s.letzte();
    s.klick('.book-btn');
    assert.equal(s.doc.querySelectorAll('.waits rect').length, 7);
    s.klick('[data-guess="0"]');
    s.block(HOEHE + 1);
    await s.lauf(9000);
    assert.match(s.text('.game-toast'), /good guess!$/);
});
