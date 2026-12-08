/**
 * SATOSHIS GRID - Pilot and game
 * Pilot (both rides): steer the manta with mouse, finger or arrow keys; let go and it flies on by itself.
 * Game (WILD only): the manta is a miner. It gathers the transaction fish and carries them into the next block.
 * Nothing is destroyed: a light pulse calls fish in, the EMP wave calls in a whole swarm. Each real block ends a round.
 */

import * as THREE from 'three';
import { getRide } from './ride.js';
import { t } from './i18n.js';
import { createSprite } from './sprite.js';

const X_RANGE = 15, Y_MAX = 10;
const BEST_KEY = 'satoshisgrid_best';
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
        this._move = (e) => {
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
            this.tx = (e.clientX / window.innerWidth * 2 - 1) * X_RANGE;
            this.ty = THREE.MathUtils.clamp((0.62 - e.clientY / window.innerHeight) * 30, 0, Y_MAX);
            this.last = now;
        };
        this._down = (e) => { if (KEYMAP[e.key]) { this.keys.add(KEYMAP[e.key]); if (e.key.startsWith('Arrow')) e.preventDefault(); } };
        this._up = (e) => { if (KEYMAP[e.key]) this.keys.delete(KEYMAP[e.key]); };
        window.addEventListener('pointermove', this._move, { passive: true });
        window.addEventListener('keydown', this._down);
        window.addEventListener('keyup', this._up);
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
    }

    dispose() {
        window.removeEventListener('pointermove', this._move);
        window.removeEventListener('keydown', this._down);
        window.removeEventListener('keyup', this._up);
    }
}
const KEYMAP = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd' };

function ringTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 60, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.72, 'rgba(160,255,250,0.08)');
    grad.addColorStop(0.86, 'rgba(200,255,255,1)');
    grad.addColorStop(1, 'rgba(120,240,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

export class Game {
    constructor({ sceneManager, transactionManager, lightCycle, effects, ocean, audio }) {
        this.audio = audio || (() => null);
        this.rocks = []; this.rockIn = 6; this.safeT = 0;
        this.sceneManager = sceneManager;
        this.tm = transactionManager;
        this.lc = lightCycle;
        this.effects = effects;
        this.ocean = ocean;
        this.pilot = new Pilot();
        lightCycle.pilot = this.pilot;
        this.wild = getRide() === 'wild';
        this.P = new THREE.Vector3(0, 1, -15);
        this.rings = [];
        this.ringTex = null;
        this.score = 0; this.round = 0; this.streak = 0; this.streakT = 0;
        this.charge = 0; this.cool = 0; this.archT = 0;
        try { this.best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch (e) { this.best = 0; }
        this.buildHud();
        if (this.wild) this.bindActions();
    }

    buildHud() {
        const hint = document.createElement('div');
        hint.className = 'game-hint';
        hint.textContent = t(this.wild ? 'Steer with mouse, finger or arrow keys. Space: light pulse. E: EMP wave. Fly around the stones.' : 'Steer with mouse, finger or arrow keys.');
        document.body.appendChild(hint);
        this.hint = hint;
        setTimeout(() => hint.classList.add('gone'), 9000);
        if (!this.wild) return;

        const el = document.createElement('div');
        el.className = 'game-hud';
        el.innerHTML = `
            <div class="game-stat"><span class="game-label">${t('POINTS')}</span><span class="game-value" data-g="score">0</span></div>
            <div class="game-stat"><span class="game-label">${t('STREAK')}</span><span class="game-value" data-g="mult">×1</span></div>
            <button type="button" class="game-btn" data-g="pulse">${t('PULSE')}</button>
            <button type="button" class="game-btn game-emp" data-g="emp" disabled><span class="game-emp-fill"></span><span class="game-emp-text">EMP</span></button>
            <div class="game-stat"><span class="game-label">${t('BEST')}</span><span class="game-value" data-g="best">${this.best}</span></div>`;
        document.body.appendChild(el);
        this.el = el;
        this.$ = (k) => el.querySelector(`[data-g="${k}"]`);
        const toast = document.createElement('div');
        toast.className = 'game-toast';
        document.body.appendChild(toast);
        this.toastEl = toast;
    }

    bindActions() {
        this._key = (e) => {
            if (e.target?.closest?.('input, textarea, select')) return;
            if (e.code === 'Space') { e.preventDefault(); this.pulse(); }
            else if ((e.key || '').toLowerCase() === 'e') this.emp();
        };
        window.addEventListener('keydown', this._key);
        this._tap = (e) => { if (e.target?.tagName === 'CANVAS') this.pulse(); };
        window.addEventListener('pointerdown', this._tap);
        this.$('pulse').addEventListener('click', () => this.pulse());
        this.$('emp').addEventListener('click', () => this.emp());
        this._block = (e) => this.endRound(e.detail);
        window.addEventListener('sg:block', this._block);
    }

    toast(text, ms = 2600) {
        if (!this.toastEl) return;
        this.toastEl.textContent = text;
        this.toastEl.classList.add('show');
        clearTimeout(this._toastT);
        this._toastT = setTimeout(() => this.toastEl.classList.remove('show'), ms);
    }

    pulse() {
        if (this.cool > 0) return;
        this.cool = 0.45;
        this.audio()?.playPulseSound();
        this.ringTex = this.ringTex || ringTexture();
        const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
            map: this.ringTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide
        }));
        ring.position.copy(this.P);
        ring.userData.t = 0;
        this.sceneManager.add(ring);
        this.rings.push(ring);
    }

    emp() {
        if (this.charge < 1) return;
        this.charge = 0;
        this.audio()?.playEmpSound();
        this.effects.shockwave?.(this.P.z, 0x2ef2ff, this.P.x);
        for (const tx of this.tm.transactions) {
            if (this.catchable(tx) && tx.mesh.position.z > -130 && tx.mesh.position.z < 20) tx.pull = true;
        }
        this.toast(t('EMP WAVE'));
    }

    catchable(tx) { return tx.fish && tx.active && tx.mesh && !tx.pull && !tx.data?.tracked; }

    collect(tx) {
        tx.active = false;
        const medium = tx.type !== 'lightCycle';
        this.streak++; this.streakT = 4;
        this.audio()?.playCollectSound(this.streak);
        const mult = Math.min(5, 1 + Math.floor(this.streak / 10)) * (this.archT > 0 ? 2 : 1);
        this.score += (medium ? 3 : 1) * mult;
        this.round++;
        this.charge = Math.min(1, this.charge + 0.04);
    }

    endRound(block) {
        if (!this.round) return;
        const h = Number(block?.height);
        const head = Number.isFinite(h) && h > 0 ? `${t('BLOCK')} ${h.toLocaleString('en-US')} · ` : '';
        this.audio()?.playBonusSound();
        this.toast(`${head}${this.round} ${t('transactions carried into the block')}`, 6000);
        if (this.score > this.best) {
            this.best = this.score;
            try { localStorage.setItem(BEST_KEY, String(this.best)); } catch (e) { /* storage blocked */ }
            this.$('best').textContent = this.best;
        }
        this.round = 0;
    }

    update(delta) {
        this.pilot.update(delta);
        if (!this.wild) return;
        const bike = this.lc.bike;
        if (bike) this.P.set(bike.position.x, bike.position.y + 1.5, bike.position.z);
        const P = this.P;
        this.cool -= delta;
        if (this.archT > 0) this.archT -= delta;
        if (this.streakT > 0) { this.streakT -= delta; if (this.streakT <= 0) this.streak = 0; }

        // Light pulses fly ahead and call in every fish they touch
        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            const z0 = r.position.z;
            r.userData.t += delta;
            const k = r.userData.t / 1.1;
            r.position.z -= 95 * delta;
            const rad = 3 + k * 9;
            r.scale.setScalar(rad * 2.3);
            r.material.opacity = (1 - k) * 0.9;
            for (const tx of this.tm.transactions) {
                if (!this.catchable(tx)) continue;
                const m = tx.mesh.position;
                if (m.z <= z0 + 1 && m.z >= r.position.z - 1 && Math.hypot(m.x - r.position.x, m.y - r.position.y) < rad + 1.5) tx.pull = true;
            }
            if (k >= 1) { this.sceneManager.remove(r); r.geometry.dispose(); r.material.dispose(); this.rings.splice(i, 1); }
        }

        for (const tx of this.tm.transactions) {
            if (!tx.mesh || !tx.active) continue;
            const m = tx.mesh.position;
            if (tx.whale) {
                if (!tx.greeted && m.distanceTo(P) < 11) { tx.greeted = true; this.score += 10; this.toast(t('WHALE GREETING +10')); this.audio()?.playBonusSound(); }
                continue;
            }
            if (!tx.fish || tx.data?.tracked) continue;
            if (tx.pull) {
                tx.speed = 0;
                m.lerp(P, Math.min(1, delta * 5.5));
                const d = m.distanceTo(P);
                tx.mesh.scale.multiplyScalar(Math.max(0.6, 1 - delta * 2.2));
                if (d < 1.6) this.collect(tx);
            } else if (Math.abs(m.x - P.x) < 6 && Math.abs(m.y - P.y) < 2.6 && Math.abs(m.z - P.z) < 3.5) {
                tx.pull = true;       // the wings sweep it up
            }
        }

        // Drift stones: fly around them. A bump costs only the streak, never the game.
        this.rockIn -= delta; this.safeT -= delta;
        if (this.rockIn <= 0) {
            this.rockIn = 3.5 + Math.random() * 4;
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
            if (this.safeT <= 0 && Math.abs(m.z - P.z) < 2 && Math.abs(m.x - P.x) < 3.6 && Math.abs(m.y - P.y) < 3.2) {
                this.safeT = 2;
                this.streak = 0;
                this.lc.bumpT = 0.6;
                this.audio()?.playBumpSound();
                this.toast(t('BUMP! STREAK LOST'), 1600);
            }
            if (m.z > 40) { this.sceneManager.remove(r.mesh); r.material.dispose(); this.rocks.splice(i, 1); }
        }

        // Through the middle of the whale arch: double points for a while
        for (const it of this.ocean?.landmarks?.items || []) {
            if (it.name !== 'ribs') continue;
            const z = it.mesh.position.z;
            if (it.gz !== undefined && it.gz < P.z && z >= P.z && Math.abs(P.x) < 6) { this.archT = 12; this.toast(t('ARCH BONUS ×2')); this.audio()?.playBonusSound(); }
            it.gz = z;
        }

        // HUD
        const mult = Math.min(5, 1 + Math.floor(this.streak / 10)) * (this.archT > 0 ? 2 : 1);
        if (this._s !== this.score) { this.$('score').textContent = this.score; this._s = this.score; }
        if (this._m !== mult) { this.$('mult').textContent = '×' + mult; this._m = mult; this.$('mult').classList.toggle('hot', mult > 1); }
        const c = Math.round(this.charge * 100);
        if (this._c !== c) {
            this._c = c;
            const b = this.$('emp');
            b.querySelector('.game-emp-fill').style.width = c + '%';
            b.disabled = c < 100;
            b.classList.toggle('ready', c >= 100);
        }
    }

    dispose() {
        this.pilot.dispose();
        if (this._key) window.removeEventListener('keydown', this._key);
        if (this._tap) window.removeEventListener('pointerdown', this._tap);
        if (this._block) window.removeEventListener('sg:block', this._block);
        this.rings.forEach((r) => { this.sceneManager.remove(r); r.geometry.dispose(); r.material.dispose(); });
        this.ringTex?.dispose();
        this.rocks.forEach((r) => { this.sceneManager.remove(r.mesh); r.material.dispose(); });
        this.el?.remove(); this.hint?.remove(); this.toastEl?.remove();
    }
}
