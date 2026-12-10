// "Was ist neu": Daten, Atom-Feeds und Startseiten-Block müssen zusammenpassen (offline, nur Node).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadNews, renderFeed, renderBlock, applyBlock } from '../scripts/news.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const news = loadNews();

test('Einträge: Datum, Titel und ein Satz in beiden Sprachen, eindeutige Ids, nur eigene Links', () => {
    assert.ok(news.entries.length >= 5);
    const ids = new Set();
    for (const e of news.entries) {
        assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/);
        assert.ok(!ids.has(e.id), `doppelte Id ${e.id}`);
        ids.add(e.id);
        for (const l of ['en', 'de']) {
            assert.ok(e.title[l]?.trim(), `${e.id}: Titel ${l}`);
            assert.ok(e.text[l]?.trim(), `${e.id}: Satz ${l}`);
            assert.equal((e.text[l].match(/[.!?](\s|$)/g) || []).length, 1, `${e.id}: ${l} soll ein Satz sein`);
        }
        assert.ok(e.link.startsWith('https://satoshisgrid.com/'), `${e.id}: Link nicht auf der eigenen Seite`);
    }
});

test('Feeds: gültig gebaut, neueste zuerst, in Sprache', () => {
    for (const l of ['en', 'de']) {
        const xml = renderFeed(news, l);
        assert.match(xml, /^<\?xml version="1.0" encoding="utf-8"\?>\n<feed xmlns="http:\/\/www.w3.org\/2005\/Atom"/);
        assert.equal((xml.match(/<entry>/g) || []).length, (xml.match(/<\/entry>/g) || []).length);
        assert.ok(xml.includes(news.entries[0].title[l]));
        const upd = [...xml.matchAll(/<updated>([^<]+)<\/updated>/g)].map((m) => m[1]);
        assert.equal(upd[0], upd[1], 'Feed-Zeit = neuester Eintrag');
        assert.ok(!/<(script|style)/i.test(xml) && !/https?:\/\/(?!satoshisgrid\.com|www\.w3\.org)/.test(xml), 'nichts Externes im Feed');
    }
});

test('Startseite und Feeds sind auf dem Stand der Daten', () => {
    assert.equal(read('index.html'), applyBlock(read('index.html'), news));
    assert.equal(read('feed.xml'), renderFeed(news, 'en'));
    assert.equal(read('feed-de.xml'), renderFeed(news, 'de'));
});

test('Block: genau die letzten 5, Feed-Link, keine Skripte, keine fremden Adressen', () => {
    const block = renderBlock(news);
    assert.equal((block.match(/<li>/g) || []).length, 5);
    assert.ok(block.includes('href="/feed.xml"') && block.includes('href="/feed-de.xml"'));
    assert.ok(!/<script|on\w+=|https?:\/\//i.test(block));
    for (const e of news.entries.slice(0, 5)) assert.ok(block.includes(e.title.en) && block.includes(e.title.de));
    assert.ok(!block.includes(news.entries[5]?.title.en ?? '\u0000'));
});

test('JSON-LD in index.html und de.html ist gültiges JSON mit Seite, Anwendung und Herausgeber', () => {
    for (const f of ['index.html', 'de.html']) {
        const m = read(f).match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
        assert.ok(m, `${f}: kein JSON-LD`);
        const graph = JSON.parse(m[1])['@graph'];
        const types = graph.map((n) => n['@type']);
        assert.deepEqual(types, ['WebSite', 'WebApplication']);
        const app = graph[1];
        assert.equal(app.publisher['@id'], 'https://dreierlabs.com/#steve');
        assert.ok(!JSON.stringify(graph).includes('™'), 'kein ™ in den Strukturdaten');
        assert.equal(app.inLanguage, f === 'de.html' ? 'de' : 'en');
        assert.equal(app.url, f === 'de.html' ? 'https://satoshisgrid.com/de' : 'https://satoshisgrid.com/');
    }
});

test('llms.txt nennt die Seiten und beide Feeds', () => {
    const t = read('llms.txt');
    for (const u of ['https://satoshisgrid.com/de', 'https://satoshisgrid.com/feed.xml', 'https://satoshisgrid.com/feed-de.xml']) assert.ok(t.includes(u), u);
});
