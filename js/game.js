/**
 * SATOSHIS GRID - Pilot and game
 * Pilot (both rides): steer the manta with mouse, finger or arrow keys; let go and it flies on by itself.
 * Game (WILD only), in three sentences: eat fish, shoot them into the block, dodge the big ones.
 * The manta is a miner. Fish it flies into follow it as a glowing swarm (the cargo). Space shoots cargo as bolts
 * of light into the tesseract on the horizon; only delivered fish fill the block. Whales, the megalodon and drift
 * stones cannot be eaten: a crash knocks the manta back and scatters its cargo, which can be gathered again.
 * Like a real miner the manta fills a block of limited size (30,000 vB): when it is full, only payments with a better
 * fee per vB still get in and push the cheapest out. Each real Bitcoin block ends a round: fees collected, and fees per
 * minute as the fair record (long and short blocks count alike). The sea grows wilder as the block nears.
 * Nobody dies, there is no game over.
 */

import * as THREE from 'three';
import { getRide } from './ride.js';
import { t, fmtInt, percent } from './i18n.js';
import { createSprite } from './sprite.js';
import { quizSection } from './quiz.js';
import { guessSection, settle } from './guess.js';
import { gardenSection, keepCoral, tellCoral } from './garden.js';
import { tell, meet, mountBook, cardOpen, closeCard, setNarrationHook, setWords, discovered, label } from './storybook.js';
import { resultCardBlob } from './resultcard.js';
import { GAME_BLOCK_VB, fishCargo, packBlock, feesPerMinute, wildness, whaleTier, duelWithMiner, nextStreak } from './logic.js';
import { MantaGrowth } from './growth.js';
import { progress as blockProgress, lastBlockTime } from './blockclock.js';

const X_RANGE = 15, Y_MAX = 10;
const HOWTO_KEY = 'satoshisgrid_howto';       // the WILD how-to was shown once on this device
const TIPS_KEY = 'satoshisgrid_tips';         // one-time tips already given
const BEST_KEY = 'satoshisgrid_best_fpm';   // record: fees per minute (the old record in % no longer means anything)
const ROCK_ASPECT = 2.250;

export class Pilot {
    constructor() {
        this.tx = 0; this.ty = 0;      // target
        this.x = 0; this.y = 0;        // smoothed
        this.vx = 0;
        this.k = 0;                    // 0 = autopilot, 1 = you fly
        this.last = -1e9;
        this.keys = new Set();
        this.hist = [];
        this.steerId = null;
        this._move = (e) => {
            if (e.pointerType !== 'mouse' && this.steerId != null && e.pointerId !== this.steerId) return;   // the second finger does not steer
            // Only the open water steers. Heading for a button (camera, menu) must not drag the manta along:
            // on reaching any control, the manta returns to where it was aimed before the cursor set off.
            if (e.target?.tagName !== 'CANVAS') {
                if (!this.onUi && e.pointerType === 'mouse') {
                    const now = performance.now();
                    const old = this.hist[0];
                    if (old) { this.tx = old.x; this.ty = old.y; }
                    this.hist.length = 0;
                }
                this.onUi = true;
                return;
            }
            this.onUi = false;
            const now = performance.now();
            this.hist.push({ t: now, x: this.tx, y: this.ty });
            while (this.hist.length && now - this.hist[0].t > 1600) this.hist.shift();
            // On touch screens the finger rests on the print below the manta, so the hand never covers it
            const off = e.pointerType === 'mouse' ? 0 : padOffset();
            const r = this.map?.(e.clientX, e.clientY - off);
            if (r) {
                this.tx = THREE.MathUtils.clamp(r.x, -X_RANGE, X_RANGE);
                this.ty = THREE.MathUtils.clamp(r.y, 0, Y_MAX);
            } else {
                this.tx = (e.clientX / window.innerWidth * 2 - 1) * X_RANGE;
                this.ty = THREE.MathUtils.clamp((0.62 - (e.clientY - off) / window.innerHeight) * 30, 0, Y_MAX);
            }
            this.last = now;
        };
        this._down = (e) => {
            if (e.target?.closest?.('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
            const k = KEYMAP[e.code];
            if (k) { this.keys.add(k); if (e.code.startsWith('Arrow')) e.preventDefault(); }
        };
        this._up = (e) => { const k = KEYMAP[e.code]; if (k) this.keys.delete(k); };
        // A key held while switching windows never sends its release: let go of everything
        this._drop = () => { this.keys.clear(); this.steerId = null; };
        this._vis = () => { if (document.hidden) this._drop(); };
        // Only one finger steers: the first one that touches the water. A second finger may tap (shoot) without pulling the manta.
        // A finger that lands on an empty screen (isPrimary) always takes over: if the system swallowed the release of an
        // earlier finger (long press, edge swipe, crash card), its stale id must never lock the manta.
        this._pdown = (e) => {
            if (e.pointerType === 'mouse' || e.target?.tagName !== 'CANVAS') return;
            if (this.steerId == null || e.isPrimary) this.steerId = e.pointerId;
        };
        this._pend = (e) => { if (e.pointerId === this.steerId) this.steerId = null; };
        // No finger left on the glass: nobody steers, whatever the pointer events said
        this._tend = (e) => { if (!e.touches || e.touches.length === 0) this.steerId = null; };
        window.addEventListener('pointermove', this._move, { passive: true });
        window.addEventListener('pointerdown', this._pdown, { passive: true });
        window.addEventListener('pointerup', this._pend, { passive: true });
        window.addEventListener('pointercancel', this._pend, { passive: true });
        window.addEventListener('touchend', this._tend, { passive: true });
        window.addEventListener('touchcancel', this._tend, { passive: true });
        window.addEventListener('keydown', this._down);
        window.addEventListener('keyup', this._up);
        window.addEventListener('blur', this._drop);
        document.addEventListener('visibilitychange', this._vis);
    }

    update(delta) {
        const now = performance.now();
        if (this.keys.size) {
            const sp = 20 * delta;
            if (this.keys.has('l')) this.tx -= sp;
            if (this.keys.has('r')) this.tx += sp;
            if (this.keys.has('u')) this.ty += sp * 0.7;
            if (this.keys.has('d')) this.ty -= sp * 0.7;
            this.tx = THREE.MathUtils.clamp(this.tx, -X_RANGE, X_RANGE);
            this.ty = THREE.MathUtils.clamp(this.ty, 0, Y_MAX);
            this.last = now;
        }
        const idle = (now - this.last) / 1000;
        const want = idle < 5 ? 1 : 0;                       // five quiet seconds: the manta takes over again
        this.k += (want - this.k) * Math.min(1, delta * (want ? 4 : 0.8));
        const px = this.x;
        const f = Math.min(1, delta * 3.2);
        this.x += (this.tx - this.x) * f;
        this.y += (this.ty - this.y) * f;
        this.vx = (this.x - px) / Math.max(delta, 1e-3);
        if (Math.abs(this.vx) > 0.5) this.dir = Math.sign(this.vx);   // the way it went last
    }

    dispose() {
        window.removeEventListener('pointermove', this._move);
        window.removeEventListener('pointerdown', this._pdown);
        window.removeEventListener('pointerup', this._pend);
        window.removeEventListener('pointercancel', this._pend);
        window.removeEventListener('touchend', this._tend);
        window.removeEventListener('touchcancel', this._tend);
        window.removeEventListener('keydown', this._down);
        window.removeEventListener('keyup', this._up);
        window.removeEventListener('blur', this._drop);
        document.removeEventListener('visibilitychange', this._vis);
    }
}
// How far below the manta the finger print sits (screen pixels)
export const padOffset = () => Math.round(THREE.MathUtils.clamp(window.innerHeight * 0.1, 58, 96));
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** One decimal in the page language (4,2 / 4.2). */
const num1 = (x) => { const v = Number(x).toFixed(1); return document.documentElement.lang === 'de' ? v.replace('.', ',') : v; };
/** A short buzz on phones (where the browser allows it): you feel the catch. */
const buzz = (ms) => { if (COARSE) { try { navigator.vibrate?.(ms); } catch (e) { /* not allowed */ } } };
const PRINT = '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">'
    + '<path d="M13 9.5a19 19 0 0 1 22 0"/><path d="M9.5 18a16 16 0 0 1 29 0"/><path d="M15 41c-2.6-4-3.6-8.6-3.6-14a12.6 12.6 0 0 1 25.2 0c0 2.6-.3 4.8-.9 6.8"/>'
    + '<path d="M19.6 43c-2-4-3-8.6-3-15a7.4 7.4 0 0 1 14.8 0c0 6-1 10.4-3 14.6"/><path d="M24 27.5c0 6.2-1 11-3 15.5"/></g></svg>';

const KEYMAP = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd' };

function dotTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(255,255,255,0.5)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}

const MAX_SWARM = 60;        // cargo lights drawn behind the manta (the count itself has no limit)
const PER_BOLT = 3;
const ARM_ASPECT = 3.3129, ARM_W = 4.6;

function pointCloud(tex, color, size, max) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3));
    geo.setDrawRange(0, 0);
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
        map: tex, color, size, sizeAttenuation: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    pts.frustumCulled = false;
    return pts;
}

// A turning spiral of light in the water (code, like all water effects)
function swirlMaterial() {
    return new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uFade: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
            uniform float uTime, uFade; varying vec2 vUv;
            void main() {
                vec2 p = vUv - 0.5;
                float r = length(p) * 2.0, a = atan(p.y, p.x);
                float arms = pow(0.5 + 0.5 * sin(a * 3.0 + log(r + 0.05) * 6.0 + uTime * 3.2), 3.0);
                float ring = smoothstep(1.0, 0.75, r) * smoothstep(0.0, 0.25, r);
                float core = exp(-r * r * 30.0);
                vec3 col = mix(vec3(0.18, 0.95, 1.0), vec3(0.55, 0.45, 1.0), r);
                gl_FragColor = vec4(col * (arms * ring * 0.5 + core * 0.3) * uFade, 1.0);
            }
        `,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
}

export class Game {
    constructor({ sceneManager, transactionManager, lightCycle, effects, ocean, audio }) {
        this.audio = audio || (() => null);
        this.sceneManager = sceneManager;
        this.tm = transactionManager;
        this.lc = lightCycle;
        this.effects = effects;
        this.ocean = ocean;
        this.pilot = new Pilot();
        lightCycle.pilot = this.pilot;
        // Screen point -> where the manta has to be so that it shows exactly there
        const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
        this.pilot.map = (sx, sy) => {
            const bike = this.lc.bike;
            if (!bike) return null;
            ndc.set(sx / window.innerWidth * 2 - 1, 1 - sy / window.innerHeight * 2);
            ray.setFromCamera(ndc, this.sceneManager.camera);
            plane.constant = -bike.position.z;
            if (!ray.ray.intersectPlane(plane, hit)) return null;
            return { x: hit.x, y: hit.y - (bike.position.y - this.pilot.y * this.pilot.k) };
        };
        // The finger print below the manta: where small hands hold it (touch screens only)
        if (COARSE) {
            this.pad = document.createElement('div');
            this.pad.className = 'steer-pad';
            this.pad.innerHTML = PRINT;
            document.body.appendChild(this.pad);
            this.padV = new THREE.Vector3();
        }
        this.wild = getRide() === 'wild';
        this.P = new THREE.Vector3(0, 1, -15);
        this.cargo = 0; this.delivered = 0; this.cool = 0; this.safeT = 0;
        this.hold = [];              // the fish the manta carries, as the miner sees them: { vsize, fee }, best fee per vB first
        this.block = null;           // the block this round fills (see packBlock in js/logic.js)
        this.roundT = 0; this.crashes = 0;
        this.swarm = [];             // positions of the cargo lights (a chain that follows the manta)
        this.loose = [];             // scattered cargo drifting in the water
        this.bolts = [];
        this.rocks = []; this.rockIn = 6;
        this.arms = []; this.armIn = 14;
        this.swirls = []; this.swirlIn = 22;
        try { this.best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch (e) { this.best = 0; }
        this.streak = 0; this.lastEat = -1e9;
        this.buildHud();
        this.growth = new MantaGrowth({ onGrow: (name) => {
            this.toast(`${t('YOUR MANTA GREW')}: ${name}!`, 4200);
            this.audio()?.playBonusSound();
            buzz([30, 40, 30]);
        } });
        setNarrationHook((on) => this.audio()?.duckMusic(on));
        setWords({ size: t('Size'), food: t('Food'), home: t('Home'), wow: t('Did you know?') });
        this.bindHud();
        document.documentElement.dataset.ride = this.wild ? 'wild' : 'calm';   // CALM shows fewer HUD numbers (css)
        this.tex = dotTexture();                    // lights: the cargo (WILD) and the little light an eaten fish sends to the block
        if (!this.wild) this.bindCalm();
        if (this.wild) {
            document.body.classList.add('wild-game');   // the bottom HUD corners make room for the game bar
            this.swarmPts = pointCloud(this.tex, 0x7ff6ff, 1.5, MAX_SWARM);
            this.loosePts = pointCloud(this.tex, 0x7ff6ff, 1.9, MAX_SWARM);
            sceneManager.add(this.swarmPts); sceneManager.add(this.loosePts);
            this.bindActions();
        }
    }

    buildHud() {
        const hint = document.createElement('div');
        hint.className = 'game-hint';
        hint.textContent = t(this.wild ? (COARSE ? 'Eat fish. Tap to shoot them into your block. Dodge everything big.' : 'Eat fish, fast ones pay more. Space shoots them into your block. Dodge everything big.') : COARSE ? 'Put your finger on the print below the manta and pull. Swim into fish to feed your baby manta. Tap an animal to learn about it.' : 'Steer with mouse or finger. Swim into fish to feed your baby manta. Tap an animal to learn about it.');
        document.body.appendChild(hint);
        this.hint = hint;
        setTimeout(() => hint.classList.add('gone'), 10000);
        const toast = document.createElement('div');
        toast.className = 'game-toast';
        document.body.appendChild(toast);
        this.toastEl = toast;
        if (!this.wild) { this.book = mountBook({ title: t('Animal book'), hint: t('Tap a picture to open its card. Shadows are still to find.'), sections: [quizSection({ onStar: () => this.growth?.feed(1), onSound: (right) => this.audio()?.playNote(right ? 5 : 1), muted: () => this.silent() }), guessSection, gardenSection] }); return; }

        const el = document.createElement('div');
        el.className = 'game-hud';
        el.innerHTML = `
            <div class="game-stat"><span class="game-label">${t('CARGO')}</span><span class="game-value" data-g="cargo">0</span></div>
            <button type="button" class="game-btn" data-g="fire">${t('FIRE')}</button>
            <div class="game-fill"><span class="game-label">${t('YOUR BLOCK')}</span>
                <div class="game-bar"><span class="game-bar-fill" data-g="bar"></span><span class="game-bar-text" data-g="pct">${percent(0)}</span></div></div>
            <div class="game-stat"><span class="game-label">${t('POINTS')}</span><span class="game-value" data-g="fees">0</span></div>
            <div class="game-stat g-round"><span class="game-label">${t('ROUND')}</span><span class="game-value" data-g="round">0:00</span></div>
            <div class="game-stat g-best"><span class="game-label">${t('BEST')}</span><span class="game-value" data-g="best">${fmtInt(this.best)}<small> sats/min</small></span></div>
            <button type="button" class="game-help" data-g="help" aria-label="${t('How to play')}">?</button>`;
        document.body.appendChild(el);
        this.el = el;
        this.$ = (k) => el.querySelector(`[data-g="${k}"]`);
        this.$('help').addEventListener('click', (e) => { e.currentTarget.blur(); this.howto(true); });
        // The animal book is shared with CALM: animals you fly past in WILD are found too
        this.book = mountBook({ title: t('Animal book'), hint: t('Tap a picture to open its card. Shadows are still to find.') });
        const bookBtn = document.querySelector('.book-btn');
        if (bookBtn) el.insertBefore(bookBtn, this.$('help'));
        let seen = false;
        try { seen = localStorage.getItem(HOWTO_KEY) === '1'; } catch (e) { /* storage blocked */ }
        if (!seen) setTimeout(() => this.howto(true), 900);
    }

    // How WILD works, in four pictures and one goal. Once on the first start, then behind the "?".
    howto(open) {
        if (!open) { this.howtoEl?.remove(); this.howtoEl = null; return; }
        if (this.howtoEl) return;
        try { localStorage.setItem(HOWTO_KEY, '1'); } catch (e) { /* storage blocked */ }
        const shoot = COARSE ? t('Tap the water') : t('Press Space');
        const steps = [
            ['🐟', t('Eat fish'), t('Every fish is a real payment that is still waiting. It swims along behind you.')],
            ['✦', shoot, t('Your fish fly into your block on the horizon. Only delivered fish count.')],
            ['▦', t('Block full?'), t('Then only fish that pay more per space get in. The cheapest flies out. Real miners do exactly this.')],
            ['🐋', t('Dodge the big ones'), t('Whales, the megalodon and stones scatter your cargo. Fly through it to gather it again.')],
        ];
        const el = document.createElement('div');
        el.className = 'game-howto';
        el.innerHTML = `<div class="howto-card" role="dialog" aria-modal="true" aria-label="${t('How to play WILD')}">
            <div class="howto-kicker">${t('How to play WILD')}</div>
            <p class="howto-goal">${t('You are a miner. Collect as many fees as you can before the next real Bitcoin block is found.')}</p>
            <ol class="howto-steps">${steps.map(([i, h, p]) => `<li><span class="howto-ico">${i}</span><div><b>${h}</b><span>${p}</span></div></li>`).join('')}</ol>
            <p class="howto-foot">${t('The round ends when a real block is found, on average every 10 minutes. Your points are the fees in sats; the record is fees per minute, so short and long rounds are fair.')}</p>
            <button type="button" class="howto-go">${t("Let's go!")}</button></div>`;
        const close = () => { this.howto(false); window.removeEventListener('keydown', key, true); };
        const key = (e) => { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); close(); } };
        el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.howto-go')) close(); });
        window.addEventListener('keydown', key, true);
        document.body.appendChild(el);
        this.howtoEl = el;
        el.querySelector('.howto-go').focus({ preventScroll: true });
    }

    // A tip that comes once, at the moment it helps
    tip(id, text, ms = 3600) {
        let seen = [];
        try { seen = JSON.parse(localStorage.getItem(TIPS_KEY) || '[]'); } catch (e) { seen = []; }
        if (seen.includes(id)) return;
        seen.push(id);
        try { localStorage.setItem(TIPS_KEY, JSON.stringify(seen)); } catch (e) { /* storage blocked */ }
        this.toast(text, ms);
    }

    bindActions() {
        this._key = (e) => {
            if (e.target?.closest?.('input, textarea, select')) return;
            if (e.code === 'Space') { e.preventDefault(); this.fire(); }
        };
        window.addEventListener('keydown', this._key);
        this.onTap(() => this.fire());
        this.$('fire').addEventListener('click', (e) => { e.currentTarget.blur(); this.fire(); });   // blur: Space must not press the button again
        this._block = (e) => this.endRound(e.detail);
        window.addEventListener('sg:block', this._block);
        this._whale = (e) => { if (e.detail?.tier === 2) this.toast(t('MEGALODON! GET OUT OF THE WAY'), 4000); };
        window.addEventListener('sg:whale', this._whale);
    }

    // Every number on the screen explains itself: tap it and its card opens (in both rides)
    bindHud() {
        const MAP = { 'block-height': 'hud-block', 'halving-countdown': 'hud-halving', 'last-block': 'hud-last', 'difficulty-adj': 'hud-difficulty',
            'btc-price': 'hud-price', 'hash-rate': 'hud-hash', 'chain-size': 'hud-chain', 'mempool-size': 'hud-mempool', 'fee-rate': 'hud-fee', 'lightning-capacity': 'hud-ln' };
        this._hud = (e) => {
            const item = e.target.closest?.('.hud-item, .congestion-display');
            if (!item) return;
            const id = item.classList.contains('congestion-display') ? 'hud-mempool' : MAP[item.querySelector('[id]')?.id];
            if (!id) return;
            e.preventDefault(); e.stopPropagation();
            tell(id, { muted: this.silent() });
        };
        document.addEventListener('click', this._hud, true);
        // The same with the keyboard: Tab to a number, Enter or Space opens its card (numbers that are links have both already)
        document.querySelectorAll('.hud .hud-item').forEach((item) => {
            if (item.querySelector('a')) return;
            item.tabIndex = 0;
            item.setAttribute('role', 'button');
        });
        this._hudKey = (e) => {
            if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.matches?.('.hud-item')) return;
            e.preventDefault(); e.stopPropagation();
            e.target.click();
        };
        document.addEventListener('keydown', this._hudKey, true);
    }

    // ---- CHILLED: a calm aquarium for small children. Nothing to read, nothing to lose, one thing at a time. ----
    bindCalm() {
        this.friends = [];
        this.calmCool = 0;
        // The roll follows the hand: steering left rolls left, steering right rolls right (else the way it went last)
        const loop = () => {
            if (this.lc.loopT > 0) return;
            const p = this.pilot, k = p?.keys;
            let d = k?.has('l') && !k.has('r') ? -1 : k?.has('r') && !k.has('l') ? 1 : 0;
            if (!d && p && Math.abs(p.tx - p.x) > 0.4) d = Math.sign(p.tx - p.x);
            this.lc.loopDir = d || p?.dir || 1;
            this.lc.loopT = 1.1; this.audio()?.playLoopSound();
        };
        this._key = (e) => { if (e.code === 'Space' && !e.target?.closest?.('input, textarea, select, button, a')) { e.preventDefault(); loop(); } };
        // Tap something: a voice says what it is, with one sentence about it. Tap the open water: a loop.
        this._tap = (e) => {
            const id = this.pick(e.clientX, e.clientY);
            // A secret: tap Satoshi's stone three times and Satoshi himself tells his idea.
            // Every tap on the stone counts, also the ones that land while its own card is open.
            if (id === 'monolith') {
                const now = performance.now();
                this.stoneTaps = now - (this.stoneAt || 0) < 12000 ? (this.stoneTaps || 0) + 1 : 1;
                this.stoneAt = now;
                if (this.stoneTaps >= 3) { this.stoneTaps = 0; this.say('satoshi', true); return; }
                if (cardOpen()) return;                            // keep the stone's card while the child keeps tapping
            }
            if (cardOpen()) { closeCard(); return; }               // a tap on the water puts the card away
            if (id && id !== 'manta') this.say(id, true, this.paid); else loop();   // the manta is steered, not asked: tapping it rolls it
        };
        this.said = {}; this.quietUntil = 0;
        // A real block was found: its coral grows on the sea floor and goes into the garden
        this._block = (e) => {
            const guessed = settle(e.detail);
            if (guessed) setTimeout(() => this.toast(guessed, 5000), 8500);
            if (!this.ocean?.reef?.grow(e.detail)) return;
            keepCoral(e.detail);
            setTimeout(() => this.toast(t('A new coral is growing'), 4000), 4000);
        };
        window.addEventListener('sg:block', this._block);
        window.addEventListener('keydown', this._key);
        this.onTap(this._tap);
    }

    // A tap is a short touch that stays where it landed. A finger that slides is steering and asks nothing.
    onTap(fn) {
        const downs = new Map();                                   // one entry per finger, so two fingers never mix up
        this._pd = (e) => { if (e.target?.tagName === 'CANVAS') downs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() }); };
        this._pu = (e) => {
            const s = downs.get(e.pointerId);
            downs.delete(e.pointerId);
            if (!s) return;
            const moved = Math.hypot(e.clientX - s.x, e.clientY - s.y), dt = performance.now() - s.t;
            if (moved < 14 && dt < 450) fn(e);
        };
        window.addEventListener('pointerdown', this._pd);
        window.addEventListener('pointerup', this._pu);
    }

    // Keep the finger print under the manta; it rests a little lower than the manta, a bit behind it
    updatePad() {
        const bike = this.lc.bike;
        if (!this.pad || !bike) return;
        const v = this.padV.copy(bike.position).project(this.sceneManager.camera);
        const x = (v.x + 1) / 2 * window.innerWidth, y = (1 - v.y) / 2 * window.innerHeight + padOffset();
        this.pad.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
        this.pad.classList.toggle('flying', this.pilot.k > 0.6);
    }

    // Everything a child can ask about, with its place in the world
    things() {
        const list = [];
        const sl = this.ocean?.sealife;
        for (const s of sl?.swimmers || []) if (s.active) list.push([s.k.name, s.mesh.position, s.w * 0.5, s.tx?.value]);
        for (const j of sl?.jellies || []) if (!j.off) list.push([j.name, j.mesh.position, Math.max(2.5, j.w * 0.8)]);
        for (const tx of this.tm.transactions) {
            if (!tx.mesh || !tx.active) continue;
            if (tx.whale) list.push([tx.whale.kind, tx.mesh.position, tx.whale.height * 1.1, tx.data?.value]);
            else if (tx.fish) list.push([tx.type === 'lightCycle' ? 'fish-small' : 'fish-medium', tx.mesh.position, 2.6, tx.data?.value]);
        }
        if (this.lc.formingBlock) list.push(['block', this.lc.formingBlock.position, 12]);
        if (this.lc.pushingBlock) list.push(['block', this.lc.pushingBlock.position, 4]);
        if (this.lc.bike) list.push(['manta', this.P, 5]);
        return list;
    }

    // Plants, corals, the whale skeleton and Satoshi's stone: asked only when no animal is under the finger (they are big and stand behind everything)
    plants() {
        const list = this.ocean?.reef?.places() ?? [], fl = this.ocean?.flora;
        const names = ['kelp-giant', 'kelp-bladder', 'kelp-feather'];
        for (const p of fl?.plants || []) {
            const pos = fl.placeOf(p, new THREE.Vector3());
            if (pos.z < -2 && pos.z > -150) list.push([names[p.kind], pos, p.h * 0.32]);
        }
        for (const it of this.ocean?.landmarks?.items || []) {
            if (it.mesh.material.opacity > 0.3) list.push([it.name, it.mesh.position, { coral: 22, ribs: 20, monolith: 11 }[it.name]]);
        }
        return list;
    }

    // What is under the finger? The nearest thing on screen, with a generous margin for small hands
    pick(cx, cy) { return this.pickFrom(this.things(), cx, cy) || this.pickFrom(this.plants(), cx, cy); }

    pickFrom(things, cx, cy) {
        const cam = this.sceneManager.camera, v = new THREE.Vector3();
        let best = null, bestD = Infinity;
        let paid = null;
        for (const [id, pos, r, sats] of things) {
            v.copy(pos).project(cam);
            if (v.z > 1) continue;
            const sx = (v.x + 1) / 2 * window.innerWidth, sy = (1 - v.y) / 2 * window.innerHeight;
            const dist = cam.position.distanceTo(pos);
            const px = Math.max(34, r / dist * window.innerHeight * 1.1);     // its size on screen, never smaller than a fingertip
            const d = Math.hypot(sx - cx, sy - cy) / px;
            if (d < 1 && d < bestD) { bestD = d; best = id; paid = sats ?? null; }
        }
        this.paid = paid;      // the real payment behind the animal, for its card
        return best;
    }

    /** Sounds are switched off: the storyteller only speaks when asked. */
    silent() { const a = this.audio(); return !!(a && (a.isMuted || a.isSfxMuted)); }

    // Tapped (full): its card opens, like the sign next to the tank. Met in passing: only the name, as a caption.
    say(id, full, paid = null) {
        if (id.startsWith('reef:')) { tellCoral(this.ocean.reef.items.find((it) => it.name === id)?.block, { muted: this.silent() }); return; }
        const now = performance.now();
        if (full) { tell(id, { muted: this.silent(), paid }); return; }
        if (cardOpen() || now < this.quietUntil || now - (this.said[id] || -1e9) < 30000) return;
        this.said[id] = now;
        this.quietUntil = now + 2500;
        const name = meet(id);
        if (name) this.toast(name, 2200);
    }

    updateCalm(delta) {
        const bike = this.lc.bike;
        if (!bike) return;
        const P = this.P.set(bike.position.x, bike.position.y + 1.1, bike.position.z), C = this.sceneManager.camera.position;
        this.calmCool -= delta;
        // "Touch" = the manta covers the animal on screen
        const covers = (m, rx, ry) => {
            if (m.z > P.z + 4 || m.z < P.z - 60) return false;
            const k = (m.z - C.z) / (P.z - C.z);
            return Math.abs(m.x - (C.x + (P.x - C.x) * k)) < rx * k && Math.abs(m.y - (C.y + (P.y - C.y) * k)) < ry * k;
        };

        // Fish: the manta eats them (whales only sing and nudge it aside)
        for (const tx of this.tm.transactions) {
            if (!tx.mesh || !tx.active) continue;
            const m = tx.mesh.position;
            if (tx.whale) {
                if (!tx.sang && covers(m, tx.whale.height * 1.0, tx.whale.height * 0.5)) {
                    tx.sang = true;                                   // the whale sings and nudges the manta gently aside
                    this.say(tx.whale.kind, false);
                    this.audio()?.playWhaleSong();
                    this.pilot.tx = THREE.MathUtils.clamp(this.pilot.tx + (Math.sign(P.x - m.x) || 1) * 4, -X_RANGE, X_RANGE);
                    this.lc.swirlT = 0.5;
                }
                continue;
            }
            if (!tx.fish || tx.data?.tracked) continue;
            // The manta eats fish: one swims into its mouth, and a little light carries the payment to the block
            if (tx.pull) {
                tx.speed = 0;
                tx.pullT += delta;
                m.lerp(P, Math.min(1, delta * 6));
                tx.mesh.scale.setScalar(tx.pullScale * Math.max(0.3, 1 - tx.pullT * 1.2));
                if (m.distanceTo(P) < 1.5 || tx.pullT > 0.7) this.eatCalm(tx);
            } else if (this.calmCool <= 0 && m.z > P.z - 40 && covers(m, 3, 2.4)) {
                this.calmCool = 0.3;
                tx.pull = true; tx.pullT = 0; tx.pullScale = tx.mesh.scale.x;
            }
        }
        this.updateCalmLights(delta);


        // Jellyfish are chimes: each one lights up and rings its own note
        (this.ocean?.sealife?.jellies || []).forEach((j, i) => {
            if (j.off) return;
            if (!(j.glow > 0.4) && covers(j.mesh.position, j.w * 0.8, j.w * j.aspect * 0.6)) { j.glow = 1; this.audio()?.playNote(i * 2); this.say(j.name, false); }
        });
        // The octopus and the turtle wiggle hello
        for (const s of this.ocean?.sealife?.swimmers || []) {
            if (s.active && !(s.react > 0) && covers(s.mesh.position, s.w * 0.45, s.w * 0.22)) { s.react = 1.6; this.audio()?.playNote(s.jet ? 0 : 3); this.say(s.k.name, false); }
        }
    }

    // CALM: a fish is eaten. A happy note that climbs with a streak, the manta grows, and the payment flies to the block.
    eatCalm(tx) {
        tx.active = false;
        const now = performance.now() / 1000;
        this.streak = nextStreak(this.streak, now - this.lastEat, 2.5);
        this.lastEat = now;
        this.audio()?.playNote(Math.min(7, this.streak));
        buzz(10);
        this.say(tx.type === 'lightCycle' ? 'fish-small' : 'fish-medium', false);
        this.growth?.feed(1);
        if (this.streak > 1 && this.streak % 5 === 0) this.toast(`${this.streak} ${t('FISH IN A ROW!')}`, 1600);
        const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color: 0xaefcff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        light.scale.setScalar(1.8);
        light.position.copy(this.P);
        light.userData = { t: 0, from: this.P.clone() };
        this.sceneManager.add(light);
        (this.calmLights ||= []).push(light);
    }

    updateCalmLights(delta) {
        const goal = this.lc.formingBlock?.position;
        const lights = this.calmLights || [];
        for (let i = lights.length - 1; i >= 0; i--) {
            const b = lights[i];
            b.userData.t += delta / 1.1;
            const u = Math.min(1, b.userData.t);
            if (goal) b.position.lerpVectors(b.userData.from, goal, u * u);
            b.scale.setScalar(1.8 + u * 3);
            if (u >= 1) { this.lc.deliverFlash = 0.5; this.sceneManager.remove(b); b.material.dispose(); lights.splice(i, 1); }
        }
    }

    toast(text, ms = 2600) {
        if (!this.toastEl) return;
        this.toastEl.textContent = text;
        this.toastEl.classList.add('show');
        clearTimeout(this._toastT);
        this._toastT = setTimeout(() => this.toastEl.classList.remove('show'), ms);
    }

    // The end of a round: what you did, what the real miner did, and one thing to learn
    result({ hText, pct, fees, fpm, record, n, real, duel }) {
        this.resultEl?.remove();
        const realFees = Number(real?.extras?.totalFees), pool = real?.extras?.pool?.name;
        const lessons = [
            t('Real miners also take the payments with the best fee per vB first.'),
            t('A block has limited space. That is why fees rise when many people want to pay at once.'),
            t('Nobody knows when the next block comes. On average it takes 10 minutes, sometimes 1, sometimes 40.'),
            t('Besides the fees, the real miner also gets newly created bitcoin: the block reward.'),
        ];
        const lesson = lessons[(this._lesson = ((this._lesson ?? Math.floor(Math.random() * lessons.length)) + 1) % lessons.length)];
        const el = document.createElement('div');
        el.className = 'game-result' + (record ? ' record' : '');
        el.innerHTML = `<div class="res-kicker">${record ? t('NEW RECORD!') : t('ROUND OVER')}</div>
            <div class="res-sub">${hText ? `${t('Real block')} ${hText} ${t('was found.')}` : t('A real block was found.')}</div>
            <div class="res-grid">
                <div><span>${t('Your block')}</span><b>${percent(pct)}</b><small>${fmtInt(n)} ${t('payments')}</small></div>
                <div><span>${t('POINTS')}</span><b>${fmtInt(fees)}</b><small>sats ${t('in fees')}</small></div>
                <div><span>${t('per minute')}</span><b>${fmtInt(fpm)}</b><small>${t('BEST')} ${fmtInt(Math.max(fpm, this.best))}</small></div>
            </div>
            ${duel ? `<div class="res-duel"><div class="duel-row"><span>${t('You')}</span><b>Ø ${num1(duel.mine)} sat/vB</b></div><div class="duel-row"><span>${pool || t('The real miner')}</span><b>Ø ${num1(duel.theirs)} sat/vB</b></div>
                <div class="duel-verdict">${duel.pct >= 100 ? `${t('You beat the real miner!')} ${percent(duel.pct)}` : `${t('You were')} ${percent(duel.pct)} ${t('as good as the real miner.')}`}</div></div>` : ''}
            ${realFees > 0 ? `<p class="res-real">${pool ? `${t('The real miner')} (${pool})` : t('The real miner')} ${t('collected')} ${fmtInt(realFees)} sats ${t('in fees')}.</p>` : ''}
            <p class="res-lesson">${lesson}</p>
            <div class="res-actions"><button type="button" class="res-share">${t('Share')}</button><button type="button" class="res-save">${t('Save image')}</button><span class="res-tap">${t('Tap to keep playing')}</span></div>`;
        const shareText = `${t('My block at SatoshisGrid')}${hText ? ` (${t('BLOCK')} ${hText})` : ''}: ${percent(pct)} ${t('full')}, ${fmtInt(fees)} sats ${t('in fees')}${duel ? `, ${percent(duel.pct)} ${t('as good as')} ${pool || t('the real miner')}` : ''}. ${t('Can you beat it?')}`;
        // The card that travels with the share: your own numbers as a picture (drawn here, nothing leaves the browser)
        const model = {
            site: 'SATOSHISGRID.COM',
            kicker: record ? t('NEW RECORD!') : t('ROUND OVER'),
            record: !!record,
            sub: hText ? `${t('Real block')} ${hText} ${t('was found.')}` : t('A real block was found.'),
            stats: [
                { label: t('Your block'), value: `${percent(pct)}`, small: `${fmtInt(n)} ${t('payments')}` },
                { label: t('POINTS'), value: fmtInt(fees), small: `sats ${t('in fees')}` },
                { label: t('per minute'), value: fmtInt(fpm), small: `${t('BEST')} ${fmtInt(Math.max(fpm, this.best))}` }
            ],
            duel: duel ? {
                mineLabel: t('You'), mineValue: `Ø ${num1(duel.mine)} sat/vB`,
                theirLabel: pool || t('The real miner'), theirValue: `Ø ${num1(duel.theirs)} sat/vB`,
                mineRatio: duel.theirs > 0 ? duel.mine / duel.theirs : 1,
                verdict: duel.pct >= 100 ? `${t('You beat the real miner!')} ${percent(duel.pct)}` : `${t('You were')} ${percent(duel.pct)} ${t('as good as the real miner.')}`
            } : null,
            footer: `${t('Can you beat it?')}  satoshisgrid.com`
        };
        const cardP = resultCardBlob(model).catch(() => null);   // ready by the time the button is pressed
        el.querySelector('.res-share').addEventListener('click', async (e) => {
            e.stopPropagation();
            clearTimeout(this._resT);
            const url = 'https://satoshisgrid.com' + (document.documentElement.lang === 'de' ? '/de' : '/');
            try {
                if (navigator.share) {
                    const data = { text: shareText, url };
                    const blob = await cardP;
                    const file = blob ? new File([blob], 'satoshisgrid-block.png', { type: 'image/png' }) : null;
                    if (file && navigator.canShare?.({ files: [file] })) data.files = [file];
                    await navigator.share(data);
                } else { await navigator.clipboard.writeText(`${shareText} ${url}`); e.target.textContent = t('Copied!'); }
            } catch (err) { /* cancelled */ }
        });
        el.querySelector('.res-save').addEventListener('click', async (e) => {
            e.stopPropagation();
            clearTimeout(this._resT);
            const blob = await cardP;
            if (!blob) return;
            const href = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = href;
            a.download = 'satoshisgrid-block.png';
            a.click();
            setTimeout(() => URL.revokeObjectURL(href), 4000);
            e.target.textContent = t('Saved!');
        });
        el.addEventListener('click', () => el.remove());
        document.body.appendChild(el);
        this.resultEl = el;
        clearTimeout(this._resT);
        this._resT = setTimeout(() => el.remove(), 14000);
    }

    // Shoot cargo into the block on the horizon
    fire() {
        if (this.howtoEl) return;
        if (this.resultEl?.isConnected) { this.resultEl.remove(); return; }
        if (this.cool > 0) return;
        if (this.cargo <= 0) {
            if (!this._emptyT || performance.now() - this._emptyT > 4000) { this._emptyT = performance.now(); this.toast(t('EAT FISH FIRST'), 1500); }
            return;
        }
        this.cool = 0.16;
        const fish = this.hold.splice(0, PER_BOLT);           // the best payers go first
        const n = fish.length;
        this.cargo = this.hold.length;
        this.audio()?.playPulseSound();
        const bolt = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color: 0xaefcff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        bolt.scale.setScalar(2.6);
        bolt.position.copy(this.P);
        bolt.userData = { t: 0, n, fish, from: this.P.clone() };
        this.sceneManager.add(bolt);
        this.bolts.push(bolt);
    }

    eat(tx) {
        tx.active = false;
        this.stow([fishCargo(tx.data)]);
        this.audio()?.playCollectSound(this.cargo);
        this.discover(tx.type === 'lightCycle' ? 'fish-small' : 'fish-medium');
        if (this.wild) this.tip('eat', t(COARSE ? 'GOT ONE! NOW TAP: INTO YOUR BLOCK' : 'GOT ONE! NOW PRESS SPACE: INTO YOUR BLOCK'));
        this.countStreak();
        buzz(12);
    }

    // Fast one after another: a streak. Only for fun, the points stay the real fees.
    countStreak() {
        const now = performance.now() / 1000;
        this.streak = nextStreak(this.streak, now - this.lastEat);
        this.lastEat = now;
        if (this.streak >= 5 && this.streak % 5 === 0) {
            this.toast(`${this.streak}${t('-STREAK!')}`, 1400);
            this.audio()?.playNote(Math.min(7, this.streak / 5 + 2));
            this.lc.deliverFlash = 0.6;
            buzz(25);
        }
    }

    // Seen for the first time: into the animal book, with a small cheer
    discover(id) {
        if (!id || discovered(id)) return;
        meet(id);
        this.toast(`${t('NEW IN THE ANIMAL BOOK')}: ${label(id)}`, 2600);
        this.audio()?.playNote(5);
    }

    // Into the hold, sorted like a miner sorts: the most sats per vB first
    stow(fish) {
        this.hold.push(...fish);
        this.hold.sort((a, b) => b.fee / b.vsize - a.fee / a.vsize);
        this.cargo = this.hold.length;
    }

    // A crash: knocked back, and the cargo scatters into the water (fly through the lights to gather it again)
    crash(awayX, textKey) {
        if (this.safeT > 0) return;
        buzz(70);
        this.streak = 0;
        this.safeT = 2.2;
        this.lc.bumpT = 0.7;
        this.pilot.tx = THREE.MathUtils.clamp(this.pilot.tx + awayX * 9, -X_RANGE, X_RANGE);
        this.pilot.last = performance.now();
        this.audio()?.playBumpSound();
        this.crashes++;
        const lost = this.cargo;
        const fish = this.hold.splice(0);
        this.cargo = 0;
        for (let i = 0; i < Math.min(lost, MAX_SWARM); i++) {
            const a = Math.random() * 6.283, r = 3 + Math.random() * 7;
            this.loose.push({
                p: this.P.clone(), life: 9, fish: i < MAX_SWARM - 1 ? [fish[i]] : fish.slice(i),
                v: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.6 + 1, -14 - Math.random() * 16)
            });
        }
        this.toast(t(lost > 0 ? textKey : 'BUMP!'), 1800);
    }

    endRound(block) {
        const b = this.block;
        const h = Number(block?.height);
        const hText = Number.isFinite(h) && h > 0 ? fmtInt(h) : '';
        if (b && b.items.length) {
            const pct = Math.min(100, Math.round(b.vb / GAME_BLOCK_VB * 100));
            const fpm = feesPerMinute(b.fees, this.roundT);
            const record = fpm > this.best;
            this.audio()?.playBonusSound();
            this.result({ hText, pct, fees: b.fees, fpm, record, n: b.items.length, real: block, duel: duelWithMiner(b, block) });
            if (record) {
                this.best = fpm;
                try { localStorage.setItem(BEST_KEY, String(this.best)); } catch (e) { /* storage blocked */ }
                this.$('best').innerHTML = `${fmtInt(this.best)}<small> sats/min</small>`;
            }
        } else {
            this.toast(`${hText ? `${t('BLOCK')} ${hText} · ` : ''}${t('A REAL BLOCK WAS FOUND: NEW ROUND')}`, 3800);
        }
        if (this.delivered > 0) window.dispatchEvent(new CustomEvent('sg:game', { detail: { delivered: this.delivered } }));
        this.delivered = 0; this.full = false; this.block = null; this.roundT = 0;
        // Light still on its way belonged to the block that just closed
        this.bolts.forEach((x) => { this.sceneManager.remove(x); x.material.dispose(); });
        this.bolts.length = 0;
        this._d = -1;
    }

    update(delta) {
        this.pilot.update(delta);
        this.updatePad();
        this.growth?.update(this.lc.bike, delta);
        if (!this.wild) { this.updateCalm(delta); return; }
        const bike = this.lc.bike;
        if (bike) this.P.set(bike.position.x, bike.position.y + 1.1, bike.position.z);
        const P = this.P, C = this.sceneManager.camera.position;
        this.cool -= delta; this.safeT -= delta; this.roundT += delta;
        const wild = wildness(blockProgress());   // obstacles come closer together as the block nears
        if (bike) bike.visible = !(this.safeT > 0 && Math.floor(this.safeT * 10) % 2 === 0);   // blinks while protected

        // Animals the manta passes close by go into the animal book (checked a few times a second, that is enough)
        this.seeT = (this.seeT || 0) - delta;
        if (this.seeT <= 0) {
            this.seeT = 0.25;
            const near = (m, rx, ry) => {
                if (m.z > P.z + 4 || m.z < P.z - 50) return false;
                const k = (m.z - C.z) / (P.z - C.z);
                return Math.abs(m.x - (C.x + (P.x - C.x) * k)) < rx * k && Math.abs(m.y - (C.y + (P.y - C.y) * k)) < ry * k;
            };
            for (const sw of this.ocean?.sealife?.swimmers || []) if (sw.active && near(sw.mesh.position, sw.w * 0.6 + 3, sw.w * 0.3 + 3)) this.discover(sw.k.name);
            for (const j of this.ocean?.sealife?.jellies || []) if (!j.off && near(j.mesh.position, j.w + 2, j.w + 2)) this.discover(j.name);
            for (const tx of this.tm.transactions) if (tx.whale && tx.active && near(tx.mesh.position, tx.whale.height * 1.6, tx.whale.height)) this.discover(tx.whale.kind);
        }

        // Fish: fly into them to eat them. Whales and the megalodon: stay clear.
        for (const tx of this.tm.transactions) {
            if (!tx.mesh || !tx.active) continue;
            const m = tx.mesh.position;
            if (tx.whale) {
                // A megalodon that passes the manta without a crash on the way counts as dodged
                if (whaleTier(tx.data?.value) === 2) {
                    if (tx._dodge === undefined && m.z > P.z - 30) tx._dodge = this.crashes;
                    if (tx._dodge !== undefined && tx._dodge !== null && m.z > P.z + 12) {
                        if (tx._dodge === this.crashes) { window.dispatchEvent(new CustomEvent('sg:game', { detail: { dodged: 1 } })); this.toast(t('Megalodon Dodged') + '!', 3000); }
                        tx._dodge = null;
                    }
                }
                // Same rule as for fish: what the manta covers on screen, it touches. A whale it touches wins.
                if (m.z < P.z + 3 && m.z > P.z - 7) {
                    const h = tx.whale.height, k = (m.z - C.z) / (P.z - C.z);
                    const dx = m.x - (C.x + (P.x - C.x) * k), dy = m.y - (C.y + (P.y - C.y) * k);
                    if (Math.abs(dx) < h * 1.05 * k && Math.abs(dy) < h * 0.5 * k) this.crash(Math.sign(-dx) || 1, 'CRASH! CARGO SCATTERED');
                }
                continue;
            }
            if (!tx.fish || tx.data?.tracked) continue;
            if (tx.pull) {
                // Caught: it flies to the manta and shrinks a little on the way (never below 60 %), then it is eaten.
                // At the latest after 0.6 s, so a catch is never left hanging in the water.
                tx.speed = 0;
                if (!tx.pullT) { tx.pullT = 0; tx.pullScale = tx.mesh.scale.x; }
                tx.pullT += delta;
                m.lerp(P, Math.min(1, delta * 9));
                tx.mesh.scale.setScalar(tx.pullScale * Math.max(0.6, 1 - tx.pullT * 0.8));
                if (m.distanceTo(P) < 1.5 || tx.pullT > 0.6) this.eat(tx);
            } else if (m.z < P.z + 3 && m.z > P.z - 42) {
                // "Fly over what you see": a fish counts as caught when the manta covers it on screen,
                // that is, when it sits on the line of sight from the camera through the manta.
                const k = (m.z - C.z) / (P.z - C.z);
                if (Math.hypot(m.x - (C.x + (P.x - C.x) * k), (m.y - (C.y + (P.y - C.y) * k)) * 1.3) < 3.4 * k) tx.pull = true;
            }
        }

        // Cargo swarm: a chain of lights behind the manta
        const want = Math.min(MAX_SWARM, this.cargo);
        while (this.swarm.length < want) this.swarm.push(P.clone());
        this.swarm.length = want;
        const sp = this.swarmPts.geometry.attributes.position;
        for (let i = 0; i < want; i++) {
            const lead = i === 0 ? P : this.swarm[i - 1];
            const s = this.swarm[i];
            s.x += (lead.x - s.x) * Math.min(1, delta * 9);
            s.y += (lead.y + Math.sin(performance.now() * 0.004 + i) * 0.25 - s.y) * Math.min(1, delta * 9);
            s.z = P.z + 2.2 + i * 0.55;
            sp.setXYZ(i, s.x, s.y, s.z);
        }
        sp.needsUpdate = true;
        this.swarmPts.geometry.setDrawRange(0, want);

        // Scattered cargo drifts and can be gathered again
        const lp = this.loosePts.geometry.attributes.position;
        let k = 0;
        for (let i = this.loose.length - 1; i >= 0; i--) {
            const o = this.loose[i];
            o.life -= delta;
            o.p.addScaledVector(o.v, delta);
            o.v.x *= 1 - delta * 1.5; o.v.y *= 1 - delta * 1.5;
            o.v.z += (12 - o.v.z) * delta * 1.2;                  // first flung ahead, then drifting back to you
            if (this.safeT < 1.2 && Math.abs(o.p.x - P.x) < 4.5 && Math.abs(o.p.y - P.y) < 2.6 && Math.abs(o.p.z - P.z) < 2.5) {
                this.stow(o.fish); this.audio()?.playCollectSound(this.cargo);
                this.loose.splice(i, 1); continue;
            }
            if (o.life <= 0 || o.p.z > 30) { this.loose.splice(i, 1); continue; }
            if (k < MAX_SWARM) lp.setXYZ(k++, o.p.x, o.p.y, o.p.z);
        }
        lp.needsUpdate = true;
        this.loosePts.geometry.setDrawRange(0, k);

        // Bolts of light fly into the tesseract on the horizon
        const goal = this.lc.formingBlock?.position;
        for (let i = this.bolts.length - 1; i >= 0; i--) {
            const b = this.bolts[i];
            b.userData.t += delta / 0.75;
            const u = Math.min(1, b.userData.t);
            if (goal) b.position.lerpVectors(b.userData.from, goal, u * u);
            b.scale.setScalar(2.6 + u * 5);
            if (u >= 1) {
                this.delivered += b.userData.n;
                this.block = packBlock(this.block, b.userData.fish || []).block;
                this.lc.deliverFlash = 1;
                this.sceneManager.remove(b); b.material.dispose(); this.bolts.splice(i, 1);
                this.tip('deliver', t('IN! EVERY FISH BRINGS ITS FEE AS POINTS'));
                this.growth?.feed(b.userData.n);
                if (!this.full && this.block.vb >= GAME_BLOCK_VB * 0.97) {
                    this.full = true;
                    this.audio()?.playBonusSound();
                    this.toast(t('BLOCK FULL! NOW ONLY BETTER FEES GET IN'), 4500);
                    window.dispatchEvent(new CustomEvent('sg:game', { detail: { full: 1 } }));
                }
            }
        }

        // Jellyfish in the lane sting a little: same bump as a stone
        for (const j of this.ocean?.sealife?.jellies || []) {
            if (!j.lane || j.off) continue;   // a jellyfish faded out with a quiet waiting room does not sting
            const m = j.mesh.position;
            if (m.z < P.z + 2 && m.z > P.z - 4) {
                const k = (m.z - C.z) / (P.z - C.z);
                if (Math.hypot(m.x - (C.x + (P.x - C.x) * k), (m.y - (C.y + (P.y - C.y) * k)) * 0.6) < j.w * 0.7 * k) this.crash(Math.sign(P.x - m.x) || 1, 'OUCH! CARGO SCATTERED');
            }
        }

        // Drift stones
        this.rockIn -= delta;
        if (this.rockIn <= 0) {
            this.rockIn = (3.5 + Math.random() * 4) * wild;
            const { mesh, material } = createSprite('rock', { width: 3.2, aspect: ROCK_ASPECT, amp: 0, gain: 1.25 });
            mesh.position.set((Math.random() * 2 - 1) * 13, 2.5 + Math.random() * 7, -210);
            mesh.userData.spin = (Math.random() - 0.5) * 0.8;
            this.sceneManager.add(mesh);
            this.rocks.push({ mesh, material });
        }
        for (let i = this.rocks.length - 1; i >= 0; i--) {
            const r = this.rocks[i], m = r.mesh.position;
            m.z += 26 * delta;
            r.mesh.rotation.z += r.mesh.userData.spin * delta;
            if (Math.abs(m.z - P.z) < 2 && Math.abs(m.x - P.x) < 3.2 && Math.abs(m.y - P.y) < 3.2) this.crash(Math.sign(P.x - m.x) || 1, 'CRASH! CARGO SCATTERED');
            if (m.z > 40) { this.sceneManager.remove(r.mesh); r.material.dispose(); this.rocks.splice(i, 1); }
        }

        // Kraken arm: rises out of the sea floor ahead and waves. Fly around it.
        this.armIn -= delta;
        if (this.armIn <= 0) {
            this.armIn = (11 + Math.random() * 9) * wild;
            const { mesh, material } = createSprite('arm', { width: ARM_W, aspect: ARM_ASPECT, amp: 0, gain: 1.25 });
            mesh.position.set((Math.random() * 2 - 1) * 12, 0, -200);
            mesh.userData = { h: ARM_W * ARM_ASPECT * (0.75 + Math.random() * 0.3), phase: Math.random() * 6, flip: Math.random() < 0.5 ? -1 : 1 };
            this.sceneManager.add(mesh);
            this.arms.push({ mesh, material });
        }
        for (let i = this.arms.length - 1; i >= 0; i--) {
            const a = this.arms[i], m = a.mesh.position, u = a.mesh.userData;
            m.z += 26 * delta;
            const grow = THREE.MathUtils.smoothstep(m.z, -150, -70);          // comes up as it gets closer
            const top = u.h * grow;
            a.mesh.scale.set(ARM_W * u.flip, Math.max(0.01, top), 1);
            m.y = top / 2;
            a.mesh.rotation.z = Math.sin(performance.now() * 0.002 + u.phase) * 0.12 * grow;
            a.material.uniforms.uFade.value = 1 - Math.min(1, Math.max(0, (m.z + 8) / 10));
            if (Math.abs(m.z - P.z) < 2 && Math.abs(m.x - P.x) < 3.4 && P.y < top + 0.8) this.crash(Math.sign(P.x - m.x) || 1, 'CAUGHT YOU! CARGO SCATTERED');
            if (m.z > 6) { this.sceneManager.remove(a.mesh); a.material.dispose(); this.arms.splice(i, 1); }
        }

        // Current swirl: pulls the manta toward its middle. Steer against it; in the middle the cargo is whirled away.
        this.swirlIn -= delta;
        if (this.swirlIn <= 0) {
            this.swirlIn = (16 + Math.random() * 12) * wild;
            const mat = swirlMaterial();
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
            mesh.scale.setScalar(15);
            mesh.position.set((Math.random() * 2 - 1) * 10, 3 + Math.random() * 5, -200);
            this.sceneManager.add(mesh);
            this.swirls.push({ mesh, material: mat });
        }
        for (let i = this.swirls.length - 1; i >= 0; i--) {
            const w = this.swirls[i], m = w.mesh.position;
            m.z += 22 * delta;
            w.material.uniforms.uTime.value += delta;
            w.material.uniforms.uFade.value = Math.min(1, (m.z + 200) / 60) * (1 - Math.min(1, Math.max(0, (m.z + 6) / 10)));
            const dz = Math.abs(m.z - P.z);
            if (dz < 16) {
                const dx = m.x - P.x, dy = m.y - P.y, d = Math.hypot(dx, dy);
                if (d < 9) {
                    const pull = (1 - dz / 16) * (1 - d / 9) * 16 * delta;
                    this.pilot.x += Math.sign(dx) * pull; this.pilot.y += Math.sign(dy) * pull * 0.5;
                    this.lc.swirlT = 0.3;
                    if (d < 2.2 && dz < 2) this.crash(0, 'WHIRL! CARGO SCATTERED');
                }
            }
            if (m.z > 8) { this.sceneManager.remove(w.mesh); w.mesh.geometry.dispose(); w.material.dispose(); this.swirls.splice(i, 1); }
        }

        // HUD
        if (this._c !== this.cargo) { this._c = this.cargo; this.$('cargo').textContent = this.cargo; this.$('fire').classList.toggle('armed', this.cargo > 0); }
        // Round clock: time since the last real block (that is when this round began)
        const since = lastBlockTime() ? (Date.now() - lastBlockTime()) / 1000 : this.roundT;
        const sec = Math.max(0, Math.floor(since));
        if (this._r !== sec) {
            this._r = sec;
            const m = Math.floor(sec / 60);
            this.$('round').textContent = m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h` : `${m}:${String(sec % 60).padStart(2, '0')}`;
            this.$('round').classList.toggle('hot', sec >= 600);
        }
        const fees = this.block?.fees || 0;
        if (this._d !== fees) {
            this._d = fees;
            const pct = Math.min(100, Math.round((this.block?.vb || 0) / GAME_BLOCK_VB * 100));
            this.$('bar').style.width = pct + '%';
            this.$('pct').textContent = percent(pct);
            this.$('fees').innerHTML = `${fmtInt(fees)}<small> sats</small>`;
        }
    }

    dispose() {
        this.pilot.dispose();
        if (this.lc.bike) this.lc.bike.visible = true;   // never leave the manta hidden mid-blink
        if (this._hud) document.removeEventListener('click', this._hud, true);
        if (this._hudKey) document.removeEventListener('keydown', this._hudKey, true);
        if (this._key) window.removeEventListener('keydown', this._key);
        if (this._pd) window.removeEventListener('pointerdown', this._pd);
        if (this._pu) window.removeEventListener('pointerup', this._pu);
        this.pad?.remove();
        if (this._block) window.removeEventListener('sg:block', this._block);
        if (this._whale) window.removeEventListener('sg:whale', this._whale);
        for (const o of [this.swarmPts, this.loosePts]) if (o) { this.sceneManager.remove(o); o.geometry.dispose(); o.material.dispose(); }
        this.bolts.forEach((b) => { this.sceneManager.remove(b); b.material.dispose(); });
        this.rocks.forEach((r) => { this.sceneManager.remove(r.mesh); r.material.dispose(); });
        [...this.arms, ...this.swirls].forEach((r) => { this.sceneManager.remove(r.mesh); r.material.dispose(); });
        this.tex?.dispose();
        this.el?.remove(); this.hint?.remove(); this.toastEl?.remove(); this.book?.remove();
        this.howtoEl?.remove(); this.resultEl?.remove(); clearTimeout(this._resT);
        (this.calmLights || []).forEach((b) => { this.sceneManager.remove(b); b.material.dispose(); });
        this.growth?.dispose(this.lc.bike);
        document.body.classList.remove('wild-game');
    }
}
