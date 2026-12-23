// Ersatzmodus: Ohne Verbindung zu mempool.space darf die Seite nichts erfinden.
// Der Test lässt jede Verbindung scheitern und prüft: keine Zahlen im HUD, keine Tiere, kein Walalarm,
// ein sichtbarer Hinweis, und es wird weiter neu verbunden (mit wachsender Pause).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Kleinste DOM-Attrappe, gerade genug für setOffline()
const attrs = new Set();
const nodes = new Map();
globalThis.document = {
    documentElement: { lang: 'de', toggleAttribute: (n, on) => (on ? attrs.add(n) : attrs.delete(n)) },
    getElementById: (id) => nodes.get(id) || null,
    createElement: () => ({ setAttribute() {}, remove() { nodes.delete(this.id); }, textContent: '' }),
    body: { appendChild: (el) => nodes.set(el.id, el) },
};
let sockets = 0;
const urls = [];
globalThis.WebSocket = class {
    static CLOSED = 3;
    constructor(url) { sockets++; urls.push(url); this.readyState = 0; setTimeout(() => this.onclose?.(), 10); }
    close() {}
};
globalThis.fetch = () => Promise.reject(new Error('offline'));

const { WebSocketManager } = await import('../js/websocket.js');

test('Ersatzmodus: keine erfundenen Werte, Hinweis sichtbar, Neuverbindung geht weiter', async () => {
    mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
    const hudCalls = [];
    const hud = new Proxy({}, { get: (_, k) => (...a) => hudCalls.push([k, ...a]) });
    const added = [];
    let whaleSounds = 0;
    const m = new WebSocketManager(
        { addTransaction: (t) => added.push(t) }, {}, hud,
        { playWhaleSound: () => whaleSounds++ }, {},
    );
    const log = console.log; const err = console.error; console.log = () => {}; console.error = () => {};
    try {
        m.connect();
        // Zehn Minuten ohne Netz durchspielen
        for (let i = 0; i < 6000; i++) { mock.timers.tick(100); await Promise.resolve(); }
        const shown = hudCalls.filter(([k, v]) => /^update/.test(k) && v != null && v !== false);
        assert.deepEqual(shown, [], 'HUD hat Werte bekommen: ' + JSON.stringify(shown.slice(0, 3)));
        assert.equal(added.length, 0, 'Tiere ohne echte Daten');
        assert.equal(whaleSounds, 0, 'Walalarm ohne echte Daten');
        assert.ok(attrs.has('data-offline'), 'HUD ist nicht als offline markiert');
        const bar = nodes.get('offline-bar');
        assert.ok(bar, 'kein Hinweis auf der Seite');
        assert.match(bar.textContent, /Keine Live-Verbindung zu den Bitcoin-Daten/);
        assert.ok(sockets >= 13, `nur ${sockets} Verbindungsversuche, Neuverbindung bricht ab`);
        assert.ok(sockets < 20, `${sockets} Versuche in 10 Minuten, die Pause wächst nicht`);
        assert.equal(m.demoMode, undefined);
        // Abwechselnd beide Quellen, die zweite schon beim zweiten Versuch
        assert.equal(urls[0], 'wss://mempool.space/api/v1/ws');
        assert.equal(urls[1], 'wss://mempool.emzy.de/api/v1/ws');
        assert.equal(urls[2], 'wss://mempool.space/api/v1/ws');
    } finally {
        m.disconnect();
        console.log = log; console.error = err;
        mock.timers.reset();
    }
    assert.ok(!nodes.has('offline-bar'), 'Hinweis bleibt nach dem Trennen stehen');
});
