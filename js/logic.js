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

/** Difficulty adjustment: display text and colour ('' = neutral). */
export function difficultyDisplay(data) {
    const progress = data.progressPercent || 0;
    const change = data.difficultyChange || 0;
    const changeSign = change >= 0 ? '+' : '';
    const text = `${progress.toFixed(1)}% (${changeSign}${change.toFixed(1)}%)`;
    let color = '';
    if (change > 5) {
        color = '#00ff00'; // hashrate up
    } else if (change < -5) {
        color = '#ff0000'; // hashrate down
    }
    return { text, color };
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

/** Mempool congestion level (0 = clear ... 4 = full) from the tx count. */
export function congestionLevel(txCount) {
    if (txCount < 10000) return { level: 0, label: 'Mempool Load: Clear', color: '#00ff88' };
    if (txCount < 50000) return { level: 1, label: 'Mempool Load: Normal', color: '#00ffff' };
    if (txCount < 100000) return { level: 2, label: 'Mempool Load: Busy', color: '#ffff00' };
    if (txCount < 150000) return { level: 3, label: 'Mempool Load: Congested', color: '#ff8800' };
    return { level: 4, label: 'Mempool Load: Full', color: '#ff4444' };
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

/** Demo mode: transaction value in sats for a random number in [0, 1). */
export function demoValueSats(rand, random = Math.random) {
    let value;
    if (rand < 0.7) {
        value = random() * 0.1 * SATS_PER_BTC;
    } else if (rand < 0.95) {
        value = (0.1 + random() * 9.9) * SATS_PER_BTC;
    } else if (rand < 0.99) {
        value = (10 + random() * 90) * SATS_PER_BTC;
    } else {
        value = (100 + random() * 900) * SATS_PER_BTC;
    }
    return Math.round(value);
}

/** Random 64-character hex string (demo transaction id). */
export function randomTxid(random = Math.random) {
    const chars = '0123456789abcdef';
    let txid = '';
    for (let i = 0; i < 64; i++) {
        txid += chars[Math.floor(random() * chars.length)];
    }
    return txid;
}

// ---------- Home-Bildschirm-App: Herunterziehen zum Aktualisieren ----------
export const PULL_THRESHOLD = 80;
export const PULL_RESISTANCE = 0.55;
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

/** Gedämpfter Zugweg aus dem Fingerweg in Pixeln. */
export function pullDistance(deltaY) {
    return deltaY > 0 ? deltaY * PULL_RESISTANCE : 0;
}

/** 'idle' (kaum gezogen), 'pull' (zieht), 'ready' (Schwelle erreicht, Loslassen lädt neu). */
export function pullState(distance) {
    if (distance >= PULL_THRESHOLD) return 'ready';
    return distance > 4 ? 'pull' : 'idle';
}

/** Soll beim Zurückkehren nach der Abwesenheit geprüft werden? */
export function shouldRecheck(hiddenAt, now, minMs = REVISIT_MIN_MS) {
    return !!hiddenAt && now - hiddenAt >= minMs;
}

/** Neue Fassung, wenn beide Kennungen da sind und sich unterscheiden. */
export function isNewVersion(oldTag, newTag) {
    return !!oldTag && !!newTag && oldTag !== newTag;
}

/** Eigene Geste durch einen scrollbaren Bereich? Nur wenn er scrollt und nicht ganz oben steht; oben darf das Herunterziehen neu laden. */
export function isOwnScroll(overflowY, scrollHeight, clientHeight, scrollTop) {
    return (overflowY === 'auto' || overflowY === 'scroll') && scrollHeight > clientHeight && scrollTop > 0;
}
