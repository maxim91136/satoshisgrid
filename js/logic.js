/**
 * SATOSHIS GRID - Pure logic
 * Calculations and formatting without DOM, WebGL or network access.
 * Kept separate so they can be tested with `npm test` (node --test).
 */

export const SATS_PER_BTC = 100000000;

// Halving schedule constant: block 1,050,000 (5th halving)
export const NEXT_HALVING_BLOCK = 1050000;

// Transaction size thresholds (in BTC)
export const THRESHOLDS = {
    SMALL: 0.1,      // < 0.1 BTC = Light Cycle
    MEDIUM: 10,      // 0.1 - 10 BTC = Armored Transport
    WHALE: 10,       // 10 - 50 BTC = Small Recognizer (Whale)
    MEGA_WHALE: 50,  // 50 - 500 BTC = Large Recognizer (Mega Whale)
    LEVIATHAN: 500   // > 500 BTC = Large Recognizer + Maximum Effects
};

/** Format large numbers (1.5K, 2.00M, ...). */
export function formatNumber(num) {
    if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toString();
}

/** Halving countdown: remaining blocks, label key and colour ('' = default). */
export function halvingStatus(currentBlock, nextHalving = NEXT_HALVING_BLOCK) {
    const blocksRemaining = nextHalving - currentBlock;
    if (blocksRemaining <= 0) {
        return { blocksRemaining, halved: true, color: '#f7931a' };
    }
    let color = '';
    if (blocksRemaining < 1000) {
        color = '#f7931a';
    } else if (blocksRemaining < 10000) {
        color = '#ffff00';
    }
    return { blocksRemaining, halved: false, color };
}

/** Difficulty adjustment: display text (epoch progress and expected change); colour is always neutral. */
export function difficultyDisplay(data) {
    const progress = data.progressPercent || 0;
    const change = data.difficultyChange || 0;
    const changeSign = change >= 0 ? '+' : '';
    const text = `${progress.toFixed(1)}% (${changeSign}${change.toFixed(1)}%)`;
    // A falling difficulty is no alarm: always neutral
    return { text, color: '' };
}

/** Hash rate in H/s to EH/s string without unit. */
export function hashRateEhps(hashrate) {
    return (hashrate / 1e18).toFixed(0);
}

/** Estimated chain size in GB (786.7 GB @ block 930,777 => 0.000845 GB/block). */
export function chainSizeGB(blockHeight) {
    return (blockHeight * 0.000845).toFixed(1);
}

/** Colour for a fee rate in sat/vB. */
export function feeRateColor(feeRate) {
    if (feeRate < 10) return '#00ff88';  // cheap
    if (feeRate < 50) return '#ffff00';  // normal
    if (feeRate < 100) return '#ff8800'; // elevated
    return '#ff4444';                    // expensive
}

/**
 * Mempool congestion level (0 = clear ... 4 = full). With a fee rate (sat/vB) the fee decides, because
 * that is what users feel; without one the tx count does. Many cheap txs are not congestion.
 */
export function congestionLevel(txCount, feeRate = null) {
    if (Number.isFinite(feeRate) && feeRate > 0) {
        if (feeRate < 3) return { level: 0, label: 'Mempool: quiet', color: '#00ff88' };
        if (feeRate < 10) return { level: 1, label: 'Mempool: normal', color: '#00ffff' };
        if (feeRate < 30) return { level: 2, label: 'Mempool: busy', color: '#ffff00' };
        if (feeRate < 80) return { level: 3, label: 'Mempool: crowded', color: '#ff8800' };
        return { level: 4, label: 'Mempool: jammed', color: '#ff4444' };
    }
    if (txCount < 10000) return { level: 0, label: 'Mempool: quiet', color: '#00ff88' };
    if (txCount < 50000) return { level: 1, label: 'Mempool: normal', color: '#00ffff' };
    if (txCount < 100000) return { level: 2, label: 'Mempool: busy', color: '#ffff00' };
    if (txCount < 150000) return { level: 3, label: 'Mempool: crowded', color: '#ff8800' };
    return { level: 4, label: 'Mempool: jammed', color: '#ff4444' };
}

/** Lightning capacity (sats) as "N" BTC, rounded, en-US grouping. */
export function lightningBtc(capacitySats) {
    return (capacitySats / SATS_PER_BTC).toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    });
}

/** Transaction value in sats: explicit value, otherwise the sum of the outputs. */
export function txValueSats(tx) {
    if (typeof tx.value === 'number' && Number.isFinite(tx.value)) return tx.value;
    return tx.vout ? tx.vout.reduce((sum, out) => sum + (out?.value || 0), 0) : 0;
}

/** Fee rate in sat/vB (never NaN, falls back to 10). */
export function txFeeRate(tx) {
    const vsize = Number(tx.vsize);
    const fee = Number(tx.fee);
    let feeRate = Number(tx.rate);
    if (!Number.isFinite(feeRate)) feeRate = Number(tx.feePerVsize);
    if (!Number.isFinite(feeRate) && Number.isFinite(fee) && Number.isFinite(vsize) && vsize > 0) {
        feeRate = Math.round(fee / vsize);
    }
    if (!Number.isFinite(feeRate) || feeRate <= 0) {
        feeRate = 10;
    }
    return feeRate;
}

/** Normalised transaction record as used by the visualisation. */
export function buildTxData(tx, now = Date.now()) {
    const vsize = Number(tx.vsize);
    const fee = Number(tx.fee);
    return {
        txid: tx.txid,
        value: txValueSats(tx),
        feeRate: txFeeRate(tx),
        fee: Number.isFinite(fee) ? fee : tx.fee,
        vsize: Number.isFinite(vsize) ? vsize : tx.vsize,
        timestamp: now
    };
}

/** Whale tier: null = none, 0 = whale (10 BTC), 1 = mega (50 BTC), 2 = leviathan (500 BTC). */
export function whaleTier(valueSats) {
    const btcValue = valueSats / SATS_PER_BTC;
    if (btcValue < THRESHOLDS.WHALE) return null;
    if (btcValue >= THRESHOLDS.LEVIATHAN) return 2;
    if (btcValue >= THRESHOLDS.MEGA_WHALE) return 1;
    return 0;
}

/** Visual type of a transaction by value in sats. */
export function txType(valueSats) {
    const btcValue = valueSats / SATS_PER_BTC;
    if (btcValue < THRESHOLDS.SMALL) return 'lightCycle';
    if (btcValue < THRESHOLDS.MEDIUM) return 'armoredTransport';
    if (btcValue < THRESHOLDS.MEGA_WHALE) return 'recognizerSmall';
    return 'recognizerLarge';
}

/** Travel speed: higher fee rate = faster, capped at 5x. */
export function txSpeed(feeRate) {
    const baseFee = feeRate || 10;
    const feeMultiplier = Math.min(baseFee / 10, 5);
    return 20 + (feeMultiplier * 10);
}

/** Height above the grid per transaction type. */
export function yPositionForType(type) {
    switch (type) {
        case 'lightCycle': return 0.5;
        case 'armoredTransport': return 1;
        case 'recognizerSmall': return 8;
        case 'recognizerLarge': return 15;
        default: return 1;
    }
}

/** Wait before reconnect attempt n (1, 2, 3 …): 2 s, 4 s, 8 s … at most 60 s. Never gives up. */
export function reconnectDelayMs(attempt, base = 2000, max = 60000) {
    const n = Math.max(1, Math.floor(attempt) || 1);
    return Math.min(max, base * 2 ** (n - 1));
}

/** "4 min" / "4 Min." since the last live message, or '' under a minute or without one. */
export function staleMinutes(lastLiveAt, now = Date.now()) {
    if (!lastLiveAt) return 0;
    return Math.max(0, Math.floor((now - lastLiveAt) / 60000));
}

// ---------- Home-Bildschirm-App: neue Fassung beim Zurückkehren ----------
export const REVISIT_MIN_MS = 30000;

/** True nur in der installierten Home-Bildschirm-App (iOS navigator.standalone oder display-mode: standalone). */
export function isStandalone(nav, matchMedia) {
    if (nav && nav.standalone === true) return true;
    try {
        return !!(matchMedia && matchMedia('(display-mode: standalone)').matches);
    } catch (e) {
        return false;
    }
}

/** Soll beim Zurückkehren nach der Abwesenheit geprüft werden? */
export function shouldRecheck(hiddenAt, now, minMs = REVISIT_MIN_MS) {
    return !!hiddenAt && now - hiddenAt >= minMs;
}

/** Neue Fassung, wenn beide Kennungen da sind und sich unterscheiden. */
export function isNewVersion(oldTag, newTag) {
    return !!oldTag && !!newTag && oldTag !== newTag;
}

// ---------- Meine Transaktion verfolgen ----------

/** Gültige TXID (64 Hex-Zeichen) in Kleinschreibung, sonst null. */
export function normalizeTxid(text) {
    const t = String(text ?? '').trim();
    return /^[0-9a-fA-F]{64}$/.test(t) ? t.toLowerCase() : null;
}

/** TXID aus Eingabe: reine TXID, mempool.space-Adresse (…/tx/<txid>) oder `#tx=<txid>`. */
export function parseTxInput(text) {
    const t = String(text ?? '').trim();
    const direct = normalizeTxid(t);
    if (direct) return direct;
    const m = t.match(/(?:\/tx\/|[#?&]tx=)([0-9a-fA-F]{64})(?![0-9a-fA-F])/);
    return m ? m[1].toLowerCase() : null;
}

/** Zustand einer verfolgten Transaktion aus der API-Antwort. http = Statuscode oder 0 (Netzfehler). */
export function trackState({ http, status, tipHeight } = {}) {
    if (http === 404) return { state: 'unknown', confirmations: 0 };
    if (!http || http >= 400 || !status) return { state: 'error', confirmations: 0 };
    if (!status.confirmed) return { state: 'pending', confirmations: 0 };
    const h = Number(status.block_height);
    const tip = Number(tipHeight);
    const confirmations = Number.isFinite(h) && Number.isFinite(tip) && tip >= h ? tip - h + 1 : 1;
    return { state: 'confirmed', confirmations };
}

/** Kurztext für den Zustand (englisch, wie die Oberfläche). */
export function trackText({ state, confirmations }) {
    switch (state) {
        case 'pending': return 'IN MEMPOOL: waiting for the next block';
        case 'confirmed': return confirmations === 1 ? 'CONFIRMED: 1 confirmation' : `CONFIRMED: ${confirmations} confirmations`;
        case 'unknown': return 'NOT FOUND: unknown or not broadcast yet';
        default: return 'NO CONNECTION: retrying';
    }
}

// ---------- Ereigniskalender ----------

export const HALVING_INTERVAL = 210000;
export const ROUND_BLOCK_STEP = 10000;
export const MINUTES_PER_BLOCK = 10;

/** Nächster Rundenblock über der aktuellen Höhe (Vielfaches von step). */
export function nextRoundBlock(height, step = ROUND_BLOCK_STEP) {
    return (Math.floor(height / step) + 1) * step;
}

/** Geschätztes Datum (ms) für noch ausstehende Blöcke, 10 Minuten je Block. */
export function estimateDate(blocksRemaining, now = Date.now(), minutesPerBlock = MINUTES_PER_BLOCK) {
    return now + Math.max(0, blocksRemaining) * minutesPerBlock * 60000;
}

/** Besonderer Block: Halving (Vielfaches von 210.000), Rundenblock (Vielfaches von 10.000) oder keiner. */
export function specialBlock(height) {
    if (!Number.isInteger(height) || height <= 0) return null;
    if (height % HALVING_INTERVAL === 0) return 'halving';
    if (height % ROUND_BLOCK_STEP === 0) return 'round';
    return null;
}

/**
 * Nächste Ereignisse, nach Datum sortiert. difficulty = Antwort von /api/v1/difficulty-adjustment (optional).
 * Gibt je Ereignis { id, label, blocks, date } zurück; date in ms.
 */
export function buildEvents({ height, now = Date.now(), difficulty = null } = {}) {
    if (!Number.isInteger(height) || height <= 0) return [];
    const events = [];
    if (difficulty && Number.isFinite(difficulty.remainingBlocks) && difficulty.remainingBlocks >= 0) {
        const date = Number.isFinite(difficulty.estimatedRetargetDate)
            ? difficulty.estimatedRetargetDate
            : estimateDate(difficulty.remainingBlocks, now);
        events.push({ id: 'difficulty', label: 'Difficulty adjustment', blocks: difficulty.remainingBlocks, date });
    }
    const round = nextRoundBlock(height);
    if (round % HALVING_INTERVAL !== 0) {
        events.push({ id: 'round', label: `Block ${round.toLocaleString('en-US')}`, blocks: round - height, date: estimateDate(round - height, now) });
    }
    const halvingBlock = (Math.floor(height / HALVING_INTERVAL) + 1) * HALVING_INTERVAL;
    events.push({ id: 'halving', label: 'Halving', blocks: halvingBlock - height, date: estimateDate(halvingBlock - height, now) });
    return events.sort((a, b) => a.date - b.date);
}

/**
 * Whale hours (UTC): peak 16-17, extended 13-17, low-fee window 0-6. A rule of thumb, not measured.
 * state: 'peak' | 'extended' | 'waiting'; untilMs = time until the next extended window starts.
 */
export function whaleWatch(now = Date.now()) {
    const d = new Date(now);
    const hour = d.getUTCHours() + d.getUTCMinutes() / 60;
    const lowFee = hour < 6;
    if (hour >= 16 && hour < 17) return { state: 'peak', untilMs: 0, lowFee };
    if (hour >= 13 && hour < 17) return { state: 'extended', untilMs: 0, lowFee };
    const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + (hour >= 17 ? 1 : 0), 13);
    return { state: 'waiting', untilMs: next - now, lowFee };
}

/** "in 3 h 20 min", "in 5 days", "in 2.1 years" aus einer Zeitspanne in ms. */
export function formatCountdown(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return 'now';
    const min = Math.round(ms / 60000);
    if (min < 60) return `in ${Math.max(1, min)} min`;
    const h = Math.floor(min / 60);
    if (h < 48) return `in ${h} h ${min % 60} min`;
    const d = Math.round(ms / 86400000);
    if (d < 365) return `in ${d} days`;
    return `in ${(ms / (365.25 * 86400000)).toFixed(1)} years`;
}

// ---------- Walfänger-Logbuch ----------

export const LOG_VERSION = 1;
export const MAX_LOG_DAYS = 400;

export function emptyLog() {
    return { v: LOG_VERSION, firstSeen: null, days: [], blocks: 0, whales: [0, 0, 0], biggest: null, tracked: 0, trackedConfirmed: 0, roundBlocks: 0, fullBlocks: 0, delivered: 0, dodged: 0, book: 0 };
}

const isCount = (n) => Number.isInteger(n) && n >= 0 && n < 1e9;
const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Prüft ein aus dem Speicher gelesenes Objekt und gibt ein gültiges Logbuch zurück (sonst ein leeres). */
export function sanitizeLog(raw) {
    const log = emptyLog();
    if (!raw || typeof raw !== 'object' || raw.v !== LOG_VERSION) return log;
    if (isDay(raw.firstSeen)) log.firstSeen = raw.firstSeen;
    if (Array.isArray(raw.days)) log.days = [...new Set(raw.days.filter(isDay))].sort().slice(-MAX_LOG_DAYS);
    for (const k of ['blocks', 'tracked', 'trackedConfirmed', 'roundBlocks', 'fullBlocks', 'delivered', 'dodged', 'book']) if (isCount(raw[k])) log[k] = raw[k];
    if (Array.isArray(raw.whales) && raw.whales.length === 3 && raw.whales.every(isCount)) log.whales = [...raw.whales];
    if (raw.biggest && Number.isFinite(raw.biggest.sats) && raw.biggest.sats > 0 && typeof raw.biggest.txid === 'string' && /^[0-9a-f]{64}$/.test(raw.biggest.txid)) {
        log.biggest = { sats: raw.biggest.sats, txid: raw.biggest.txid };
    }
    return log;
}

/** Tag als YYYY-MM-DD (UTC). */
export function dayKey(ms) {
    return new Date(ms).toISOString().slice(0, 10);
}

/** Zusammenhängende Tage bis zum letzten Eintrag. */
export function streakDays(days) {
    if (!days.length) return 0;
    let streak = 1;
    for (let i = days.length - 1; i > 0; i--) {
        const gap = (Date.parse(days[i]) - Date.parse(days[i - 1])) / 86400000;
        if (gap !== 1) break;
        streak++;
    }
    return streak;
}

/** Die letzten sieben Tage (älteste zuerst): war der Besucher an diesem Tag da? Nur aus dem eigenen Logbuch. */
export function weekDots(days, now = Date.now()) {
    const seen = new Set(days);
    const out = [];
    for (let i = 6; i >= 0; i--) out.push(seen.has(dayKey(now - i * 86400000)));
    return out;
}

export function logVisit(log, now = Date.now()) {
    const day = dayKey(now);
    const next = { ...log, days: log.days.slice(), whales: log.whales.slice() };
    if (!next.firstSeen) next.firstSeen = day;
    if (!next.days.includes(day)) next.days = [...next.days, day].sort().slice(-MAX_LOG_DAYS);
    return next;
}

export function logBlock(log, height) {
    const next = { ...log, whales: log.whales.slice(), blocks: log.blocks + 1 };
    if (specialBlock(height)) next.roundBlocks += 1;
    return next;
}

/** tier 0..2, valueSats in Satoshi. */
export function logWhale(log, tier, valueSats, txid) {
    const next = { ...log, whales: log.whales.slice() };
    if (tier === 0 || tier === 1 || tier === 2) next.whales[tier] += 1;
    if (Number.isFinite(valueSats) && valueSats > 0 && normalizeTxid(txid) && (!log.biggest || valueSats > log.biggest.sats)) {
        next.biggest = { sats: valueSats, txid: normalizeTxid(txid) };
    }
    return next;
}

export function logTracked(log, confirmed) {
    return { ...log, whales: log.whales.slice(), tracked: log.tracked + (confirmed ? 0 : 1), trackedConfirmed: log.trackedConfirmed + (confirmed ? 1 : 0) };
}

/** Game counters (WILD and the animal book): add what happened, nothing else changes. */
export function logGame(log, { full = 0, delivered = 0, dodged = 0, book = 0 } = {}) {
    const add = (a, b) => Math.min(1e9 - 1, (a || 0) + Math.max(0, Math.round(b) || 0));
    return { ...log, whales: log.whales.slice(), fullBlocks: add(log.fullBlocks, full), delivered: add(log.delivered, delivered), dodged: add(log.dodged, dodged), book: Math.max(log.book || 0, book ? 1 : 0) };
}

export const ACHIEVEMENTS = [
    { id: 'block-witness', label: 'Block Witness', desc: 'See a new block arrive live', test: (l) => l.blocks >= 1 },
    { id: 'block-ten', label: 'Block Regular', desc: 'See 10 new blocks live', test: (l) => l.blocks >= 10 },
    { id: 'whale-first', label: 'First Whale', desc: 'Spot a whale (10 BTC or more)', test: (l) => l.whales[0] + l.whales[1] + l.whales[2] >= 1 },
    { id: 'whale-mega', label: 'Sperm Whale', desc: 'Spot a sperm whale (50 BTC or more)', test: (l) => l.whales[1] + l.whales[2] >= 1 },
    { id: 'whale-leviathan', label: 'Megalodon', desc: 'Spot a megalodon (500 BTC or more)', test: (l) => l.whales[2] >= 1 },
    { id: 'whale-25', label: 'Whale Watcher', desc: 'Spot 25 whales', test: (l) => l.whales[0] + l.whales[1] + l.whales[2] >= 25 },
    { id: 'tracker', label: 'My Payment', desc: 'Follow your own payment until it is confirmed', test: (l) => l.trackedConfirmed >= 1 },
    { id: 'round-block', label: 'Round Number', desc: 'Be there when the block number ends in 0000', test: (l) => l.roundBlocks >= 1 },
    { id: 'streak-3', label: 'Three Days', desc: 'Visit on 3 days in a row', test: (l) => streakDays(l.days) >= 3 },
    { id: 'streak-7', label: 'Seven Days', desc: 'Visit on 7 days in a row', test: (l) => streakDays(l.days) >= 7 },
    { id: 'game-full', label: 'Full Block', desc: 'WILD: fill a whole block', test: (l) => (l.fullBlocks || 0) >= 1 },
    { id: 'game-1000', label: 'Thousand Payments', desc: 'WILD: deliver 1,000 payments into blocks', test: (l) => (l.delivered || 0) >= 1000 },
    { id: 'game-dodge', label: 'Megalodon Dodged', desc: 'WILD: let a megalodon pass without touching it', test: (l) => (l.dodged || 0) >= 1 },
    { id: 'book-full', label: 'Animal Book Complete', desc: 'Find every entry in the animal book', test: (l) => (l.book || 0) >= 1 }
];

// ---------- Which animal is which payment ----------

/**
 * Every animal that swims through the grid is a real payment (the residents simply live here). The bigger the payment, the bigger the animal:
 * below 0.1 BTC a little fish, 0.1 to 10 BTC the sea animals below (one band each), from 10 BTC the whales.
 * Bands in BTC: [from, to). A payment in a band whose animal is already swimming becomes a big fish instead.
 */
export const SPECIES_BANDS = [
    ['puffer', 0.1, 0.15], ['anglerfish', 0.15, 0.2], ['seal', 0.2, 0.3], ['dolphin', 0.3, 0.4],
    ['turtle', 0.4, 0.6], ['octopus', 0.6, 0.8], ['swordfish', 0.8, 1], ['hammerhead', 1, 1.5],
    ['thresher', 1.5, 2], ['narwhal', 2, 3], ['squid', 3, 4.5], ['orca', 4.5, 7], ['whaleshark', 7, 10]
];

/** The sea animal for a payment of this many sats, or null (little fish, whales). */
export function speciesFor(valueSats) {
    const btc = Number(valueSats) / SATS_PER_BTC;
    const b = SPECIES_BANDS.find(([, lo, hi]) => btc >= lo && btc < hi);
    return b ? b[0] : null;
}

/** The payment range an animal stands for, in BTC: [from, to] (to = null: no upper end), or null for residents. */
export function bandOf(id) {
    const b = SPECIES_BANDS.find(([n]) => n === id);
    if (b) return [b[1], b[2]];
    return { 'fish-small': [0, THRESHOLDS.SMALL], 'fish-medium': [THRESHOLDS.SMALL, THRESHOLDS.WHALE],
        humpback: [THRESHOLDS.WHALE, THRESHOLDS.MEGA_WHALE], sperm: [THRESHOLDS.MEGA_WHALE, THRESHOLDS.LEVIATHAN], megalodon: [THRESHOLDS.LEVIATHAN, null] }[id] || null;
}

/** How many jellyfish show, from the waiting room's load (0 quiet .. 4 crowded) and how many there are. */
export function jelliesFor(level, total) {
    const l = Math.max(0, Math.min(4, Number(level) || 0));
    return Math.max(1, Math.min(total, Math.round(total * (0.25 + l * 0.1875))));
}

// ---------- WILD: the block as a miner fills it ----------

/** A game block holds this many vB. A real block holds 1,000,000; the game block is small enough to fill in a few minutes. */
export const GAME_BLOCK_VB = 30000;

/** One fish as the miner sees it: size in vB and fee in sats (fee rate times size when the fee is unknown). */
export function fishCargo(data) {
    const vsize = Number.isFinite(Number(data?.vsize)) && Number(data.vsize) > 0 ? Math.round(Number(data.vsize)) : 200;
    const rate = Number.isFinite(Number(data?.feeRate)) && Number(data.feeRate) > 0 ? Number(data.feeRate) : 1;
    const fee = Number.isFinite(Number(data?.fee)) && Number(data.fee) > 0 ? Math.round(Number(data.fee)) : Math.round(rate * vsize);
    return { vsize, fee };
}

/**
 * Puts fish into the block like a miner: while there is room, everything goes in. When it is full, the payments
 * that pay the most per vB stay and the cheapest ones fall out. Returns the new block and how many fell out.
 */
export function packBlock(block, fish, cap = GAME_BLOCK_VB) {
    let items = [...(block?.items || []), ...fish];
    let vb = items.reduce((s, f) => s + f.vsize, 0);
    let dropped = 0;
    if (vb > cap) {
        items.sort((a, b) => b.fee / b.vsize - a.fee / a.vsize);
        const keep = [];
        vb = 0;
        for (const f of items) { if (vb + f.vsize <= cap) { keep.push(f); vb += f.vsize; } else dropped++; }
        items = keep;
    }
    return { block: { items, vb, fees: items.reduce((s, f) => s + f.fee, 0) }, dropped };
}

/** Fees per minute of block time: fair across short and long blocks (very short blocks count as 90 s). */
export function feesPerMinute(fees, seconds) {
    return Math.round(fees / (Math.max(90, seconds) / 60));
}

/** The sea gets wilder as the block nears: obstacle gaps shrink from full length to 55 % at ten minutes. */
export function wildness(progress) {
    return 1 - 0.45 * Math.min(1, Math.max(0, progress || 0));
}

/** Ids der Erfolge, die zwischen before und after neu hinzugekommen sind. */
export function newAchievements(before, after) {
    return ACHIEVEMENTS.filter((a) => !a.test(before) && a.test(after)).map((a) => a.id);
}

export function unlockedAchievements(log) {
    return ACHIEVEMENTS.filter((a) => a.test(log)).map((a) => a.id);
}

// ---------- Bitcoin clock ----------

export const BLOCK_TARGET_MS = 600000;

/** Progress toward the next block: 0 right after a block, 1 after 10 minutes, capped at 1.5. 0 if unknown. */
export function blockProgress(lastBlockAt, now) {
    if (!Number.isFinite(lastBlockAt) || lastBlockAt === null) return 0;
    return Math.min(1.5, Math.max(0, (now - lastBlockAt) / BLOCK_TARGET_MS));
}

/** Slow breath between 0 and 1, one full breath per minute (ten per block). */
export function breath(now) {
    return 0.5 - 0.5 * Math.cos((now / 60000) * Math.PI * 2);
}

/** "just now", "4 min ago", "1 h 12 min ago" for the time since the last block. */
export function sinceText(lastBlockAt, now) {
    if (!Number.isFinite(lastBlockAt)) return '---';
    const min = Math.floor(Math.max(0, now - lastBlockAt) / 60000);
    if (min < 1) return 'just now';
    if (min < 60) return `${min} min ago`;
    return `${Math.floor(min / 60)} h ${min % 60} min ago`;
}

// ---------- HUD in plain words: a short form for phones, a longer one for big screens ----------

const MONTHS = {
    de: ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
const dec = (n, d, lang) => { const s = Number(n).toFixed(d); return lang === 'de' ? s.replace('.', ',') : s; };
const int = (n, lang) => Number(Math.round(n)).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');

/** A time span in ms as { s: '≈16 Mon.', l: '≈ 16 Monate' } (months from 60 days, days from 2 days, else hours). */
export function spanText(ms, lang = 'en') {
    const de = lang === 'de', days = Math.max(0, ms) / 86400000;
    if (days >= 60) { const m = Math.round(days / 30.44); return de ? { s: `≈${m} Mon.`, l: `≈ ${m} Monate` } : { s: `≈${m} mo`, l: `≈ ${m} months` }; }
    if (days >= 2) { const d = Math.round(days); return de ? { s: `≈${d} T.`, l: `≈ ${d} Tage` } : { s: `≈${d} d`, l: `≈ ${d} days` }; }
    const h = Math.max(1, Math.round(days * 24));
    return de ? { s: `≈${h} Std.`, l: `≈ ${h} Std.` } : { s: `≈${h} h`, l: `≈ ${h} h` };
}

/** A date for people: '28. Dez. 2026' / '28 Dec 2026' (UTC). Takes ms or 'YYYY-MM-DD'. */
export function dateText(day, lang = 'en') {
    const d = new Date(day), mon = MONTHS[lang === 'de' ? 'de' : 'en'][d.getUTCMonth()];
    if (!mon) return '—';
    return `${d.getUTCDate()}${lang === 'de' ? '.' : ''} ${mon} ${d.getUTCFullYear()}`;
}

/** Next halving in blocks, as its card tells it: short '70.564 Blöcke', long '70.564 Blöcke · Apr. 2028' (10 minutes per block). */
export function halvingText(blocksRemaining, lang = 'en', now = Date.now()) {
    const ms = blocksRemaining * MINUTES_PER_BLOCK * 60000;
    const blocks = `${int(blocksRemaining, lang)} ${lang === 'de' ? (blocksRemaining === 1 ? 'Block' : 'Blöcke') : (blocksRemaining === 1 ? 'block' : 'blocks')}`;
    const d = new Date(now + ms), mon = MONTHS[lang === 'de' ? 'de' : 'en'][d.getUTCMonth()];
    const when = ms / 86400000 >= 60 ? `${mon} ${d.getUTCFullYear()}` : lang === 'de' ? `${d.getUTCDate()}. ${mon}` : `${mon} ${d.getUTCDate()}`;
    return { s: blocks, l: `${blocks} · ${when}` };
}

/** Next difficulty change: short '−6,0 % · 3 T.', long '−6,0 % in ≈ 3 Tagen'. */
export function difficultyText(data, lang = 'en', now = Date.now()) {
    const change = Number(data?.difficultyChange) || 0;
    const sign = change > 0 ? '+' : change < 0 ? '−' : '±';
    const pct = `${sign}${dec(Math.abs(change), 1, lang)}${lang === 'de' ? ' %' : '%'}`;
    let ms = Number(data?.remainingTime);
    if (!Number.isFinite(ms) || ms <= 0) ms = Number(data?.estimatedRetargetDate) - now;
    if (!Number.isFinite(ms) || ms <= 0) ms = (Number(data?.remainingBlocks) || 0) * MINUTES_PER_BLOCK * 60000;
    const span = spanText(ms, lang);
    const long = lang === 'de' ? span.l.replace(/ Tage$/, ' Tagen').replace(/ Monate$/, ' Monaten') : span.l;
    return { s: `${pct} · ${span.s.replace('≈', '')}`, l: `${pct} in ${long}` };
}

/** What a typical payment (about 140 vB) costs at this fee rate, in dollars: '0,02 $' / '$0.02', or null without a price. */
export function paymentCostText(feeRate, priceUsd, lang = 'en', vbytes = 140) {
    if (!(feeRate > 0) || !(priceUsd > 0)) return null;
    const usd = feeRate * vbytes / SATS_PER_BTC * priceUsd;
    const v = usd < 0.01 ? (lang === 'de' ? '< 0,01' : '< 0.01') : dec(usd, usd < 100 ? 2 : 0, lang);
    return lang === 'de' ? `${v} $` : (usd < 0.01 ? '< $0.01' : `$${v}`);
}

/** A big dollar amount: '186 Mio. $' / '$186M', '1,2 Mrd. $' / '$1.2B'. */
export function bigUsdText(usd, lang = 'en') {
    if (!(usd > 0)) return null;
    const de = lang === 'de';
    if (usd >= 1e9) return de ? `${dec(usd / 1e9, 1, lang)} Mrd. $` : `$${dec(usd / 1e9, 1, lang)}B`;
    if (usd >= 1e6) return de ? `${int(usd / 1e6, lang)} Mio. $` : `$${int(usd / 1e6, lang)}M`;
    return de ? `${int(usd, lang)} $` : `$${int(usd, lang)}`;
}

// ---------- The manta grows: one shared friend for both rides ----------

/** Growth stages: how much food (eaten fish in CALM, delivered fish in WILD) each needs, and the manta's size. */
export const MANTA_STAGES = [
    { food: 0, size: 0.62, de: 'Baby-Manta', en: 'Baby manta' },
    { food: 25, size: 0.74, de: 'Kleiner Manta', en: 'Little manta' },
    { food: 100, size: 0.86, de: 'Junger Manta', en: 'Young manta' },
    { food: 300, size: 1.0, de: 'Großer Manta', en: 'Big manta' },
    { food: 800, size: 1.1, de: 'Riesenmanta', en: 'Giant manta' },
    { food: 2000, size: 1.18, de: 'Legendärer Manta', en: 'Legendary manta', glow: true },
];

/** Where the manta stands: { i, stage, next (or null), into (0..1 towards the next stage) }. */
export function mantaStage(food) {
    const f = Math.max(0, Number(food) || 0);
    let i = 0;
    while (i + 1 < MANTA_STAGES.length && f >= MANTA_STAGES[i + 1].food) i++;
    const stage = MANTA_STAGES[i], next = MANTA_STAGES[i + 1] || null;
    const into = next ? (f - stage.food) / (next.food - stage.food) : 1;
    return { i, stage, next, into };
}

/** The player's block against the real one: average fee per vB of each, and how good the player was in % (null without data). */
export function duelWithMiner(block, real) {
    const mine = block && block.vb > 0 ? block.fees / block.vb : null;
    const theirs = Number(real?.extras?.avgFeeRate) || Number(real?.extras?.medianFee) || null;
    if (!(mine > 0) || !(theirs > 0)) return null;
    return { mine, theirs, pct: Math.round(mine / theirs * 100) };
}

/** A streak: eats less than `gap` seconds apart. Returns the new count; a milestone is every 5. */
export function nextStreak(count, sinceLast, gap = 1.6) {
    return sinceLast <= gap ? count + 1 : 1;
}

/**
 * The task in front of WILD, for about eight and up: a times-table task (3–9 × 3–9), a two-digit sum with carrying,
 * or a subtraction with borrowing. Four answers: the right one and three typical slips (one off, ten off, carry forgotten).
 */
export function wildTask(rand = Math.random) {
    const r = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
    const kind = Math.floor(rand() * 3);
    let text, right, slips;
    if (kind === 0) {
        const a = r(3, 9), b = r(3, 9);
        text = `${a} × ${b}`; right = a * b; slips = [right + a, right - b, right + 1, right - 1];
    } else if (kind === 1) {
        let a, b;
        do { a = r(14, 49); b = r(7, 19); } while ((a % 10) + (b % 10) < 10);
        text = `${a} + ${b}`; right = a + b; slips = [right - 10, right + 10, right + 1, right - 1];
    } else {
        let a, b;
        do { a = r(31, 69); b = r(7, 19); } while ((a % 10) >= (b % 10));
        text = `${a} − ${b}`; right = a - b; slips = [right + 10, right - 10, right + 1, right - 1];
    }
    const opts = [right];
    for (const v of slips) if (v > 0 && !opts.includes(v) && opts.length < 4) opts.push(v);
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return { text, right, opts };
}
