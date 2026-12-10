/**
 * SATOSHIS GRID - HUD (Heads-Up Display)
 * Overlay UI for blockchain stats
 */

// Famous Bitcoin Quotes
const QUOTES = [
    { text: "The Times 03/Jan/2009 Chancellor on brink of second bailout for banks", author: "Genesis Block" },
    { text: "Running bitcoin", author: "Hal Finney, 2009" },
    { text: "If you don't believe it or don't get it, I don't have the time to try to convince you, sorry.", author: "Satoshi Nakamoto" },
    { text: "The root problem with conventional currency is all the trust that's required to make it work.", author: "Satoshi Nakamoto" },
    { text: "Bitcoin is a remarkable cryptographic achievement.", author: "Eric Schmidt" },
    { text: "In cryptography we trust.", author: "Bitcoiner Wisdom" },
    { text: "Not your keys, not your coins.", author: "Bitcoin Proverb" },
    { text: "Stay humble, stack sats.", author: "Bitcoin Proverb" },
    { text: "HODL", author: "GameKyuubi, 2013" },
    { text: "Bitcoin is the first money that is not controlled by an army.", author: "Saifedean Ammous" },
    { text: "The blockchain is an incorruptible digital ledger.", author: "Don Tapscott" },
    { text: "21 million. Forever.", author: "The Protocol" },
    { text: "Tick Tock, Next Block.", author: "Bitcoin Proverb" },
    { text: "Verify, don't trust.", author: "Bitcoin Proverb" },
];

// German wording per quote text (the Genesis block headline and the one-word quotes stay as they are)
const QUOTES_DE = {
    "If you don't believe it or don't get it, I don't have the time to try to convince you, sorry.": "Wenn du es nicht glaubst oder nicht verstehst, habe ich leider keine Zeit, dich zu überzeugen.",
    "The root problem with conventional currency is all the trust that's required to make it work.": "Das Grundproblem herkömmlicher Währungen ist das ganze Vertrauen, das nötig ist, damit sie funktionieren.",
    "Bitcoin is a remarkable cryptographic achievement.": "Bitcoin ist eine bemerkenswerte kryptografische Leistung.",
    "In cryptography we trust.": "Wir vertrauen auf Kryptografie.",
    "Not your keys, not your coins.": "Nicht deine Schlüssel, nicht deine Coins.",
    "Stay humble, stack sats.": "Bleib bescheiden, stapel Sats.",
    "Bitcoin is the first money that is not controlled by an army.": "Bitcoin ist das erste Geld, das keine Armee kontrolliert.",
    "The blockchain is an incorruptible digital ledger.": "Die Blockchain ist ein unbestechliches digitales Kassenbuch.",
    "21 million. Forever.": "21 Millionen. Für immer.",
    "Tick Tock, Next Block.": "Tick Tack, nächster Block.",
    "Verify, don't trust.": "Prüfen, nicht vertrauen."
};
const AUTHORS_DE = { "Bitcoin Proverb": "Bitcoin-Sprichwort", "Bitcoiner Wisdom": "Bitcoiner-Weisheit", "The Protocol": "Das Protokoll" };

import {
    formatNumber, halvingStatus, difficultyDisplay, hashRateEhps, chainSizeGB,
    halvingText, difficultyText, paymentCostText, bigUsdText, SATS_PER_BTC,
    feeRateColor, congestionLevel, lightningBtc, sinceText
} from './logic.js';
import { lastBlockTime } from './blockclock.js';
import { getLang, num, fmtInt } from './i18n.js';

export class HUD {
    constructor() {
        // Cache DOM elements
        this.elements = {
            blockHeight: document.getElementById('block-height'),
            halvingCountdown: document.getElementById('halving-countdown'),
            difficultyAdj: document.getElementById('difficulty-adj'),
            hashRate: document.getElementById('hash-rate'),
            chainSize: document.getElementById('chain-size'),
            btcPrice: document.getElementById('btc-price'),
            mempoolSize: document.getElementById('mempool-size'),
            feeRate: document.getElementById('fee-rate'),
            lightningItem: document.getElementById('lightning-item'),
            lightningCapacity: document.getElementById('lightning-capacity'),
            logoBtn: document.getElementById('logo-btn'),
            sideMenu: document.getElementById('side-menu'),
            menuClose: document.getElementById('menu-close'),
            audioToggle: document.getElementById('audio-toggle'),
            fullscreenToggle: document.getElementById('fullscreen-toggle'),
            txPanel: document.getElementById('tx-panel'),
        };

        this._logoClickHandler = null;
        this._menuCloseClickHandler = null;
        this._docClickHandler = null;
        this._docKeydownHandler = null;
        this._fullscreenClickHandler = null;
        this._fullscreenChangeHandler = null;

        this._quoteStartTimeout = null;
        this._quoteFadeTimeout = null;
        this._quoteNextTimeout = null;
        this._priceColorTimeout = null;

        this.audioManager = null; // Will be set from main.js
        this.currentBlockHeight = null;

        this.setupEventListeners();
        this.setupKeyboardShortcuts();
        this.setupFullscreenToggle();
        this.startClock();
        this.initQuoteSystem();
        this.initLoadingState();
        this.initCongestionDisplay();
        this.initMoreNumbers();

        // Time since the last block (Bitcoin's rhythm), refreshed every 5 s
        this._lastBlockEl = document.getElementById('last-block');
        const tick = () => { if (this._lastBlockEl) this._lastBlockEl.textContent = sinceText(lastBlockTime(), Date.now()); };
        tick();
        this._lastBlockTimer = setInterval(tick, 5000);
    }

    // Set audio manager reference for keyboard shortcuts
    setAudioManager(audioManager) {
        this.audioManager = audioManager;
    }

    setupEventListeners() {
        // Logo click opens side menu
        if (this.elements.logoBtn) {
            this._logoClickHandler = () => {
                this.toggleMenu();
            };
            this.elements.logoBtn.addEventListener('click', this._logoClickHandler);
        }

        // Menu close button
        if (this.elements.menuClose) {
            this._menuCloseClickHandler = () => {
                this.closeMenu();
            };
            this.elements.menuClose.addEventListener('click', this._menuCloseClickHandler);
        }

        // Change ride button - returns to splash screen
        const changeRideBtn = document.getElementById('change-ride');
        if (changeRideBtn) {
            changeRideBtn.addEventListener('click', () => {
                sessionStorage.removeItem('satoshisgrid_entered');
                window.location.reload();
            });
        }

        // Close menu on outside click
        this._docClickHandler = (e) => {
            if (this.elements.sideMenu &&
                !this.elements.sideMenu.classList.contains('hidden') &&
                !this.elements.sideMenu.contains(e.target) &&
                !this.elements.logoBtn.contains(e.target)) {
                this.closeMenu();
            }
        };
        document.addEventListener('click', this._docClickHandler);

    }

    setupKeyboardShortcuts() {
        this._docKeydownHandler = (e) => {
            // Don't trigger shortcuts if typing in an input
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            // If Share modal is open, don't trigger HUD shortcuts (except Escape).
            const shareModal = document.getElementById('share-modal');
            if (shareModal && !shareModal.classList.contains('hidden')) {
                if ((e.key || '').toLowerCase() !== 'escape') return;
            }

            switch (e.key.toLowerCase()) {
                case 'escape':
                    // Close any open panel/menu
                    this.closeMenu();
                    if (this.elements.txPanel) {
                        this.elements.txPanel.classList.add('hidden');
                    }
                    document.getElementById('block-panel')?.classList.add('hidden');
                    document.getElementById('track-panel')?.classList.add('hidden');
                    document.getElementById('log-panel')?.classList.add('hidden');
                    break;
                case 'm':
                    // Toggle music
                    if (this.audioManager) {
                        this.audioManager.toggleMusic();
                    }
                    break;
                case 'x':
                    // Toggle sound effects
                    if (this.audioManager) {
                        this.audioManager.toggleSfx();
                    }
                    break;
                case 'f':
                    // Toggle fullscreen
                    this.toggleFullscreen();
                    break;
            }
        };
        document.addEventListener('keydown', this._docKeydownHandler);
    }

    setupFullscreenToggle() {
        if (this.elements.fullscreenToggle) {
            this._fullscreenClickHandler = () => {
                this.toggleFullscreen();
            };
            this.elements.fullscreenToggle.addEventListener('click', this._fullscreenClickHandler);
        }

        // Update icon on fullscreen change
        this._fullscreenChangeHandler = () => {
            this.updateFullscreenIcon();
        };
        document.addEventListener('fullscreenchange', this._fullscreenChangeHandler);
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log('Fullscreen not available:', err.message);
            });
        } else {
            document.exitFullscreen();
        }
    }

    updateFullscreenIcon() {
        if (this.elements.fullscreenToggle) {
            this.elements.fullscreenToggle.classList.toggle('active', !!document.fullscreenElement);
        }
    }

    toggleMenu() {
        if (this.elements.sideMenu) {
            this.elements.sideMenu.classList.toggle('hidden');
        }
    }

    closeMenu() {
        if (this.elements.sideMenu) {
            this.elements.sideMenu.classList.add('hidden');
        }
    }

    // Update block height display
    updateBlockHeight(height) {
        if (this.elements.blockHeight && height) {
            const formatted = fmtInt(height);
            this.elements.blockHeight.textContent = formatted;
            this.elements.blockHeight.href = `https://mempool.space/block/${height}`;

            // Flash effect on new block
            this.flashElement(this.elements.blockHeight);

            // Update halving countdown
            this.currentBlockHeight = height;
            this.updateHalvingCountdown(height);

            // Update blockchain size (calculated from height)
            this.updateChainSize(height);
        }
    }

    // Update halving countdown display
    updateHalvingCountdown(currentBlock) {
        if (this.elements.halvingCountdown && currentBlock) {
            const status = halvingStatus(currentBlock);

            if (status.halved) {
                this.elements.halvingCountdown.textContent = 'HALVED!';
            } else {
                // In time, not only in blocks: short on phones, with the month on big screens; the blocks in the tooltip
                const tx = halvingText(status.blocksRemaining, getLang());
                this.dual(this.elements.halvingCountdown, tx.s, tx.l);
                this.elements.halvingCountdown.title = `${fmtInt(status.blocksRemaining)} ${getLang() === 'de' ? 'Blöcke' : 'blocks'}`;
            }
            // Color code based on proximity
            this.elements.halvingCountdown.style.color = status.color;
        }
    }

    // Update difficulty adjustment display
    updateDifficultyAdjustment(data) {
        if (this.elements.difficultyAdj && data) {
            // Show progress and expected change, colour by difficulty change
            // The next change and when it comes; the epoch progress stays in the tooltip
            const { text, color } = difficultyDisplay(data);
            const tx = difficultyText(data, getLang());
            this.dual(this.elements.difficultyAdj, tx.s, tx.l);
            this.elements.difficultyAdj.title = `${getLang() === 'de' ? 'Epoche' : 'Epoch'} ${num(text)}`;
            this.elements.difficultyAdj.style.color = color;
        }
    }

    // Update hash rate display
    updateHashRate(hashrate) {
        if (this.elements.hashRate && hashrate) {
            // Convert to EH/s
            this.elements.hashRate.textContent = `${num(hashRateEhps(hashrate))} EH/s`;
        }
    }

    // Update blockchain size display (calculated from block height)
    updateChainSize(blockHeight) {
        if (this.elements.chainSize && blockHeight) {
            this.elements.chainSize.textContent = `≈${num(chainSizeGB(blockHeight))} GB`;
        }
    }

    // Update BTC price display
    updatePrice(price) {
        if (this.elements.btcPrice && price) {
            const formatted = new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
            }).format(price);
            // German: 46.601 $ (point for thousands, sign after the number)
            const shown = getLang() === 'de' ? `${num(formatted.replace('$', ''))} $` : formatted;

            // Check for price change
            const previousPrice = this.elements.btcPrice.dataset.price;
            if (previousPrice) {
                const prev = parseFloat(previousPrice);
                if (price > prev) {
                    this.elements.btcPrice.style.color = '#00ff00';
                } else if (price < prev) {
                    this.elements.btcPrice.style.color = '#ff0000';
                }
                if (this._priceColorTimeout) {
                    clearTimeout(this._priceColorTimeout);
                }
                this._priceColorTimeout = setTimeout(() => {
                    this.elements.btcPrice.style.color = '';
                }, 1000);
            }

            this.elements.btcPrice.textContent = shown;
            this.elements.btcPrice.dataset.price = price;
            this._price = price;
            this.renderFee();
            this.renderLightning();
        }
    }

    // Update mempool size display
    updateMempoolSize(size) {
        if (this.elements.mempoolSize && size != null) {
            const formatted = fmtInt(size);
            this.dual(this.elements.mempoolSize, `${formatted} TX`, `${formatted} TX ${getLang() === 'de' ? 'warten' : 'waiting'}`);
        }
    }

    // Update fee rate display
    updateFeeRate(feeRate) {
        // Only update if we have a valid positive fee rate
        if (this.elements.feeRate && feeRate != null && feeRate > 0) {
            // Color code based on fee level
            this.elements.feeRate.style.color = feeRateColor(feeRate);
            this._feeRate = feeRate;
            this.renderFee();
            this.updateCongestion();
        }
    }

    // Update Lightning Network capacity display
    updateLightningCapacity(capacitySats) {
        if (this.elements.lightningCapacity && this.elements.lightningItem && capacitySats != null && capacitySats > 0) {
            this._lnSats = capacitySats;
            this.renderLightning();
            this.elements.lightningItem.style.display = 'block';
        }
    }

    // Short text for phones, longer for big screens (CSS shows one of them). Built here in the page language.
    dual(el, short, long) {
        el.classList.add('no-i18n');
        el.innerHTML = '';
        for (const [cls, text] of [['v-s', short], ['v-l', long]]) {
            const span = document.createElement('span');
            span.className = cls;
            span.textContent = text;
            el.appendChild(span);
        }
    }

    // Fee: sat/vB, and on big screens what a typical payment costs in dollars
    renderFee() {
        const f = this._feeRate, el = this.elements.feeRate;
        if (!el || !(f > 0)) return;
        const rate = `≈${num(f.toFixed(2))} sat/vB`;
        const cost = paymentCostText(f, this._price, getLang());
        this.dual(el, rate, cost ? `${rate} · ${cost}${getLang() === 'de' ? '/Zahlung' : '/payment'}` : rate);
    }

    // Lightning: BTC, and on big screens its worth in dollars
    renderLightning() {
        const sats = this._lnSats, el = this.elements.lightningCapacity;
        if (!el || !(sats > 0)) return;
        const btc = `LN ${num(lightningBtc(sats))} BTC`;
        const usd = bigUsdText(sats / SATS_PER_BTC * (this._price || 0), getLang());
        this.dual(el, btc, usd ? `${btc} ≈ ${usd}` : btc);
    }

    // Hide Lightning display (on API error)
    hideLightning() {
        if (this.elements.lightningItem) {
            this.elements.lightningItem.style.display = 'none';
        }
    }

    // Flash animation for element
    flashElement(element) {
        element.style.transform = 'scale(1.1)';
        element.style.transition = 'transform 0.2s ease';

        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 200);
    }

    // Real-time clock (optional)
    startClock() {
        // Could add a clock element if desired
    }

    // Values that are still waiting for data ("---") pulse softly until the real number arrives
    initLoadingState() {
        const root = document.getElementById('hud') || document.querySelector('.hud');
        if (!root || typeof MutationObserver === 'undefined') return;
        const mark = (el) => el.classList.toggle('is-loading', /---/.test(el.textContent));
        root.querySelectorAll('.hud-value').forEach(mark);
        this._loadingObserver = new MutationObserver((list) => {
            for (const m of list) {
                const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
                if (el && el.classList && el.classList.contains('hud-value')) mark(el);
            }
        });
        this._loadingObserver.observe(root, { childList: true, characterData: true, subtree: true });
    }

    // Initialize rotating quote system
    initQuoteSystem() {
        // Create quote container
        this.quoteContainer = document.createElement('div');
        this.quoteContainer.className = 'floating-quote';
        this.quoteContainer.style.cssText = `
            position: fixed;
            top: 8%;
            left: 50%;
            transform: translateX(-50%);
            text-align: center;
            pointer-events: none;
            z-index: 50;
            max-width: 70%;
            opacity: 0;
            transition: opacity 2s ease-in-out;
        `;

        this.quoteText = document.createElement('div');
        this.quoteText.style.cssText = `
            font-family: 'JetBrains Mono', monospace;
            font-size: 16px;
            font-style: italic;
            color: rgba(150, 255, 250, 0.62);
            text-shadow: 0 1px 8px rgba(2, 18, 24, 0.9), 0 0 20px rgba(0, 255, 255, 0.2);
            letter-spacing: 1px;
            line-height: 1.6;
            margin-bottom: 12px;
        `;

        this.quoteAuthor = document.createElement('div');
        this.quoteAuthor.style.cssText = `
            font-family: 'JetBrains Mono', monospace;
            font-size: 12px;
            color: rgba(255, 179, 71, 0.7);
            text-shadow: 0 1px 6px rgba(2, 18, 24, 0.9);
            letter-spacing: 2px;
        `;

        this.quoteContainer.appendChild(this.quoteText);
        this.quoteContainer.appendChild(this.quoteAuthor);
        document.body.appendChild(this.quoteContainer);

        // Track shown quotes to avoid immediate repeats
        this.shownQuotes = [];
        this.currentQuoteIndex = -1;

        // Big moments (whale, block) get the stage alone: the quote steps back for a while
        this._quoteHoldUntil = 0;
        this._onBigMoment = () => {
            this._quoteHoldUntil = Date.now() + 14000;
            this.quoteContainer.style.opacity = '0';
            clearTimeout(this._quoteReturn);
            this._quoteReturn = setTimeout(() => {
                if (this.quoteText.textContent) this.quoteContainer.style.opacity = '1';
            }, 14500);
        };
        window.addEventListener('sg:whale', this._onBigMoment);

        // Start rotation after a delay
        this._quoteStartTimeout = setTimeout(() => this.showNextQuote(), 3000);
    }

    showNextQuote() {
        // Pick a random quote (avoid recent ones)
        let nextIndex;
        do {
            nextIndex = Math.floor(Math.random() * QUOTES.length);
        } while (this.shownQuotes.includes(nextIndex) && this.shownQuotes.length < QUOTES.length - 2);

        // Track shown quotes (keep last 5)
        this.shownQuotes.push(nextIndex);
        if (this.shownQuotes.length > 5) {
            this.shownQuotes.shift();
        }

        const quote = QUOTES[nextIndex];
        const de = getLang() === 'de';
        const quoteText = (de && QUOTES_DE[quote.text]) || quote.text;
        const quoteAuthor = (de && AUTHORS_DE[quote.author]) || quote.author;

        // Fade out
        this.quoteContainer.style.opacity = '0';

        // Change quote after fade out
        if (this._quoteFadeTimeout) {
            clearTimeout(this._quoteFadeTimeout);
        }
        this._quoteFadeTimeout = setTimeout(() => {
            this.quoteText.textContent = `"${quoteText}"`;
            this.quoteAuthor.textContent = `— ${quoteAuthor}`;

            // Fade in (unless a big moment is on stage right now)
            if (Date.now() >= this._quoteHoldUntil) this.quoteContainer.style.opacity = '1';
        }, 2000);

        // Schedule next quote (30-45 seconds - longer display time)
        const nextDelay = 30000 + Math.random() * 15000;
        if (this._quoteNextTimeout) {
            clearTimeout(this._quoteNextTimeout);
        }
        this._quoteNextTimeout = setTimeout(() => this.showNextQuote(), nextDelay);
    }

    // Initialize mempool congestion display above horizon
    // CALM shows four numbers (block, last block, price, mempool); "+ more numbers" brings the rest, remembered here
    initMoreNumbers() {
        const btn = document.getElementById('hud-more');
        if (!btn) return;
        const KEY = 'satoshisgrid_hud_full';
        const set = (full) => {
            document.documentElement.classList.toggle('hud-full', full);
            btn.setAttribute('aria-expanded', String(full));
            btn.querySelector('span').textContent = full ? '− fewer numbers' : '+ more numbers';
            try { localStorage.setItem(KEY, full ? '1' : '0'); } catch (e) { /* storage blocked */ }
        };
        let full = false;
        try { full = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage blocked */ }
        set(full);
        btn.addEventListener('click', () => set(!document.documentElement.classList.contains('hud-full')));
    }

    initCongestionDisplay() {
        this.congestionContainer = document.createElement('div');
        this.congestionContainer.className = 'congestion-display';
        this.congestionContainer.style.cssText = `
            position: fixed;
            top: 17%;
            left: 50%;
            transform: translateX(-50%);
            text-align: center;
            pointer-events: none;
            z-index: 50;
            opacity: 0.9;
            padding: 5px 14px;
            border-radius: 999px;
            background: rgba(2, 18, 24, 0.55);
            backdrop-filter: blur(4px);
            text-shadow: 0 1px 6px rgba(2, 18, 24, 0.9);
            font-family: 'JetBrains Mono', monospace;
            font-size: 11px;
            letter-spacing: 3px;
            text-transform: uppercase;
            transition: color 1s ease, opacity 1s ease;
        `;
        document.body.appendChild(this.congestionContainer);
        this.lastCongestionLevel = -1;
    }

    // Update mempool congestion display
    updateCongestion(txCount) {
        if (txCount != null) this._txCount = txCount;
        if (!this.congestionContainer || this._txCount == null) return;

        const { label, color, level } = congestionLevel(this._txCount, this._feeRate);

        // Only update if level changed
        if (level === this.lastCongestionLevel) return;
        this.lastCongestionLevel = level;
        // The sea shows it too: the fuller the waiting room, the more jellyfish (js/sealife.js)
        document.documentElement.dataset.load = String(level);
        window.dispatchEvent(new CustomEvent('sg:load', { detail: { level } }));

        this.congestionContainer.textContent = label;
        this.congestionContainer.style.color = color;
        this.congestionContainer.style.textShadow = `0 1px 6px rgba(2, 18, 24, 0.9), 0 0 20px ${color}40`;
    }

    dispose() {
        if (this._loadingObserver) this._loadingObserver.disconnect();
        if (this._onBigMoment) window.removeEventListener('sg:whale', this._onBigMoment);
        clearTimeout(this._quoteReturn);
        clearInterval(this._lastBlockTimer);
        if (this.elements.logoBtn && this._logoClickHandler) {
            this.elements.logoBtn.removeEventListener('click', this._logoClickHandler);
        }
        if (this.elements.menuClose && this._menuCloseClickHandler) {
            this.elements.menuClose.removeEventListener('click', this._menuCloseClickHandler);
        }
        if (this.elements.fullscreenToggle && this._fullscreenClickHandler) {
            this.elements.fullscreenToggle.removeEventListener('click', this._fullscreenClickHandler);
        }
        if (this._docClickHandler) {
            document.removeEventListener('click', this._docClickHandler);
        }
        if (this._docKeydownHandler) {
            document.removeEventListener('keydown', this._docKeydownHandler);
        }
        if (this._fullscreenChangeHandler) {
            document.removeEventListener('fullscreenchange', this._fullscreenChangeHandler);
        }

        this._logoClickHandler = null;
        this._menuCloseClickHandler = null;
        this._fullscreenClickHandler = null;
        this._fullscreenChangeHandler = null;
        this._docClickHandler = null;
        this._docKeydownHandler = null;

        if (this._quoteStartTimeout) clearTimeout(this._quoteStartTimeout);
        if (this._quoteFadeTimeout) clearTimeout(this._quoteFadeTimeout);
        if (this._quoteNextTimeout) clearTimeout(this._quoteNextTimeout);
        if (this._priceColorTimeout) clearTimeout(this._priceColorTimeout);

        this._quoteStartTimeout = null;
        this._quoteFadeTimeout = null;
        this._quoteNextTimeout = null;
        this._priceColorTimeout = null;

        if (this.quoteContainer && this.quoteContainer.parentNode) {
            this.quoteContainer.parentNode.removeChild(this.quoteContainer);
        }
        this.quoteContainer = null;
        this.quoteText = null;
        this.quoteAuthor = null;

        if (this.congestionContainer && this.congestionContainer.parentNode) {
            this.congestionContainer.parentNode.removeChild(this.congestionContainer);
        }
        this.congestionContainer = null;
    }

    // Format large numbers
    formatNumber(num) {
        return formatNumber(num);
    }

    // Show notification
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;

        // Color based on notification type
        const colors = {
            whale: '#f7931a',
            megawhale: '#ff8800',
            leviathan: '#ff0000',
            achievement: '#ffd700',
            event: '#f7931a',
            info: '#00ffff'
        };
        const color = colors[type] || colors.info;

        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            padding: 16px 32px;
            background: rgba(0, 0, 0, 0.9);
            border: 1px solid ${color};
            color: ${color};
            font-family: var(--font-mono);
            font-size: ${type === 'leviathan' ? '18px' : '14px'};
            letter-spacing: 2px;
            z-index: 1000;
            animation: notification-fade 2s ease-out forwards;
            box-shadow: 0 0 20px ${color}40;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 2000);
    }

    // Show whale alert (3-tier system)
    // tier: 0 = whale, 1 = mega whale, 2 = leviathan
    showWhaleAlert(btcAmount, tier = 0) {
        const formatted = btcAmount.toFixed(2);
        const labels = ['WHALE', 'MEGA WHALE', 'MEGALODON'];
        const types = ['whale', 'megawhale', 'leviathan'];
        this.showNotification(`${labels[tier] || labels[0]}: ${formatted} BTC`, types[tier] || types[0]);
    }
}

// Add notification animation to document (guard to avoid duplicates)
const existingStyle = document.getElementById('notification-style');
if (!existingStyle) {
    const style = document.createElement('style');
    style.id = 'notification-style';
    style.textContent = `
    @keyframes notification-fade {
        0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
        20% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        100% { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
    }
`;
    document.head.appendChild(style);
}
