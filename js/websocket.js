/**
 * SATOSHIS GRID - WebSocket Manager
 * Live blockchain data from mempool.space; if it does not answer, from mempool.emzy.de
 * (a public instance of the same open-source software, same data)
 */

import { buildTxData, whaleTier, specialBlock, reconnectDelayMs, staleMinutes } from './logic.js';
import { setLastBlock, blockNow } from './blockclock.js';
import { noteBlocks } from './guess.js';
import { getJson, HOSTS, preferredHost, useHost } from './mempool-api.js';

export class WebSocketManager {
    constructor(transactionManager, lightCycle, hud, audioManager, effects) {
        this.transactionManager = transactionManager;
        this.lightCycle = lightCycle;
        this.hud = hud;
        this.audioManager = audioManager;
        this.effects = effects;

        this.ws = null;
        this.reconnectAttempts = 0;
        this.lastLiveAt = null;   // last message from the live stream
        this.offline = false;
        this.offlineTimer = null;

        this.reconnectTimeout = null;
        this._manualClose = false;

        this.isConnected = false;
        this.lastBlockHeight = null;
        this.toldHeight = null;   // newest block the sea knows about (coral, clock, garden)
        this.foundId = null;      // the block celebrated last: it may be reported twice

        // Price polling
        this.priceInterval = null;
        this.currentPrice = null;

        // Block height polling
        this.blockHeightInterval = null;

        // Difficulty adjustment polling
        this.difficultyInterval = null;

        // Mempool stats polling (REST fallback)
        this.mempoolInterval = null;

    }

    connect() {
        this.wsHost = preferredHost();
        this.wsOpened = false;
        const wsUrl = `wss://${this.wsHost}/api/v1/ws`;

        console.log(`🔌 Connecting to ${this.wsHost}...`);

        // Prevent interval/timer leaks across reconnects
        this.clearIntervals();
        this.clearReconnectTimeout();

        // If a previous socket exists, close it without triggering reconnect logic
        if (this.ws && this.ws.readyState !== WebSocket.CLOSED) {
            try {
                this._manualClose = true;
                this.ws.onopen = null;
                this.ws.onmessage = null;
                this.ws.onerror = null;
                this.ws.onclose = null;
                this.ws.close();
            } catch (_) {
                // ignore
            } finally {
                this._manualClose = false;
                this.ws = null;
            }
        }

        try {
            this.ws = new WebSocket(wsUrl);

            this.ws.onopen = () => this.onOpen();
            this.ws.onmessage = (event) => this.onMessage(event);
            this.ws.onerror = (error) => this.onError(error);
            this.ws.onclose = () => this.onClose();

        } catch (error) {
            console.error('❌ WebSocket connection failed:', error);
            useHost(HOSTS.indexOf(this.wsHost) + 1);
            this.setOffline(true);
            this.scheduleReconnect();
        }

        // Start price polling
        this.startPricePolling();

        // Start block height polling (REST fallback)
        this.startBlockHeightPolling();

        // Fetch initial hashrate
        this.fetchHashrate();

        // Fetch difficulty adjustment data
        this.fetchDifficultyAdjustment();
        this.startDifficultyPolling();

        // Fetch fee rate immediately (fast dedicated endpoint)
        this.fetchFeeRate();

        // Fetch mempool stats (REST fallback for WebSocket)
        this.fetchMempoolStats();
        this.startMempoolPolling();

        // Fetch Lightning Network stats (every 5 minutes)
        this.startLightningPolling();
    }

    onOpen() {
        console.log(`✅ Connected to ${this.wsHost}`);
        this.isConnected = true;
        this.wsOpened = true;
        useHost(HOSTS.indexOf(this.wsHost));
        this.reconnectAttempts = 0;

        this.clearReconnectTimeout();
        this.setOffline(false);

        // Subscribe to data streams
        this.subscribe();
    }

    subscribe() {
        // Request blocks, stats, and mempool info
        this.send({ action: 'want', data: ['blocks', 'stats', 'mempool-blocks'] });

        // Track the next block's transactions
        this.send({ 'track-mempool-block': 0 });
    }

    send(data) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data));
        }
    }

    onMessage(event) {
        try {
            const data = JSON.parse(event.data);
            this.lastLiveAt = Date.now();

            // Handle different message types
            if (data.block) {
                this.handleNewBlock(data.block);
            }

            if (data.blocks) {
                // The last few blocks, oldest first: the newest one counts, and only if higher than what we have
                if (data.blocks.length > 0) {
                    const newest = data.blocks.reduce((a, b) => (b.height > a.height ? b : a));
                    setLastBlock(newest.timestamp);
                    this.hud.updateLastBlock();
                    this.reef?.setBlocks(data.blocks);
                    noteBlocks(data.blocks);
                    this.toldHeight = Math.max(this.toldHeight ?? 0, newest.height);
                    const wsHeight = newest.height;
                    if (!this.lastBlockHeight || wsHeight > this.lastBlockHeight) {
                        this.lastBlockHeight = wsHeight;
                        this.hud.updateBlockHeight(this.lastBlockHeight);
                    }
                }
            }

            if (data.mempoolInfo) {
                this.handleMempoolInfo(data.mempoolInfo);
            }

            if (data['mempool-blocks']) {
                this.handleMempoolBlocks(data['mempool-blocks']);
            }

            if (data.transactions) {
                this.handleTransactions(data.transactions);
            }

            if (data['projected-block-transactions']) {
                this.handleProjectedTransactions(data['projected-block-transactions']);
            }

            if (data.da) {
                // Difficulty adjustment data
                this.hud.updateHashRate(data.da.currentHashrate);
            }

        } catch (error) {
            console.error('❌ Error parsing message:', error);
        }
    }

    handleNewBlock(block) {
        // Re-subscribe to track next block
        this.send({ 'track-mempool-block': 0 });
        if (block.id && block.id === this.foundId) return;      // the simple request was faster (fetchBlockHeight)
        console.log('🔶 NEW BLOCK:', block.height);

        this.foundId = block.id;
        this.lastBlockHeight = this.toldHeight = block.height;
        this.hud.updateBlockHeight(block.height);
        blockNow();
        this.hud.updateLastBlock();

        // Logbook, tracker and special blocks (round numbers, halving)
        this.logbook?.recordBlock(block.height);
        this.tracker?.onNewBlock(block.height);
        const special = specialBlock(block.height);
        if (special) {
            this.hud.showNotification(
                special === 'halving' ? `HALVING · BLOCK ${block.height.toLocaleString('en-US')}` : `ROUND BLOCK · ${block.height.toLocaleString('en-US')}`,
                'event'
            );
            this.effects?.onNewBlock();
        }

        // Notify mining cube
        this.lightCycle.onBlockFound(block);

        // Play block sound
        this.audioManager.playBlockSound();
    }

    handleMempoolInfo(info) {
        // mempool.space uses 'size' for tx count in WebSocket
        const txCount = info.size || info.count;
        if (txCount) {
            this.hud.updateMempoolSize(txCount);
            // Update congestion display above horizon
            this.hud.updateCongestion(txCount);
        }
    }

    handleMempoolBlocks(blocks) {
        if (blocks.length > 0) {
            const nextBlock = blocks[0];
            const fee = Number(nextBlock.medianFee);
            if (Number.isFinite(fee) && fee > 0) {
                this.hud.updateFeeRate(fee);
            }
        }
    }

    handleTransactions(transactions) {
        // Process new transactions
        transactions.forEach(tx => {
            this.processTransaction(tx);
        });
    }

    handleProjectedTransactions(data) {
        // Transactions projected for the next block
        if (data.added) {
            data.added.forEach(tx => {
                this.processTransaction(tx);
            });
        }
    }

    processTransaction(tx) {
        // Normalise value and fee rate (never NaN)
        const txData = buildTxData(tx);

        // Add to visualization: a payment between 0.1 and 10 BTC swims by as its sea animal when that one is free,
        // otherwise (and always below 0.1 or from 10 BTC) as a fish or a whale
        const transaction = this.sealife?.take(txData) ? null : this.transactionManager.addTransaction(txData);

        // Add to mining cube
        this.lightCycle.addTransaction(txData);

        // Whale alerts (3-tier system): 10 BTC = whale, 50 BTC = mega, 500 BTC = leviathan
        const tier = whaleTier(txData.value);
        if (tier !== null) {
            // 0 = whale, 1 = mega whale, 2 = leviathan
            this.audioManager.playWhaleSound(tier);
            this.logbook?.recordWhale(tier, txData.value, txData.txid);
        }
    }

    onError(error) {
        console.error('❌ WebSocket error:', error);
    }

    onClose() {
        console.log('🔌 WebSocket disconnected');
        this.isConnected = false;

        // If we closed intentionally (cleanup/restart), do nothing
        if (this._manualClose) return;

        // Never opened: next time try the other source first.
        if (!this.wsOpened) useHost(HOSTS.indexOf(this.wsHost) + 1);

        // Keep trying, with a growing pause. From the second failure on, say so on screen.
        if (this.reconnectAttempts >= 1) this.setOffline(true);
        this.scheduleReconnect();
    }

    scheduleReconnect() {
        this.reconnectAttempts++;
        const wait = reconnectDelayMs(this.reconnectAttempts);
        console.log(`🔄 Reconnecting in ${Math.round(wait / 1000)} s (attempt ${this.reconnectAttempts})...`);
        this.clearReconnectTimeout();
        this.reconnectTimeout = setTimeout(() => this.connect(), wait);
    }

    // No live data: no invented numbers. The HUD keeps the last real values (dimmed),
    // only the residents swim, and a line says what is going on.
    setOffline(on) {
        if (this.offline === on) return;
        this.offline = on;
        document.documentElement.toggleAttribute('data-offline', on);
        clearInterval(this.offlineTimer);
        this.offlineTimer = null;
        let bar = document.getElementById('offline-bar');
        if (!on) { bar?.remove(); return; }
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'offline-bar';
            bar.className = 'offline-bar';
            bar.setAttribute('role', 'status');
            bar.setAttribute('aria-live', 'polite');
            document.body.appendChild(bar);
        }
        const paint = () => {
            const de = document.documentElement.lang === 'de';
            if (Date.now() - this.listedAt < 90000) {              // only the live line is blocked, simple requests get through
                bar.textContent = de
                    ? 'Die Live-Verbindung kommt nicht durch. Block, Gebühr und Korallen sind echt, nur neue Zahlungen fehlen. Neuer Versuch läuft …'
                    : 'The live connection does not get through. Block, fee and corals are real, only new payments are missing. Trying again …';
                return;
            }
            const min = staleMinutes(this.lastLiveAt);
            const age = !this.lastLiveAt && this.lastBlockHeight ? (de ? 'Die Blocknummer ist echt, neue Zahlungen fehlen.' : 'The block number is real, new payments are missing.')
                : !this.lastLiveAt ? (de ? 'Noch keine echten Daten.' : 'No real data yet.')
                : min < 1 ? (de ? 'Die Zahlen zeigen den letzten echten Stand.' : 'The numbers show the last real values.')
                : (de ? `Die Zahlen zeigen den letzten echten Stand von vor ${min} Min.` : `The numbers show the last real values, from ${min} min ago.`);
            bar.textContent = de
                ? `Keine Live-Verbindung zu den Bitcoin-Daten (mempool.space, mempool.emzy.de). ${age} Neuer Versuch läuft …`
                : `No live connection to the Bitcoin data (mempool.space, mempool.emzy.de). ${age} Trying again …`;
        };
        paint();
        this.paintOffline = paint;
        this.offlineTimer = setInterval(paint, 30000);
    }

    // Price polling (Binance primary, CoinGecko fallback)
    async startPricePolling() {
        // Prevent duplicate intervals on reconnect
        if (this.priceInterval) {
            clearInterval(this.priceInterval);
            this.priceInterval = null;
        }

        const fetchPrice = async () => {
            // Try Binance first (more reliable)
            try {
                const response = await fetch(
                    'https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT'
                );
                const data = await response.json();
                if (data.price) {
                    this.currentPrice = parseFloat(data.price);
                    this.hud.updatePrice(this.currentPrice);
                    return;
                }
            } catch (e) {
                // Binance failed, try CoinGecko
            }

            // Fallback: CoinGecko
            try {
                const response = await fetch(
                    'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd'
                );
                const data = await response.json();
                if (data.bitcoin?.usd) {
                    this.currentPrice = data.bitcoin.usd;
                    this.hud.updatePrice(this.currentPrice);
                }
            } catch (error) {
                // Both APIs failed, keep last known price
            }
        };

        // Initial fetch
        fetchPrice();

        // Poll every 30 seconds
        this.priceInterval = setInterval(fetchPrice, 30000);
    }

    // Fetch current block height (REST fallback)
    async fetchBlockHeight() {
        try {
            const height = await getJson('/blocks/tip/height');
            if (height && height !== this.lastBlockHeight) {
                // Only update if different and higher
                if (!this.lastBlockHeight || height > this.lastBlockHeight) {
                    console.log('📊 Block height sync:', height);
                    this.lastBlockHeight = height;
                    this.hud.updateBlockHeight(height);
                }
            }
            if (!height) return;
            const watching = Date.now() - this.askedAt < 90000;
            this.askedAt = Date.now();
            // The live line is blocked (some school networks), still opening, or slower than this request: the blocks come from here
            if ((!this.isConnected || height > (this.toldHeight ?? 0)) && this.listedHeight !== height) {
                const blocks = await getJson('/blocks');
                this.listedHeight = blocks[0].height;
                if (watching && blocks[0].height === this.toldHeight + 1) this.handleNewBlock(blocks[0]);
                setLastBlock(blocks[0].timestamp);
                this.hud.updateLastBlock();
                this.reef?.setBlocks(blocks);
                noteBlocks(blocks);
                this.toldHeight = Math.max(this.toldHeight ?? 0, blocks[0].height);
            }
            if (this.reconnectAttempts > 0) this.listedAt = Date.now();
            if (this.offline) this.paintOffline();
        } catch (error) {
            // Silent fail
        }
    }

    // Start block height polling (fallback for missed WS events)
    startBlockHeightPolling() {
        // Prevent duplicate intervals on reconnect
        if (this.blockHeightInterval) {
            clearInterval(this.blockHeightInterval);
            this.blockHeightInterval = null;
        }

        // Initial fetch
        this.fetchBlockHeight();

        // Poll every 30 seconds
        this.blockHeightInterval = setInterval(() => {
            this.fetchBlockHeight();
        }, 30000);
    }

    // Fetch hashrate from mempool.space API
    async fetchHashrate() {
        try {
            const data = await getJson('/v1/mining/hashrate/3d');
            if (data.currentHashrate) {
                this.hud.updateHashRate(data.currentHashrate);
            }
        } catch (error) {
            // Fallback: try difficulty endpoint
            try {
                const data = await getJson('/v1/difficulty-adjustment');
                if (data.estimatedHashrate) {
                    this.hud.updateHashRate(data.estimatedHashrate);
                }
            } catch (err) {
                // Silent fail - hashrate will remain at "---"
            }
        }
    }

    // Fetch difficulty adjustment data
    async fetchDifficultyAdjustment() {
        try {
            const data = await getJson('/v1/difficulty-adjustment');
            if (data) {
                this.hud.updateDifficultyAdjustment(data);
            }
        } catch (error) {
            // Silent fail
        }
    }

    // Start difficulty adjustment polling
    startDifficultyPolling() {
        // Prevent duplicate intervals on reconnect
        if (this.difficultyInterval) {
            clearInterval(this.difficultyInterval);
            this.difficultyInterval = null;
        }

        // Poll every 60 seconds (difficulty data doesn't change often)
        this.difficultyInterval = setInterval(() => {
            this.fetchDifficultyAdjustment();
        }, 60000);
    }

    // Fetch fee rate immediately via fast dedicated endpoint
    async fetchFeeRate() {
        try {
            // Same meaning everywhere (HUD and share card): the median fee of the next projected block
            const data = await getJson('/v1/fees/mempool-blocks');
            const fee = Number(data?.[0]?.medianFee);
            if (Number.isFinite(fee) && fee > 0) {
                this.hud.updateFeeRate(fee);
            }
        } catch (error) {
            console.error('Fee fetch error:', error);
        }
    }

    // Fetch mempool stats (size + fees) via REST
    async fetchMempoolStats() {
        try {
            // Fetch mempool size
            const mempoolData = await getJson('/mempool');
            if (mempoolData.count) {
                this.hud.updateMempoolSize(mempoolData.count);
                // Update congestion display above horizon
                this.hud.updateCongestion(mempoolData.count);
            }

            // Fetch fee rates from projected blocks
            const blocksData = await getJson('/v1/fees/mempool-blocks');
            if (blocksData.length > 0 && blocksData[0].medianFee) {
                this.hud.updateFeeRate(blocksData[0].medianFee);
            }
        } catch (error) {
            // Silent fail - keep existing values
        }
    }

    // Start mempool stats polling
    startMempoolPolling() {
        // Prevent duplicate intervals on reconnect
        if (this.mempoolInterval) {
            clearInterval(this.mempoolInterval);
            this.mempoolInterval = null;
        }

        // Poll every 30 seconds
        this.mempoolInterval = setInterval(() => {
            this.fetchMempoolStats();
        }, 30000);
    }

    // Fetch Lightning Network statistics
    async fetchLightningStats() {
        try {
            const data = await getJson('/v1/lightning/statistics/latest');
            if (data.latest && data.latest.total_capacity) {
                this.hud.updateLightningCapacity(data.latest.total_capacity);
            }
        } catch (error) {
            this.hud.hideLightning();
        }
    }

    // Start Lightning stats polling (every 5 minutes)
    startLightningPolling() {
        // Prevent duplicate intervals
        if (this.lightningInterval) {
            clearInterval(this.lightningInterval);
            this.lightningInterval = null;
        }

        // Initial fetch
        this.fetchLightningStats();

        // Poll every 5 minutes (300000ms)
        this.lightningInterval = setInterval(() => {
            this.fetchLightningStats();
        }, 300000);
    }

    clearReconnectTimeout() {
        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }
    }

    clearIntervals() {
        if (this.priceInterval) {
            clearInterval(this.priceInterval);
            this.priceInterval = null;
        }
        if (this.blockHeightInterval) {
            clearInterval(this.blockHeightInterval);
            this.blockHeightInterval = null;
        }
        if (this.difficultyInterval) {
            clearInterval(this.difficultyInterval);
            this.difficultyInterval = null;
        }
        if (this.mempoolInterval) {
            clearInterval(this.mempoolInterval);
            this.mempoolInterval = null;
        }
        if (this.lightningInterval) {
            clearInterval(this.lightningInterval);
            this.lightningInterval = null;
        }
    }

    disconnect() {
        this.clearReconnectTimeout();
        this.setOffline(false);
        this.clearIntervals();

        if (this.ws) {
            try {
                this._manualClose = true;
                this.ws.onopen = null;
                this.ws.onmessage = null;
                this.ws.onerror = null;
                this.ws.onclose = null;
                this.ws.close();
            } catch (_) {
                // ignore
            } finally {
                this._manualClose = false;
                this.ws = null;
            }
        }
    }
}
