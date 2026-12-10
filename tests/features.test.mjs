// Aquarium-Modus, Ergebniskarte, Wochenstreifen und der Leitfaden für Eltern (offline, nur Node).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weekDots, dayKey } from '../js/logic.js';
import { drawResultCard, fit, CARD_W, CARD_H } from '../js/resultcard.js';
import { PAGES, renderPage } from '../scripts/build-pages.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('weekDots: sieben Tage, älteste zuerst, nur eigene Besuchstage', () => {
    const now = Date.parse('2026-12-10T12:00:00Z');
    const days = ['2026-12-04', '2026-12-08', '2026-12-10', '2026-11-01'];
    assert.deepEqual(weekDots(days, now), [true, false, false, false, true, false, true]);
    assert.deepEqual(weekDots([], now), Array(7).fill(false));
    assert.equal(dayKey(now), '2026-12-10');
});

// Eine Zeichenfläche, die nur mitschreibt, was gezeichnet wird
function fakeCtx() {
    const texts = [];
    const noop = () => {};
    return {
        texts,
        measureText: (s) => ({ width: String(s).length * 12 }),
        createLinearGradient: () => ({ addColorStop: noop }),
        fillText: (s) => texts.push(String(s)),
        fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop, fill: noop, arcTo: noop, closePath: noop
    };
}
const model = (duel) => ({
    site: 'SATOSHISGRID.COM', kicker: 'ROUND OVER', record: false, sub: 'Real block 980,000 was found.',
    stats: [{ label: 'Your block', value: '64 %', small: '210 payments' }, { label: 'POINTS', value: '81,000', small: 'sats in fees' }, { label: 'per minute', value: '9,700', small: 'BEST 12,000' }],
    duel, footer: 'Can you beat it?  satoshisgrid.com'
});

test('Ergebniskarte zeichnet die eigenen Zahlen, mit und ohne Duell', () => {
    const duel = { mineLabel: 'You', mineValue: 'Ø 12.1 sat/vB', theirLabel: 'Foundry USA', theirValue: 'Ø 14.6 sat/vB', mineRatio: 0.83, verdict: 'You were 83 % as good as the real miner.' };
    const c = fakeCtx();
    drawResultCard(c, model(duel));
    for (const must of ['64 %', '81,000', '9,700', 'Foundry USA', 'You were 83 % as good as the real miner.', 'SATOSHISGRID.COM']) assert.ok(c.texts.includes(must), must);
    const c2 = fakeCtx();
    drawResultCard(c2, model(null));
    assert.ok(c2.texts.includes('64 %') && !c2.texts.includes('Foundry USA'));
    assert.equal(CARD_W / CARD_H, 1200 / 630);
});

test('fit kürzt zu lange Namen, kurze bleiben', () => {
    const c = fakeCtx();
    assert.equal(fit(c, 'abc', 100), 'abc');
    const out = fit(c, 'A very long mining pool name indeed', 120);
    assert.ok(out.endsWith('…') && out.length * 12 <= 120 + 12);
});

test('Leitfaden: beide Seiten aktuell, Fragen sichtbar und in den Strukturdaten, nichts Externes eingebunden', () => {
    for (const l of Object.keys(PAGES)) {
        const html = read(PAGES[l].file);
        assert.equal(html, renderPage(l), `${PAGES[l].file} ist veraltet`);
        assert.ok(!/<script(?![^>]*ld\+json)/i.test(html), 'kein Skript');
        const ld = JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
        const faq = ld['@graph'].find((n) => n['@type'] === 'FAQPage');
        assert.equal(faq.mainEntity.length, PAGES[l].faq.length);
        for (const q of faq.mainEntity) {
            assert.ok(html.includes(`<dt>${q.name.replace(/&/g, '&amp;')}</dt>`), `Frage nicht sichtbar: ${q.name}`);
            assert.ok(html.includes(q.acceptedAnswer.text.replace(/&/g, '&amp;')), 'Antwort nicht sichtbar');
        }
        assert.ok(!/(src|href)="https?:\/\/(?!satoshisgrid\.com|dreierlabs\.com|github\.com)/.test(html), 'nur eigene Links');
    }
    const sitemap = read('sitemap.xml'), llms = read('llms.txt');
    for (const u of ['/parents', '/eltern']) { assert.ok(sitemap.includes(`https://satoshisgrid.com${u}`)); assert.ok(llms.includes(`https://satoshisgrid.com${u}`)); }
});

test('Startseite: Aquarium-Knopf, Austritt, Wochenstreifen, Links zum Leitfaden; Aquarium nutzt nur sessionStorage', () => {
    const html = read('index.html');
    for (const id of ['aquarium-start', 'aq-exit', 'home-week']) assert.ok(html.includes(`id="${id}"`), id);
    assert.ok(html.includes('href="/parents"') && html.includes('href="/eltern"'));
    const js = read('js/aquarium.js');
    assert.ok(!/localStorage|document\.cookie/.test(js), 'Aquarium-Modus speichert nichts außer dem Tab-Merker');
    assert.ok(/ride/i.test(read('js/main.js').match(/initAquarium\([\s\S]*?\}\);/)[0]), 'Aquarium nutzt die ruhige Fahrt');
});
