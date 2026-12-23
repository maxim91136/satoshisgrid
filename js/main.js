/**
 * SATOSHIS GRID - Main Entry Point
 * Initializes the application after splash screen interaction
 */

import { SceneManager } from './scene.js';
import { Grid } from './grid.js';
import { TransactionManager } from './transactions.js';
import { LightCycle } from './light-cycle.js';
import { WebSocketManager } from './websocket.js';
import { AudioManager } from './audio.js';
import { HUD } from './hud.js';
import { Effects } from './effects.js';
import { ShareManager } from './share.js';
import { Ocean } from './ocean.js';
import { Logbook } from './logbook.js';
import { TxTracker } from './tracker.js';
import { radio, mountRadioPickers } from './radio.js';
import { initHome, startHomeLive } from './home.js';
import { initGuide } from './guide.js';
import { initI18n } from './i18n.js';
import { initQualitySwitches } from './quality.js';
import { getRide, setRide } from './ride.js';
import { Game } from './game.js';
import { initAquarium } from './aquarium.js';
import './turnhint.js';
import './docktuck.js';
import { t } from './i18n.js';
import { wildTask } from './logic.js';

class SatoshisGrid {
    constructor() {
        initGuide();
        initI18n();
        initQualitySwitches();
        this.isInitialized = false;
        this.isDestroyed = false;
        this.sceneManager = null;
        this.grid = null;
        this.transactionManager = null;
        this.lightCycle = null;
        this.wsManager = null;
        this.audioManager = null;
        this.hud = null;
        this.effects = null;
        this.shareManager = null;
        this.ocean = null;
        this._rafId = null;

        this._onBeforeUnload = () => this.destroy();
        this._onPageHide = (event) => {
            // Avoid breaking BFCache restores (Safari/iOS) when the page is cached.
            if (event && event.persisted) return;
            this.destroy();
        };
        window.addEventListener('beforeunload', this._onBeforeUnload);
        window.addEventListener('pagehide', this._onPageHide);

        // Check if user has entered before in this session (skip splash on refresh)
        const hasEntered = sessionStorage.getItem('satoshisgrid_entered');
        if (hasEntered) {
            this.skipSplash();
        } else {
            this.setupSplashScreen();
        }
    }

    setupSplashScreen() {
        const splash = document.getElementById('splash');
        const enterBtn = document.getElementById('enter-btn');

        // Ride Mode Selector (prepared for Wild Ride)
        // Ride: CHILLED (calm, default) or WILD (faster); remembered for this tab
        this.selectedRide = getRide();
        const rideOptions = document.querySelectorAll('.ride-option:not(.disabled)');
        rideOptions.forEach(option => {
            option.classList.toggle('active', option.dataset.ride === this.selectedRide);
            const choose = () => {
                document.querySelectorAll('.ride-option').forEach(o => o.classList.remove('active'));
                option.classList.add('active');
                this.selectedRide = setRide(option.dataset.ride);
            };
            // WILD is for older children and grown-ups: a small sum stands in front of it
            option.addEventListener('click', () => {
                if (option.dataset.ride === 'wild' && getRide() !== 'wild') wildGate(choose); else choose();
            });
        });

        // Custom Radio Stream Setup
        this.setupRadioStream();

        // Live strip, track field, upcoming events, options (js/home.js)
        initHome({ onEnter: () => enterBtn.click() });
        // Aquarium mode: always the calm ride, then the usual way in
        initAquarium({ onStart: () => { this.selectedRide = setRide('chilled'); enterBtn.click(); } });

        // Enter Button führt ins Grid (Audio startet erst hier durch User-Klick)
        enterBtn.addEventListener('click', async () => {
            // Read audio preferences from checkboxes
            const musicEnabled = document.getElementById('music-enabled')?.checked ?? true;
            const sfxEnabled = document.getElementById('sfx-enabled')?.checked ?? true;
            const radioEnabled = this.isRadioEnabled();

            sessionStorage.setItem('satoshisgrid_entered', 'true');
            sessionStorage.setItem('satoshisgrid_music', musicEnabled ? 'on' : 'off');
            sessionStorage.setItem('satoshisgrid_sfx', sfxEnabled ? 'on' : 'off');

            splash.classList.add('hidden');
            await this.init();
            if (this.isDestroyed) return;                          // no sea on this device: the card says what to do

            // Start audio now (user click enables AudioContext)
            await this.audioManager.init(this.selectedRide);

            // If radio is enabled, use radio instead of built-in music
            if (radioEnabled) {
                this.audioManager.setMusicEnabled(false); // Disable built-in music
                this.audioManager.setRadioAudio(this.radioAudio); // Pass radio to audio manager
                this.startRadioStream();
            } else {
                this.audioManager.setMusicEnabled(musicEnabled);
            }
            this.audioManager.setSfxEnabled(sfxEnabled);
        });

        // Allow keyboard entry
        document.addEventListener('keydown', (e) => {
            // Typing in a field (TXID, radio URL) must not enter the grid
            const tag = e.target && e.target.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'SUMMARY') return;
            if (e.code === 'Enter' || e.code === 'Space') {
                if (!this.isInitialized) enterBtn.click();
            }
        });
        window.sgReady?.();                                        // a tap from before (js/frueh.js) is carried out now
    }

    // Skip splash for returning users (refresh)
    async skipSplash() {
        const splash = document.getElementById('splash');
        splash.classList.add('hidden');

        // Restore saved audio preferences
        const musicEnabled = sessionStorage.getItem('satoshisgrid_music') !== 'off';
        const sfxEnabled = sessionStorage.getItem('satoshisgrid_sfx') !== 'off';
        const radioEnabled = this.isRadioEnabled();

        // Station tiles in the menu (the start page is skipped)
        this.setupRadioStream();
        // Aquarium mode survives a reload, and its way out works here too
        initAquarium();

        // Start grid immediately
        await this.init();
        if (this.isDestroyed) return;

        // Init audio on first interaction (browser requirement - no user gesture yet)
        const startAudioOnce = async () => {
            if (this.audioManager && !this.audioManager.isInitialized) {
                console.log('🎵 Starting audio on first interaction...');
                await this.audioManager.init(getRide());

                // Handle radio mode
                if (radioEnabled) {
                    this.audioManager.setMusicEnabled(false);
                    this.audioManager.setRadioAudio(this.radioAudio);
                    this.startRadioStream();
                } else {
                    this.audioManager.setMusicEnabled(musicEnabled);
                }
                this.audioManager.setSfxEnabled(sfxEnabled);
            }
            document.removeEventListener('click', startAudioOnce);
            document.removeEventListener('touchstart', startAudioOnce);
            document.removeEventListener('keydown', startAudioOnce);
        };
        document.addEventListener('click', startAudioOnce);
        document.addEventListener('touchstart', startAudioOnce);
        document.addEventListener('keydown', startAudioOnce);
    }

    // Radio: station tiles on the start page and in the menu (js/radio.js)
    setupRadioStream() {
        this.radioAudio = radio.audio;
        mountRadioPickers({ onPick: (choice) => this.applyRadioChoice(choice) });
        // Choosing a station means: radio instead of the built-in soundtrack
        const music = document.getElementById('music-enabled');
        if (music && radio.enabled) music.checked = true;
    }

    // Radio replaces the soundtrack only when music is on at all
    isRadioEnabled() {
        const musicOn = sessionStorage.getItem('satoshisgrid_music') !== 'off' &&
            (document.getElementById('music-enabled')?.checked ?? true);
        return radio.enabled && musicOn;
    }

    // Start radio (called after entering the grid, with a user gesture behind it)
    startRadioStream() {
        if (this.isRadioEnabled()) radio.play();
    }

    // The visitor picked a source. On the start page it starts when diving in; inside the grid it switches live.
    applyRadioChoice(choice) {
        const am = this.audioManager;
        if (!am || !am.isInitialized) return;
        if (choice === 'soundtrack') {
            radio.stop();
            am.setRadioAudio(null);
            am.setMusicEnabled(true);
        } else {
            am.setMusicEnabled(false);
            am.setRadioAudio(radio.audio);
            radio.play();
        }
    }

    async init() {
        if (this.isInitialized) return;
        this.isInitialized = true;

        console.log('🔶 SATOSHIS GRID initializing...');

        try {
            // Initialize Scene (Three.js)
            this.sceneManager = new SceneManager();
            await this.sceneManager.init();

            // Initialize Effects
            this.effects = new Effects(this.sceneManager);

            // Initialize Grid
            this.grid = new Grid(this.sceneManager);

            // Deep ocean around the grid: water, light shafts, plankton, kelp
            this.ocean = new Ocean(this.sceneManager);

            // Initialize Light Cycle
            this.lightCycle = new LightCycle(this.sceneManager, this.effects);

            // Initialize Transaction Manager
            this.transactionManager = new TransactionManager(
                this.sceneManager,
                this.lightCycle,
                this.effects
            );

            // Pilot (steer the manta) and, in the WILD ride, the collecting game
            this.game = new Game({
                sceneManager: this.sceneManager, transactionManager: this.transactionManager,
                lightCycle: this.lightCycle, effects: this.effects, ocean: this.ocean,
                audio: () => this.audioManager
            });

            // Create Audio Manager (init happens after user gesture)
            if (!this.audioManager) {
                this.audioManager = new AudioManager();
            }

            // Initialize HUD
            this.hud = new HUD();

            // Connect audio manager to HUD for keyboard shortcuts
            this.hud.setAudioManager(this.audioManager);

            // Initialize Share (captures WebGL + HUD metrics)
            this.shareManager = new ShareManager(this.sceneManager);
            this.shareManager.init();

            // Initialize WebSocket Connection
            this.wsManager = new WebSocketManager(
                this.transactionManager,
                this.lightCycle,
                this.hud,
                this.audioManager,
                this.effects
            );

            // Logbook (local only) and "track my transaction"
            this.logbook = new Logbook(this.hud);
            this.tracker = new TxTracker({
                hud: this.hud,
                transactionManager: this.transactionManager,
                effects: this.effects,
                logbook: this.logbook
            });
            this.wsManager.logbook = this.logbook;
            this.wsManager.sealife = this.ocean?.sealife;
            this.wsManager.reef = this.ocean?.reef;
            this.wsManager.tracker = this.tracker;

            // Connect to mempool.space (only now: the start page itself opens no outside connection)
            startHomeLive();
            this.wsManager.connect();

            // Show HUD
            document.getElementById('hud').classList.remove('hidden');

            // Start animation loop
            this.animate();

            // Start tracking if the visitor came with a TXID (splash field or #tx=<txid>)
            this.tracker.startFromEntry();

            // Showcase links: #halving and #block play the animation once a few seconds after entering
            const demo = (location.hash || '').toLowerCase();
            if (demo === '#halving' || demo === '#block') {
                setTimeout(() => window.doBlock?.(demo === '#halving' ? 1050000 : 0), 4000);
            }

            console.log('✅ SATOSHIS GRID ready');

        } catch (error) {
            console.error('❌ Initialization failed:', error);
            this.noSea();
        }
    }

    // The sea cannot be drawn here (no WebGL: very old device, graphics switched off): say so instead of a black screen
    noSea() {
        try { this.destroy(); } catch (e) { this.isDestroyed = true; /* half-built parts */ }
        try { sessionStorage.removeItem('satoshisgrid_entered'); } catch (e) { /* storage blocked */ }
        document.getElementById('hud')?.classList.add('hidden');
        const el = document.createElement('div');
        el.className = 'wild-gate no-sea';
        el.innerHTML = `<div class="wild-gate-box" role="alertdialog" aria-labelledby="no-sea-title" aria-describedby="no-sea-text">
            <p class="wild-gate-title" id="no-sea-title">${t('The sea cannot open here')}</p>
            <p class="no-sea-text" id="no-sea-text">${t('This device or browser cannot draw the 3D sea (WebGL is missing or switched off). It works in a current browser on almost every phone, tablet and computer.')}</p>
            <button type="button" class="no-sea-again">${t('Try again')}</button>
            <a class="wild-gate-back" href="${document.documentElement.lang === 'de' ? '/eltern' : '/parents'}">${t('Read what the sea shows')}</a></div>`;
        document.body.appendChild(el);
        const again = el.querySelector('.no-sea-again');
        again.addEventListener('click', () => location.reload());
        again.focus({ preventScroll: true });
    }

    animate() {
        if (this.isDestroyed) return;
        this._rafId = requestAnimationFrame(() => this.animate());

        // After a while in a background tab the first frame would be minutes long: cap it so nothing jumps
        const delta = Math.min(this.sceneManager.clock.getDelta(), 0.1);

        // Update components
        this.grid.update(delta);
        this.ocean.update(delta);
        this.transactionManager.update(delta);
        this.game?.update(delta);
        this.lightCycle.update(delta);
        this.effects.update(delta);

        // Render scene
        this.sceneManager.render();

        // Periodic memory check (every 30 seconds for debugging)
        this.frameCount = (this.frameCount || 0) + 1;
        if (this.frameCount % 1800 === 0) { // ~30 seconds at 60fps
            const info = this.sceneManager.renderer.info;
            console.log(`📊 Memory: ${info.memory.geometries} geo, ${info.memory.textures} tex | Scene: ${this.sceneManager.scene.children.length} | TX: ${this.transactionManager.transactions.length}`);
        }
    }

    destroy() {
        if (this.isDestroyed) return;
        this.isDestroyed = true;

        if (this._rafId) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }

        // Network first (stops intervals/reconnects)
        if (this.wsManager) {
            this.wsManager.disconnect();
            this.wsManager = null;
        }

        if (this.game) { this.game.dispose(); this.game = null; }
        if (this.tracker) { this.tracker.dispose(); this.tracker = null; }
        if (this.logbook) { this.logbook.dispose(); this.logbook = null; }

        // Effects (DOM overlays + timeouts)
        if (this.effects && typeof this.effects.dispose === 'function') {
            this.effects.dispose();
        }
        this.effects = null;

        // Share (modal + listeners)
        if (this.shareManager && typeof this.shareManager.dispose === 'function') {
            this.shareManager.dispose();
        }
        this.shareManager = null;

        // UI handlers
        if (this.hud && typeof this.hud.dispose === 'function') {
            this.hud.dispose();
        }
        this.hud = null;

        if (this.transactionManager && typeof this.transactionManager.dispose === 'function') {
            this.transactionManager.dispose();
        }
        this.transactionManager = null;

        if (this.lightCycle && typeof this.lightCycle.dispose === 'function') {
            this.lightCycle.dispose();
        }
        this.lightCycle = null;

        if (this.grid && typeof this.grid.dispose === 'function') {
            this.grid.dispose();
        }
        this.grid = null;

        if (this.ocean) { this.ocean.dispose(); this.ocean = null; }

        // Audio
        if (this.audioManager && typeof this.audioManager.dispose === 'function') {
            this.audioManager.dispose();
        }
        this.audioManager = null;

        // Three.js
        if (this.sceneManager && typeof this.sceneManager.dispose === 'function') {
            this.sceneManager.dispose();
        }
        this.sceneManager = null;

        window.removeEventListener('beforeunload', this._onBeforeUnload);
        window.removeEventListener('pagehide', this._onPageHide);
        this._onBeforeUnload = null;
        this._onPageHide = null;
    }
}

// Start application
// The gate in front of WILD: a task for about eight and up (times table, or two-digit sums with carrying), not for small children
function wildGate(onPass) {
    const { text: q, right, opts } = wildTask();
    const el = document.createElement('div');
    el.className = 'wild-gate';
    el.innerHTML = `<div class="wild-gate-box" role="dialog" aria-modal="true" aria-labelledby="wild-gate-title"><p class="wild-gate-title" id="wild-gate-title">${t('WILD is for older children and grown-ups')}</p><p class="wild-gate-q">${q} = ?</p><div class="wild-gate-opts">${opts.map((o) => `<button type="button" data-v="${o}">${o}</button>`).join('')}</div><button type="button" class="wild-gate-back">${t('Back')}</button></div>`;
    document.body.appendChild(el);
    const from = document.activeElement;
    el.querySelector('[data-v]').focus({ preventScroll: true });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') el.querySelector('.wild-gate-back').click(); });
    el.addEventListener('click', (e) => {
        const v = e.target.closest('[data-v]')?.dataset.v;
        if (v !== undefined && Number(v) === right) onPass();
        if (v !== undefined || e.target === el || e.target.closest('.wild-gate-back')) { el.remove(); from?.focus?.({ preventScroll: true }); }
    });
}

const app = new SatoshisGrid();

// Export for debugging
window.SatoshisGrid = app;

// Test mempool load display: testLoad(0-4) or testLoadDemo()
window.testLoad = (level) => {
    const levels = [5000, 30000, 75000, 125000, 200000];
    if (app.hud) {
        app.hud.lastCongestionLevel = -1;
        app.hud.updateCongestion(level <= 4 ? levels[level] : level);
    }
};
window.testLoadDemo = () => {
    let i = 0;
    const run = () => window.testLoad(i++ % 5);
    run();
    const id = setInterval(run, 2000);
    setTimeout(() => clearInterval(id), 10000);
};

// Load version from VERSION file
fetch('/VERSION')
    .then(r => r.text())
    .then(v => {
        const shown = 'v' + v.trim();
        for (const id of ['menu-version', 'start-version']) {
            const el = document.getElementById(id);
            if (el) el.textContent = shown;
        }
    })
    .catch(() => {});
