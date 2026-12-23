// The worksheets: the answers are right, both languages carry the same tasks, and the print button prints
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bestFilling, coralRows, renderSheet, PAYMENTS, SPACE, DIGITS } from '../scripts/build-worksheet.mjs';

test('Block packen: Die Lösung ist die einzige beste, und die Regel „Trinkgeld pro Kästchen“ führt hin', () => {
    const best = bestFilling();
    assert.deepEqual([best.names.join(''), best.fee, best.space], ['BDEG', 42, SPACE]);
    let equal = 0;
    for (let m = 0; m < 1 << PAYMENTS.length; m++) {
        const pick = PAYMENTS.filter((_, i) => m & (1 << i));
        if (pick.reduce((s, p) => s + p[1], 0) <= SPACE && pick.reduce((s, p) => s + p[2], 0) === best.fee) equal++;
    }
    assert.equal(equal, 1);
    let room = SPACE;
    const greedy = [...PAYMENTS].sort((a, b) => b[2] / b[1] - a[2] / a[1]).filter((p) => p[1] <= room && (room -= p[1], true)).map((p) => p[0]).sort();
    assert.equal(greedy.join(''), 'BDEG');
    assert.equal([...PAYMENTS].sort((a, b) => b[2] - a[2])[0][0], 'A'); // the biggest tip is not in it
});

test('Koralle: Die Ziffern stammen aus dem Hash von Block 0, jede Reihe hat so viele Spitzen wie angekündigt', () => {
    assert.ok(DIGITS.join('').startsWith('196689085165831'.slice(0, 5)));
    const { rows, ends } = coralRows();
    assert.equal(rows.flat().length, 15);
    let tips = 1;
    for (const r of rows) { assert.equal(r.length, tips); tips = r.reduce((s, d) => s + (d % 2 ? 1 : 2), 0); }
    assert.equal(tips, ends);
    assert.ok(renderSheet('en').includes('there are 5 tips instead of 2'));     // counted by hand: 2 | 9 6 | 6 8 9
});

test('Deutsch und Englisch: gleiche Aufgaben, eigene Adresse, kein eingebettetes Skript', () => {
    const [en, de] = [renderSheet('en'), renderSheet('de')];
    for (const mark of ['class="sheet', 'class="cell"', 'class="strip ', '<li>', '<tr>', 'class="line"', '<circle']) assert.equal(en.split(mark).length, de.split(mark).length, mark);
    for (const [html, url] of [[en, 'worksheet'], [de, 'arbeitsblatt']]) {
        assert.ok(html.includes(`<link rel="canonical" href="https://satoshisgrid.com/${url}">`));
        assert.equal((html.match(/<script/g) || []).length, 1);
        assert.ok(!/undefined|NaN|\sstyle=|\son\w+=/.test(html));
        for (const [, id] of html.matchAll(/src="\/assets\/([\w-]+)\.webp"/g)) assert.ok(readFileSync(new URL(`../assets/${id}.webp`, import.meta.url)).length);
        for (const f of ['sitemap.xml', 'llms.txt']) assert.ok(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').includes(`https://satoshisgrid.com/${url}`), f);
    }
});

test('Der Druckknopf druckt', async () => {
    let press, printed = 0;
    globalThis.document = { getElementById: (id) => id === 'print' && { addEventListener: (_, f) => { press = f; } } };
    globalThis.window = { print: () => printed++ };
    await import('../js/print.js');
    press();
    assert.equal(printed, 1);
});
