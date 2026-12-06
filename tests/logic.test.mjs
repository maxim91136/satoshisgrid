import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    SATS_PER_BTC, NEXT_HALVING_BLOCK, formatNumber, halvingStatus, difficultyDisplay,
    hashRateEhps, chainSizeGB, feeRateColor, congestionLevel, lightningBtc, txValueSats,
    txFeeRate, buildTxData, whaleTier, txType, txSpeed, yPositionForType, demoValueSats, randomTxid
} from '../js/logic.js';

test('formatNumber: Einheiten und Grenzen', () => {
    assert.equal(formatNumber(0), '0');
    assert.equal(formatNumber(999), '999');
    assert.equal(formatNumber(1000), '1.00K');
    assert.equal(formatNumber(1500), '1.50K');
    assert.equal(formatNumber(2e6), '2.00M');
    assert.equal(formatNumber(3.5e9), '3.50B');
    assert.equal(formatNumber(1e12), '1.00T');
});

test('halvingStatus: Restblöcke, Farbe, Halbierung erreicht', () => {
    assert.deepEqual(halvingStatus(NEXT_HALVING_BLOCK - 20000), { blocksRemaining: 20000, halved: false, color: '' });
    assert.equal(halvingStatus(NEXT_HALVING_BLOCK - 9999).color, '#ffff00');
    assert.equal(halvingStatus(NEXT_HALVING_BLOCK - 10000).color, '');
    assert.equal(halvingStatus(NEXT_HALVING_BLOCK - 999).color, '#f7931a');
    assert.equal(halvingStatus(NEXT_HALVING_BLOCK - 1000).color, '#ffff00');
    const halved = halvingStatus(NEXT_HALVING_BLOCK + 5);
    assert.equal(halved.halved, true);
    assert.equal(halved.color, '#f7931a');
    assert.equal(halvingStatus(NEXT_HALVING_BLOCK).halved, true);
    assert.equal(halvingStatus(10, 20).blocksRemaining, 10);
});

test('difficultyDisplay: Text, Vorzeichen, Farbe, fehlende Werte', () => {
    assert.deepEqual(difficultyDisplay({ progressPercent: 42.345, difficultyChange: 6.04 }), { text: '42.3% (+6.0%)', color: '#00ff00' });
    assert.deepEqual(difficultyDisplay({ progressPercent: 10, difficultyChange: -5.5 }), { text: '10.0% (-5.5%)', color: '#ff0000' });
    assert.deepEqual(difficultyDisplay({ progressPercent: 1, difficultyChange: 5 }), { text: '1.0% (+5.0%)', color: '' });
    assert.deepEqual(difficultyDisplay({ progressPercent: 1, difficultyChange: -5 }), { text: '1.0% (-5.0%)', color: '' });
    assert.deepEqual(difficultyDisplay({}), { text: '0.0% (+0.0%)', color: '' });
});

test('Hashrate und Kettengröße', () => {
    assert.equal(hashRateEhps(9.5e20), '950');
    assert.equal(hashRateEhps(1.4e18), '1');
    assert.equal(chainSizeGB(930777), '786.5');
    assert.equal(chainSizeGB(0), '0.0');
});

test('feeRateColor: vier Stufen', () => {
    assert.equal(feeRateColor(1), '#00ff88');
    assert.equal(feeRateColor(9.99), '#00ff88');
    assert.equal(feeRateColor(10), '#ffff00');
    assert.equal(feeRateColor(49.9), '#ffff00');
    assert.equal(feeRateColor(50), '#ff8800');
    assert.equal(feeRateColor(99.9), '#ff8800');
    assert.equal(feeRateColor(100), '#ff4444');
});

test('congestionLevel: fünf Stufen an den Grenzen', () => {
    const cases = [[0, 0], [9999, 0], [10000, 1], [49999, 1], [50000, 2], [99999, 2], [100000, 3], [149999, 3], [150000, 4], [1e6, 4]];
    for (const [count, level] of cases) assert.equal(congestionLevel(count).level, level, `txCount ${count}`);
    assert.equal(congestionLevel(5).label, 'Mempool Load: Clear');
    assert.equal(congestionLevel(20000).label, 'Mempool Load: Normal');
    assert.equal(congestionLevel(60000).label, 'Mempool Load: Busy');
    assert.equal(congestionLevel(120000).label, 'Mempool Load: Congested');
    assert.equal(congestionLevel(200000).label, 'Mempool Load: Full');
    assert.match(congestionLevel(20000).color, /^#[0-9a-f]{6}$/);
});

test('lightningBtc: Satoshi in BTC, gerundet, mit Tausendertrennung', () => {
    assert.equal(lightningBtc(5_000 * SATS_PER_BTC), '5,000');
    assert.equal(lightningBtc(5_000.4 * SATS_PER_BTC), '5,000');
    assert.equal(lightningBtc(1_234_567 * SATS_PER_BTC), '1,234,567');
});

test('txValueSats: Wert, Summe der Ausgaben, Fallbacks', () => {
    assert.equal(txValueSats({ value: 1234 }), 1234);
    assert.equal(txValueSats({ value: 0 }), 0);
    assert.equal(txValueSats({ value: NaN, vout: [{ value: 5 }, { value: 7 }] }), 12);
    assert.equal(txValueSats({ value: '99', vout: [{ value: 1 }] }), 1);
    assert.equal(txValueSats({ vout: [{ value: 3 }, null, {}] }), 3);
    assert.equal(txValueSats({}), 0);
});

test('txFeeRate: rate, feePerVsize, Berechnung, Standardwert', () => {
    assert.equal(txFeeRate({ rate: 7.5 }), 7.5);
    assert.equal(txFeeRate({ feePerVsize: 12 }), 12);
    assert.equal(txFeeRate({ fee: 1000, vsize: 200 }), 5);
    assert.equal(txFeeRate({ fee: 1000, vsize: 0 }), 10);
    assert.equal(txFeeRate({ rate: 0 }), 10);
    assert.equal(txFeeRate({ rate: -3 }), 10);
    assert.equal(txFeeRate({ rate: 'abc', feePerVsize: 'x' }), 10);
    assert.equal(txFeeRate({}), 10);
});

test('buildTxData: normalisierter Datensatz, kein NaN', () => {
    const data = buildTxData({ txid: 'ab', value: 500, fee: 400, vsize: 200 }, 111);
    assert.deepEqual(data, { txid: 'ab', value: 500, feeRate: 2, fee: 400, vsize: 200, timestamp: 111 });
    const odd = buildTxData({ txid: 'cd', fee: 'x', vsize: 'y' }, 5);
    assert.equal(odd.value, 0);
    assert.equal(odd.feeRate, 10);
    assert.equal(odd.fee, 'x');
    assert.equal(odd.vsize, 'y');
    assert.equal(typeof buildTxData({ txid: 'ef' }).timestamp, 'number');
});

test('whaleTier: keine, Wal, Mega, Leviathan', () => {
    assert.equal(whaleTier(0), null);
    assert.equal(whaleTier(9.99 * SATS_PER_BTC), null);
    assert.equal(whaleTier(10 * SATS_PER_BTC), 0);
    assert.equal(whaleTier(49.9 * SATS_PER_BTC), 0);
    assert.equal(whaleTier(50 * SATS_PER_BTC), 1);
    assert.equal(whaleTier(499 * SATS_PER_BTC), 1);
    assert.equal(whaleTier(500 * SATS_PER_BTC), 2);
});

test('txType, txSpeed, yPositionForType', () => {
    assert.equal(txType(0.05 * SATS_PER_BTC), 'lightCycle');
    assert.equal(txType(0.1 * SATS_PER_BTC), 'armoredTransport');
    assert.equal(txType(9.9 * SATS_PER_BTC), 'armoredTransport');
    assert.equal(txType(10 * SATS_PER_BTC), 'recognizerSmall');
    assert.equal(txType(50 * SATS_PER_BTC), 'recognizerLarge');
    assert.equal(txSpeed(10), 30);
    assert.equal(txSpeed(undefined), 30);
    assert.equal(txSpeed(30), 50);
    assert.equal(txSpeed(1000), 70);
    assert.equal(yPositionForType('lightCycle'), 0.5);
    assert.equal(yPositionForType('armoredTransport'), 1);
    assert.equal(yPositionForType('recognizerSmall'), 8);
    assert.equal(yPositionForType('recognizerLarge'), 15);
    assert.equal(yPositionForType('unbekannt'), 1);
});

test('demoValueSats: Bereich je Zufallsklasse', () => {
    const lo = () => 0;
    const hi = () => 0.999999;
    assert.equal(demoValueSats(0.5, lo), 0);
    assert.ok(demoValueSats(0.5, hi) < 0.1 * SATS_PER_BTC);
    assert.equal(demoValueSats(0.8, lo), 0.1 * SATS_PER_BTC);
    assert.ok(demoValueSats(0.8, hi) < 10 * SATS_PER_BTC);
    assert.equal(demoValueSats(0.96, lo), 10 * SATS_PER_BTC);
    assert.ok(demoValueSats(0.96, hi) < 100 * SATS_PER_BTC);
    assert.equal(demoValueSats(0.995, lo), 100 * SATS_PER_BTC);
    assert.ok(demoValueSats(0.995, hi) < 1000 * SATS_PER_BTC);
    assert.ok(Number.isInteger(demoValueSats(0.3)));
});

test('randomTxid: 64 Hex-Zeichen, deterministisch mit festem Zufall', () => {
    assert.match(randomTxid(), /^[0-9a-f]{64}$/);
    assert.equal(randomTxid(() => 0), '0'.repeat(64));
    assert.equal(randomTxid(() => 0.999), 'f'.repeat(64));
});

import { isStandalone, pullDistance, pullState, shouldRecheck, isNewVersion, isOwnScroll, PULL_THRESHOLD } from '../js/logic.js';

test('isStandalone: nur in der Home-Bildschirm-App', () => {
    assert.equal(isStandalone({ standalone: true }, () => ({ matches: false })), true);
    assert.equal(isStandalone({}, (q) => ({ matches: q === '(display-mode: standalone)' })), true);
    assert.equal(isStandalone({ standalone: false }, () => ({ matches: false })), false);
    assert.equal(isStandalone({}, undefined), false);
    assert.equal(isStandalone({}, () => { throw new Error('x'); }), false);
});

test('Herunterziehen: Dämpfung und Schwelle', () => {
    assert.equal(pullDistance(-50), 0);
    assert.ok(Math.abs(pullDistance(100) - 55) < 1e-9);
    assert.equal(pullState(0), 'idle');
    assert.equal(pullState(4), 'idle');
    assert.equal(pullState(5), 'pull');
    assert.equal(pullState(PULL_THRESHOLD - 1), 'pull');
    assert.equal(pullState(PULL_THRESHOLD), 'ready');
    assert.equal(pullState(pullDistance(146)), 'ready');
    assert.equal(pullState(pullDistance(140)), 'pull');
});

test('Zurückkehren: 30 s und neue Fassung', () => {
    assert.equal(shouldRecheck(0, 99999), false);
    assert.equal(shouldRecheck(1000, 30999), false);
    assert.equal(shouldRecheck(1000, 31000), true);
    assert.equal(isNewVersion('a', 'b'), true);
    assert.equal(isNewVersion('a', 'a'), false);
    assert.equal(isNewVersion(null, 'b'), false);
    assert.equal(isNewVersion('a', null), false);
});

test('Scrollbarer Bereich: eigene Geste nur, wenn nicht ganz oben', () => {
    assert.equal(isOwnScroll('auto', 500, 300, 0), false);
    assert.equal(isOwnScroll('auto', 500, 300, 20), true);
    assert.equal(isOwnScroll('scroll', 500, 300, 1), true);
    assert.equal(isOwnScroll('auto', 300, 300, 50), false);
    assert.equal(isOwnScroll('visible', 500, 300, 50), false);
});
