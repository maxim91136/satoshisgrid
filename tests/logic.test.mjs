import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    SATS_PER_BTC, NEXT_HALVING_BLOCK, formatNumber, halvingStatus, difficultyDisplay, whaleWatch,
    hashRateEhps, chainSizeGB, feeRateColor, congestionLevel, lightningBtc, txValueSats,
    txFeeRate, buildTxData, whaleTier, txType, txSpeed, yPositionForType, reconnectDelayMs, staleMinutes,
    GAME_BLOCK_VB, fishCargo, packBlock, feesPerMinute, wildness, logGame, LOG_VERSION, SPECIES_BANDS, speciesFor, bandOf, jelliesFor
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
    assert.deepEqual(difficultyDisplay({ progressPercent: 42.345, difficultyChange: 6.04 }), { text: '42.3% (+6.0%)', color: '' });
    assert.deepEqual(difficultyDisplay({ progressPercent: 10, difficultyChange: -5.5 }), { text: '10.0% (-5.5%)', color: '' });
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

test('congestionLevel: mit Gebühr entscheidet die Gebühr, nicht die Anzahl', () => {
    assert.equal(congestionLevel(200000, 0.17).level, 0);
    assert.equal(congestionLevel(5, 5).level, 1);
    assert.equal(congestionLevel(5, 20).level, 2);
    assert.equal(congestionLevel(5, 50).level, 3);
    assert.equal(congestionLevel(5, 120).level, 4);
    assert.equal(congestionLevel(20000, 0).level, 1);
    assert.equal(congestionLevel(20000, NaN).level, 1);
});

test('congestionLevel: fünf Stufen an den Grenzen', () => {
    const cases = [[0, 0], [9999, 0], [10000, 1], [49999, 1], [50000, 2], [99999, 2], [100000, 3], [149999, 3], [150000, 4], [1e6, 4]];
    for (const [count, level] of cases) assert.equal(congestionLevel(count).level, level, `txCount ${count}`);
    assert.equal(congestionLevel(5).label, 'Mempool: quiet');
    assert.equal(congestionLevel(20000).label, 'Mempool: normal');
    assert.equal(congestionLevel(60000).label, 'Mempool: busy');
    assert.equal(congestionLevel(120000).label, 'Mempool: crowded');
    assert.equal(congestionLevel(200000).label, 'Mempool: jammed');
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

test('whaleTier: keine, Wal, Mega, Megalodon', () => {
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

test('reconnectDelayMs: wächst, bleibt bei 60 s, gibt nie auf', () => {
    assert.equal(reconnectDelayMs(1), 2000);
    assert.equal(reconnectDelayMs(2), 4000);
    assert.equal(reconnectDelayMs(5), 32000);
    assert.equal(reconnectDelayMs(6), 60000);
    assert.equal(reconnectDelayMs(500), 60000);
    assert.equal(reconnectDelayMs(0), 2000);
});

test('staleMinutes: volle Minuten seit der letzten Live-Nachricht', () => {
    assert.equal(staleMinutes(null, 1e6), 0);
    assert.equal(staleMinutes(1e6, 1e6 + 59000), 0);
    assert.equal(staleMinutes(1e6, 1e6 + 4 * 60000 + 5), 4);
});

import { isStandalone, shouldRecheck, isNewVersion } from '../js/logic.js';

test('isStandalone: nur in der Home-Bildschirm-App', () => {
    assert.equal(isStandalone({ standalone: true }, () => ({ matches: false })), true);
    assert.equal(isStandalone({}, (q) => ({ matches: q === '(display-mode: standalone)' })), true);
    assert.equal(isStandalone({ standalone: false }, () => ({ matches: false })), false);
    assert.equal(isStandalone({}, undefined), false);
    assert.equal(isStandalone({}, () => { throw new Error('x'); }), false);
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

import {
    normalizeTxid, parseTxInput, trackState, trackText, nextRoundBlock, estimateDate, specialBlock, buildEvents,
    formatCountdown, emptyLog, sanitizeLog, dayKey, streakDays, logVisit, logBlock, logWhale, logTracked,
    newAchievements, unlockedAchievements, ACHIEVEMENTS, MAX_LOG_DAYS
} from '../js/logic.js';

const TXID = 'a'.repeat(63) + 'b';

test('TXID: prüfen und aus Eingaben lesen', () => {
    assert.equal(normalizeTxid(TXID.toUpperCase()), TXID);
    assert.equal(normalizeTxid(` ${TXID} `), TXID);
    assert.equal(normalizeTxid('abc'), null);
    assert.equal(normalizeTxid(null), null);
    assert.equal(parseTxInput(TXID), TXID);
    assert.equal(parseTxInput(`https://mempool.space/tx/${TXID}`), TXID);
    assert.equal(parseTxInput(`https://mempool.space/tx/${TXID}#vout=0`), TXID);
    assert.equal(parseTxInput(`#tx=${TXID}`), TXID);
    assert.equal(parseTxInput(`https://satoshisgrid.com/?tx=${TXID}`), TXID);
    assert.equal(parseTxInput(`#tx=${TXID}f`), null);
    assert.equal(parseTxInput('https://mempool.space/tx/zzz'), null);
    assert.equal(parseTxInput(undefined), null);
});

test('trackState und trackText', () => {
    assert.deepEqual(trackState({ http: 404 }), { state: 'unknown', confirmations: 0 });
    assert.deepEqual(trackState({ http: 0 }), { state: 'error', confirmations: 0 });
    assert.deepEqual(trackState({ http: 500, status: {} }), { state: 'error', confirmations: 0 });
    assert.deepEqual(trackState({ http: 200, status: null }), { state: 'error', confirmations: 0 });
    assert.deepEqual(trackState({}), { state: 'error', confirmations: 0 });
    assert.deepEqual(trackState(), { state: 'error', confirmations: 0 });
    assert.deepEqual(trackState({ http: 200, status: { confirmed: false } }), { state: 'pending', confirmations: 0 });
    assert.deepEqual(trackState({ http: 200, status: { confirmed: true, block_height: 100 }, tipHeight: 102 }), { state: 'confirmed', confirmations: 3 });
    assert.deepEqual(trackState({ http: 200, status: { confirmed: true, block_height: 100 }, tipHeight: null }), { state: 'confirmed', confirmations: 1 });
    assert.deepEqual(trackState({ http: 200, status: { confirmed: true, block_height: 100 }, tipHeight: 99 }), { state: 'confirmed', confirmations: 1 });
    assert.match(trackText({ state: 'pending' }), /MEMPOOL/);
    assert.equal(trackText({ state: 'confirmed', confirmations: 1 }), 'CONFIRMED: 1 confirmation');
    assert.equal(trackText({ state: 'confirmed', confirmations: 4 }), 'CONFIRMED: 4 confirmations');
    assert.match(trackText({ state: 'unknown' }), /NOT FOUND/);
    assert.match(trackText({ state: 'error' }), /NO CONNECTION/);
});

test('Ereignisse: Rundenblock, Halving, Difficulty, Sortierung', () => {
    assert.equal(nextRoundBlock(925123), 930000);
    assert.equal(nextRoundBlock(930000), 940000);
    assert.equal(estimateDate(6, 0), 3600000);
    assert.equal(estimateDate(-5, 1000), 1000);
    assert.equal(specialBlock(1050000), 'halving');
    assert.equal(specialBlock(940000), 'round');
    assert.equal(specialBlock(940001), null);
    assert.equal(specialBlock(0), null);
    assert.equal(specialBlock(12.5), null);
    assert.deepEqual(buildEvents({ height: 0 }), []);
    assert.deepEqual(buildEvents({}), []);

    const now = 1_000_000;
    const ev = buildEvents({ height: 925000, now, difficulty: { remainingBlocks: 500, estimatedRetargetDate: now + 123 } });
    assert.deepEqual(ev.map((e) => e.id), ['difficulty', 'round', 'halving']);
    assert.equal(ev[0].date, now + 123);
    assert.equal(ev[1].label, 'Block 930,000');
    assert.equal(ev[1].blocks, 5000);
    assert.equal(ev[2].blocks, 125000);

    const noDate = buildEvents({ height: 925000, now, difficulty: { remainingBlocks: 6 } });
    assert.equal(noDate.find((e) => e.id === 'difficulty').date, now + 3600000);
    // Nächster Rundenblock ist das Halving: kein doppelter Eintrag
    const nearHalving = buildEvents({ height: 1049990, now });
    assert.deepEqual(nearHalving.map((e) => e.id), ['halving']);
    // Ungültige Difficulty-Daten werden ignoriert
    assert.equal(buildEvents({ height: 925000, now, difficulty: { remainingBlocks: -1 } }).length, 2);
});

test('formatCountdown', () => {
    assert.equal(formatCountdown(0), 'now');
    assert.equal(formatCountdown(NaN), 'now');
    assert.equal(formatCountdown(20000), 'in 1 min');
    assert.equal(formatCountdown(45 * 60000), 'in 45 min');
    assert.equal(formatCountdown(200 * 60000), 'in 3 h 20 min');
    assert.equal(formatCountdown(5 * 86400000), 'in 5 days');
    assert.equal(formatCountdown(800 * 86400000), 'in 2.2 years');
});

test('Logbuch: Speicherinhalt prüfen', () => {
    assert.deepEqual(sanitizeLog(null), emptyLog());
    assert.deepEqual(sanitizeLog({ v: 99, blocks: 5 }), emptyLog());
    const clean = sanitizeLog({
        v: 1, firstSeen: '2026-12-01', days: ['2026-12-02', '2026-12-01', 'x', '2026-12-02'], blocks: 4, tracked: -1,
        trackedConfirmed: 2, roundBlocks: 1.5, whales: [1, 2, 3], biggest: { sats: 5e9, txid: TXID }
    });
    assert.deepEqual(clean.days, ['2026-12-01', '2026-12-02']);
    assert.equal(clean.blocks, 4);
    assert.equal(clean.tracked, 0);
    assert.equal(clean.trackedConfirmed, 2);
    assert.equal(clean.roundBlocks, 0);
    assert.deepEqual(clean.whales, [1, 2, 3]);
    assert.deepEqual(clean.biggest, { sats: 5e9, txid: TXID });
    assert.equal(sanitizeLog({ v: 1, firstSeen: 'gestern', whales: [1, 2], biggest: { sats: 1, txid: '<b>' } }).biggest, null);
    const many = Array.from({ length: MAX_LOG_DAYS + 10 }, (_, i) => dayKey(Date.UTC(2025, 0, 1) + i * 86400000));
    assert.equal(sanitizeLog({ v: 1, days: many }).days.length, MAX_LOG_DAYS);
});

test('Logbuch: Besuche und Serie', () => {
    const d1 = Date.UTC(2026, 11, 1, 12);
    let log = logVisit(emptyLog(), d1);
    assert.equal(log.firstSeen, '2026-12-01');
    log = logVisit(log, d1 + 3600000);
    assert.equal(log.days.length, 1);
    log = logVisit(log, d1 + 86400000);
    log = logVisit(log, d1 + 2 * 86400000);
    assert.equal(streakDays(log.days), 3);
    log = logVisit(log, d1 + 5 * 86400000);
    assert.equal(streakDays(log.days), 1);
    assert.equal(log.firstSeen, '2026-12-01');
    assert.equal(streakDays([]), 0);
});

test('Logbuch: Blöcke, Wale, Verfolgung und Erfolge', () => {
    let log = emptyLog();
    const before = log;
    log = logBlock(log, 925001);
    assert.equal(log.blocks, 1);
    assert.equal(log.roundBlocks, 0);
    log = logBlock(log, 930000);
    assert.equal(log.roundBlocks, 1);
    assert.deepEqual(newAchievements(before, log).sort(), ['block-witness', 'round-block']);

    log = logWhale(log, 0, 12e8, TXID);
    log = logWhale(log, 2, 600e8, 'b'.repeat(64));
    log = logWhale(log, 1, 60e8, 'c'.repeat(64));
    log = logWhale(log, 7, 0, 'nicht');
    assert.deepEqual(log.whales, [1, 1, 1]);
    assert.deepEqual(log.biggest, { sats: 600e8, txid: 'b'.repeat(64) });
    assert.ok(unlockedAchievements(log).includes('whale-leviathan'));

    const t0 = log;
    log = logTracked(log, false);
    assert.equal(log.tracked, 1);
    assert.deepEqual(newAchievements(t0, log), []);
    log = logTracked(log, true);
    assert.equal(log.trackedConfirmed, 1);
    assert.ok(unlockedAchievements(log).includes('tracker'));
    assert.equal(before.blocks, 0, 'Ausgangswert bleibt unverändert');
    assert.ok(ACHIEVEMENTS.every((a) => a.id && a.label && a.desc));
});

import { blockProgress, breath, sinceText, BLOCK_TARGET_MS } from '../js/logic.js';

test('Bitcoin-Takt: Fortschritt, Atem, Zeit seit dem Block', () => {
    assert.equal(blockProgress(null, 1000), 0);
    assert.equal(blockProgress(NaN, 1000), 0);
    assert.equal(blockProgress(0, BLOCK_TARGET_MS / 2), 0.5);
    assert.equal(blockProgress(0, BLOCK_TARGET_MS * 3), 1.5);
    assert.equal(blockProgress(5000, 1000), 0);
    assert.equal(breath(0), 0);
    assert.ok(Math.abs(breath(30000) - 1) < 1e-9);
    assert.equal(sinceText(null, 0), '---');
    assert.equal(sinceText(0, 30000), 'just now');
    assert.equal(sinceText(0, 4 * 60000 + 5000), '4 min ago');
    assert.equal(sinceText(0, 72 * 60000), '1 h 12 min ago');
});

test('whaleWatch: Spitze, erweitert, wartend, günstiges Fenster', () => {
    const at = (h, m = 0) => Date.UTC(2026, 11, 8, h, m);
    assert.deepEqual(whaleWatch(at(16, 30)), { state: 'peak', untilMs: 0, lowFee: false });
    assert.deepEqual(whaleWatch(at(14)), { state: 'extended', untilMs: 0, lowFee: false });
    assert.equal(whaleWatch(at(13)).state, 'extended');
    assert.equal(whaleWatch(at(17)).state, 'waiting');
    assert.equal(whaleWatch(at(17)).untilMs, 20 * 3600000);
    assert.equal(whaleWatch(at(10)).untilMs, 3 * 3600000);
    assert.equal(whaleWatch(at(3)).lowFee, true);
    assert.equal(whaleWatch(at(6)).lowFee, false);
});

test('fishCargo: Größe und Gebühr, Gebühr aus Rate wenn sie fehlt', () => {
    assert.deepEqual(fishCargo({ vsize: 150, fee: 3000, feeRate: 20 }), { vsize: 150, fee: 3000 });
    assert.deepEqual(fishCargo({ vsize: 100, feeRate: 7 }), { vsize: 100, fee: 700 });
    assert.deepEqual(fishCargo({}), { vsize: 200, fee: 200 });
});

test('packBlock: füllt, und wenn voll, fallen die billigsten pro vB heraus', () => {
    let { block, dropped } = packBlock(null, [{ vsize: 100, fee: 100 }, { vsize: 100, fee: 1000 }], 300);
    assert.equal(block.vb, 200); assert.equal(block.fees, 1100); assert.equal(dropped, 0);
    ({ block, dropped } = packBlock(block, [{ vsize: 200, fee: 4000 }], 300));
    assert.equal(dropped, 1);                         // the 1 sat/vB fish falls out
    assert.equal(block.vb, 300); assert.equal(block.fees, 5000);
    ({ block, dropped } = packBlock(block, [{ vsize: 100, fee: 50 }], 300));
    assert.equal(dropped, 1); assert.equal(block.fees, 5000);   // a cheaper fish does not get in
    assert.equal(GAME_BLOCK_VB, 30000);
});

test('feesPerMinute und wildness', () => {
    assert.equal(feesPerMinute(6000, 600), 600);
    assert.equal(feesPerMinute(3000, 10), 2000);      // short blocks count as 90 s
    assert.equal(wildness(0), 1);
    assert.equal(wildness(1), 0.55);
    assert.equal(wildness(3), 0.55);
});

test('logGame und neue Erfolge', () => {
    const a = emptyLog();
    const b = logGame(a, { full: 1, delivered: 600 });
    assert.deepEqual(newAchievements(a, b), ['game-full']);
    const c = logGame(b, { delivered: 400, dodged: 1, book: 1 });
    assert.deepEqual(newAchievements(b, c), ['game-1000', 'game-dodge', 'book-full']);
    // an old logbook without game fields stays valid
    const old = sanitizeLog({ v: LOG_VERSION, days: [], blocks: 3, whales: [0, 0, 0] });
    assert.equal(old.blocks, 3); assert.equal(old.delivered, 0);
});

test('speciesFor und bandOf: lückenlose Bänder von 0,1 bis 10 BTC', () => {
    for (let i = 1; i < SPECIES_BANDS.length; i++) assert.equal(SPECIES_BANDS[i][1], SPECIES_BANDS[i - 1][2]);
    assert.equal(SPECIES_BANDS[0][1], 0.1); assert.equal(SPECIES_BANDS.at(-1)[2], 10);
    assert.equal(speciesFor(5e6), null);                 // 0.05 BTC: little fish
    assert.equal(speciesFor(1e7), 'puffer');             // 0.1 BTC
    assert.equal(speciesFor(3.4e7), 'dolphin');
    assert.equal(speciesFor(9.99e8), 'whaleshark');
    assert.equal(speciesFor(1e9), null);                 // 10 BTC: a whale
    assert.deepEqual(bandOf('dolphin'), [0.3, 0.4]);
    assert.deepEqual(bandOf('megalodon'), [500, null]);
    assert.equal(bandOf('crab'), null);
    assert.equal(jelliesFor(0, 8), 2); assert.equal(jelliesFor(4, 8), 8); assert.equal(jelliesFor(0, 3), 1);
});

import { spanText, halvingText, difficultyText, paymentCostText, bigUsdText } from '../js/logic.js';

test('HUD in Klartext: Halving in Zeit, kurz und lang', () => {
    const now = Date.UTC(2026, 11, 9);
    assert.deepEqual(halvingText(70564, 'de', now), { s: '70.564 Blöcke', l: '70.564 Blöcke · Apr. 2028' });
    assert.deepEqual(halvingText(70564, 'en', now), { s: '70,564 blocks', l: '70,564 blocks · Apr 2028' });
    assert.equal(halvingText(900, 'de', now).l, '900 Blöcke · 15. Dez.');
    assert.equal(spanText(3600000 * 5, 'en').s, '≈5 h');
});

test('HUD in Klartext: Schwierigkeit, Gebühr pro Zahlung, große Dollarbeträge', () => {
    assert.deepEqual(difficultyText({ difficultyChange: -6.04, remainingTime: 3.2 * 864e5 }, 'de'), { s: '−6,0 % · 3 T.', l: '−6,0 % in ≈ 3 Tagen' });
    assert.equal(difficultyText({ difficultyChange: 2.5, remainingBlocks: 300 }, 'en').l, '+2.5% in ≈ 2 days');
    assert.equal(paymentCostText(3, 50000, 'de'), '0,21 $');
    assert.equal(paymentCostText(0.6, 50000, 'en'), '$0.04');
    assert.equal(paymentCostText(0.1, 50000, 'en'), '< $0.01');
    assert.equal(paymentCostText(3, null, 'en'), null);
    assert.equal(bigUsdText(3754 * 49558, 'de'), '186 Mio. $');
    assert.equal(bigUsdText(2.5e9, 'en'), '$2.5B');
});

import { mantaStage, duelWithMiner, nextStreak, MANTA_STAGES } from '../js/logic.js';

test('Manta wächst in Stufen', () => {
    assert.equal(mantaStage(0).stage.en, 'Baby manta');
    assert.equal(mantaStage(24).i, 0);
    assert.equal(mantaStage(25).stage.de, 'Kleiner Manta');
    assert.ok(Math.abs(mantaStage(62.5).into - 0.5) < 1e-9);
    assert.equal(mantaStage(1e6).next, null);
    assert.equal(mantaStage(1e6).i, MANTA_STAGES.length - 1);
});

test('Duell mit dem echten Miner', () => {
    const d = duelWithMiner({ fees: 42000, vb: 10000 }, { extras: { avgFeeRate: 5 } });
    assert.equal(d.pct, 84);
    assert.equal(duelWithMiner({ fees: 1, vb: 0 }, { extras: { avgFeeRate: 5 } }), null);
    assert.equal(duelWithMiner({ fees: 100, vb: 10 }, {}), null);
    assert.equal(duelWithMiner({ fees: 100, vb: 10 }, { extras: { medianFee: 5 } }).pct, 200);
});

test('Serie: schnell hintereinander zählt weiter', () => {
    assert.equal(nextStreak(4, 0.5), 5);
    assert.equal(nextStreak(4, 3), 1);
});

import { wildTask } from '../js/logic.js';

test('Aufgabe vor WILD: für etwa Achtjährige, vier Antworten, genau eine richtig', () => {
    const seen = new Set();
    for (let i = 0; i < 500; i++) {
        const { text, right, opts } = wildTask();
        assert.equal(opts.length, 4, text);
        assert.equal(new Set(opts).size, 4, text);
        assert.ok(opts.includes(right));
        assert.ok(opts.every((v) => v > 0));
        const [a, op, b] = text.split(' ');
        const x = Number(a), y = Number(b);
        assert.equal(op === '×' ? x * y : op === '+' ? x + y : x - y, right, text);
        if (op === '+') assert.ok((x % 10) + (y % 10) >= 10, 'mit Übertrag: ' + text);
        if (op === '−') assert.ok((x % 10) < (y % 10), 'mit Zehnerübergang: ' + text);
        if (op === '×') assert.ok(x >= 3 && y >= 3, text);
        seen.add(op);
    }
    assert.equal(seen.size, 3);
});
