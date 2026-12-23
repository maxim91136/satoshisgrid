// Als App auf dem Home-Bildschirm: nach einer Pause prüft die Seite auf eine neue Fassung.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const stelle = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
let marke = '"a"', anfragen = 0, geladen = 0, jetzt = 1000, hoerer;
stelle('window', { navigator: { standalone: true }, matchMedia: () => ({ matches: true }) });
stelle('location', { pathname: '/', reload: () => { geladen++; } });
stelle('document', { hidden: false, addEventListener: (_, f) => { hoerer = f; } });
stelle('fetch', async (u, o) => { anfragen++; assert.equal(u, '/'); assert.equal(o.method, 'HEAD'); if (!marke) throw new Error('offline'); return { ok: true, headers: { get: (k) => (k === 'etag' ? marke : null) } }; });
Date.now = () => jetzt;
await import('../js/frisch.js');
const ruhe = () => new Promise((r) => setImmediate(r));
const pause = async (ms) => { document.hidden = true; hoerer(); jetzt += ms; document.hidden = false; hoerer(); await ruhe(); };

test('kurze Pause: keine Anfrage; lange Pause: nur bei neuer Fassung neu laden', async () => {
  await ruhe(); assert.equal(anfragen, 1);
  await pause(5000); assert.equal(anfragen, 1);
  await pause(60000); assert.equal(anfragen, 2); assert.equal(geladen, 0);
  marke = null; await pause(60000); assert.equal(geladen, 0, 'offline: nichts tun');
  marke = '"b"'; await pause(60000); assert.equal(geladen, 1);
});
