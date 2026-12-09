// Zweite Datenquelle: Antwortet mempool.space nicht, geht dieselbe Anfrage an mempool.emzy.de.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const calls = [];
let down = new Set();
globalThis.fetch = async (url) => {
    calls.push(url);
    const host = new URL(url).host;
    if (down.has(host)) throw new Error('offline');
    return { ok: true, status: 200, json: async () => ({ host }) };
};
const api = await import('../js/mempool-api.js');

test('Ersatzquelle: erst mempool.space, bei Ausfall mempool.emzy.de, dann dort bleiben', async () => {
    assert.deepEqual(api.HOSTS, ['mempool.space', 'mempool.emzy.de']);
    assert.deepEqual(await api.getJson('/mempool'), { host: 'mempool.space' });
    down = new Set(['mempool.space']);
    calls.length = 0;
    assert.deepEqual(await api.getJson('/mempool'), { host: 'mempool.emzy.de' });
    assert.deepEqual(calls, ['https://mempool.space/api/mempool', 'https://mempool.emzy.de/api/mempool']);
    assert.equal(api.preferredHost(), 'mempool.emzy.de');
    down = new Set(['mempool.space', 'mempool.emzy.de']);
    assert.equal(await api.getJson('/mempool'), null);
    down = new Set();
});
