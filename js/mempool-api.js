/**
 * SATOSHIS GRID - mempool.space REST access (read only, public data).
 * Only requests to https://mempool.space, which the CSP already allows.
 */

const BASE = 'https://mempool.space/api';
const TIMEOUT_MS = 10000;

async function request(path) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const response = await fetch(BASE + path, { signal: controller.signal, cache: 'no-store' });
        let body = null;
        if (response.ok) {
            try { body = await response.json(); } catch (e) { body = null; }
        }
        return { http: response.status, body };
    } catch (e) {
        return { http: 0, body: null };
    } finally {
        clearTimeout(timer);
    }
}

/** Status einer Transaktion: { http, body: { confirmed, block_height, ... } }. txid muss geprüft sein (64 Hex). */
export function getTxStatus(txid) {
    return request(`/tx/${encodeURIComponent(txid)}/status`);
}

/** Einzelheiten einer Transaktion (Gebühr, Größe, Ausgaben). */
export function getTx(txid) {
    return request(`/tx/${encodeURIComponent(txid)}`);
}

/** Aktuelle Blockhöhe als Zahl oder null. */
export async function getTipHeight() {
    const { http, body } = await request('/blocks/tip/height');
    return http === 200 && Number.isInteger(body) ? body : null;
}

/** Zeitstempel des letzten Blocks in Sekunden oder null. */
export async function getLastBlockTime() {
    const { http, body } = await request('/blocks');
    const ts = http === 200 && Array.isArray(body) && body[0] ? Number(body[0].timestamp) : NaN;
    return Number.isFinite(ts) ? ts : null;
}

/** Difficulty-Anpassung (remainingBlocks, estimatedRetargetDate, ...) oder null. */
export async function getDifficulty() {
    const { http, body } = await request('/v1/difficulty-adjustment');
    return http === 200 && body && typeof body === 'object' ? body : null;
}

/** Empfohlene Gebühren (fastestFee, ...) oder null. */
export async function getFees() {
    const { http, body } = await request('/v1/fees/recommended');
    return http === 200 && body && typeof body === 'object' ? body : null;
}

/** Anzahl Transaktionen im Mempool oder null. */
export async function getMempoolCount() {
    const { http, body } = await request('/mempool');
    return http === 200 && body && Number.isInteger(body.count) ? body.count : null;
}

/** BTC-Preis in USD oder null. */
export async function getPriceUsd() {
    const { http, body } = await request('/v1/prices');
    return http === 200 && body && Number.isFinite(body.USD) ? body.USD : null;
}
