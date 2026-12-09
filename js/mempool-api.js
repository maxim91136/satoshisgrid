/**
 * SATOSHIS GRID - mempool REST access (read only, public data).
 * Main source is mempool.space. If it does not answer, the same request goes to mempool.emzy.de,
 * a public instance of the same open-source software (same API, same data). Both are allowed by the CSP.
 */

export const HOSTS = ['mempool.space', 'mempool.emzy.de'];
const TIMEOUT_MS = 10000;
let current = 0;   // the host that answered last; tried first next time

/** Host to try first (also used for the live WebSocket). */
export function preferredHost() { return HOSTS[current]; }
/** Remember which host works (index into HOSTS). */
export function useHost(i) { current = ((i % HOSTS.length) + HOSTS.length) % HOSTS.length; }

async function once(host, path, json) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const response = await fetch(`https://${host}/api${path}`, { signal: controller.signal, cache: 'no-store' });
        let body = null;
        if (response.ok) {
            try { body = json ? await response.json() : await response.text(); } catch (e) { body = null; }
        }
        return { http: response.status, body };
    } catch (e) {
        return { http: 0, body: null };
    } finally {
        clearTimeout(timer);
    }
}

/**
 * GET https://<host>/api<path>, first on the preferred host, then on the other one if the first gave no answer
 * or a server error (404 is an answer: the other host would say the same).
 */
export async function request(path, { json = true } = {}) {
    let last = { http: 0, body: null };
    for (let k = 0; k < HOSTS.length; k++) {
        const i = (current + k) % HOSTS.length;
        last = await once(HOSTS[i], path, json);
        if (last.http && last.http < 500 && last.http !== 429) {
            if (last.http < 400) current = i;
            return last;
        }
    }
    return last;
}

/** JSON of a successful request, or null. */
export async function getJson(path) {
    const { http, body } = await request(path);
    return http >= 200 && http < 300 ? body : null;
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
