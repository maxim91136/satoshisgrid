/**
 * SATOSHIS GRID - Sea life
 * The ocean's inhabitants, painted with Gemini.
 * Swimmers are real payments: each species stands for one payment range between 0.1 and 10 BTC (SPECIES_BANDS in
 * js/logic.js). When such a payment arrives and its animal is free, it swims by. No payments, no animals.
 * Jellyfish show how full the waiting room (mempool) is: the more payments wait, the more jellyfish.
 * Seahorses, clownfish, crabs and starfish are residents: they live here and are no payment.
 * CHILD: one swimmer at a time with a pause between, close and unhurried. WILD: two at a time, further away.
 */

import * as THREE from 'three';
import { createSprite } from './sprite.js';
import { rideSpeed, getRide } from './ride.js';
import { speciesFor, jelliesFor } from './logic.js';

const Z_FAR = -260, SPAN = 280;
const GRID_SPEED = 2.5;

// width in world units, aspect of the artwork, how it moves
const SWIMMERS = [
    { name: 'octopus', width: 16, aspect: 473 / 1000, amp: 0.06,  beat: 2.2, speed: 5.5, y: [4, 10],  move: 'jet' },
    { name: 'dolphin', width: 10, aspect: 189 / 396,  amp: 0.09,  beat: 5.0, speed: 10,  y: [5, 9],   move: 'leap' },
    { name: 'turtle',  width: 11, aspect: 522 / 800,  amp: 0.035, beat: 1.4, speed: 3.6, y: [8, 14],  move: 'glide' },
    { name: 'orca',    width: 17, aspect: 211 / 425,  amp: 0.06,  beat: 2.0, speed: 6.5, y: [6, 11],  move: 'glide' },
    { name: 'narwhal', width: 14, aspect: 173 / 430,  amp: 0.06,  beat: 2.2, speed: 5.5, y: [5, 10],  move: 'glide' },
    { name: 'thresher',   width: 15, aspect: 322 / 807, amp: 0.08, beat: 2.6, speed: 7.0, y: [5, 10], move: 'glide' },
    { name: 'hammerhead', width: 14, aspect: 358 / 785, amp: 0.07, beat: 2.4, speed: 6.0, y: [4, 9],  move: 'glide' },
    { name: 'whaleshark', width: 22, aspect: 314 / 775, amp: 0.05, beat: 1.4, speed: 4.0, y: [7, 12], move: 'glide' },
    { name: 'seal',       width: 9,  aspect: 289 / 728, amp: 0.08, beat: 3.5, speed: 7.5, y: [5, 10], move: 'leap' },
    { name: 'swordfish',  width: 13, aspect: 351 / 900, amp: 0.06, beat: 4.0, speed: 12,  y: [6, 11], move: 'glide' },
    { name: 'squid',      width: 15, aspect: 314 / 782, amp: 0.05, beat: 2.0, speed: 5.0, y: [5, 11], move: 'jet' },
    { name: 'anglerfish', width: 6,  aspect: 531 / 790, amp: 0.04, beat: 3.0, speed: 2.2, y: [3, 7],  move: 'bob' },
    { name: 'puffer',  width: 5,  aspect: 277 / 385,  amp: 0.05,  beat: 4.0, speed: 2.4, y: [3, 8],   move: 'bob' }
];

export class SeaLife {
    constructor(sceneManager, { low = false, small = false } = {}) {
        this.sceneManager = sceneManager;
        this.group = new THREE.Group();
        this.time = 0;
        const calm = getRide() !== 'wild';
        this.calm = calm;
        this.maxActive = calm || low ? 1 : 2;
        this.zRange = calm ? [-36, -19] : [-46, -26];        // always behind the manta, never in front of it
        this.nextIn = 0;
        let seed = 404;
        const rnd = this.rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

        const order = ['octopus', 'hammerhead', 'dolphin', 'seal', 'thresher', 'turtle', 'anglerfish', 'orca', 'swordfish', 'whaleshark', 'squid', 'narwhal', 'puffer'];
        this.swimmers = order.map((n) => SWIMMERS.find((k) => k.name === n)).map((k) => {
            const { mesh, material } = createSprite(k.name, { width: k.width, aspect: k.aspect, amp: k.amp, beat: k.beat, gain: 1.3 });
            mesh.visible = false;
            this.group.add(mesh);
            return { k, mesh, material, w: k.width, jet: k.move === 'jet', active: false, dir: 1, x: 0, y: 0, z: 0, phase: rnd() * 6.28 };
        });

        // Drifters: jellyfish, seahorses, and crabs on the floor
        this.jellies = [];
        const add = (name, aspect, w, opt) => {
            const { mesh, material } = createSprite(name, { width: w, aspect, amp: 0, gain: 1.15 });
            const d = { name, mesh, material, w, aspect, phase: rnd() * 6.28, ...opt };
            this.jellies.push(d);
            this.group.add(mesh);
        };
        const jellyCount = calm ? 3 : low ? 4 : (small ? 6 : 8);
        for (let i = 0; i < jellyCount; i++) {
            const side = i % 2 ? 1 : -1;
            const lane = !calm && i % 2 === 0;      // WILD: every second jellyfish drifts in the flight lane (js/game.js)
            add('jelly', 760 / 393, 3.2 + rnd() * 3.2, {
                lane, x: lane ? (rnd() * 2 - 1) * 13 : calm ? side * (5 + rnd() * 12) : side * (9 + rnd() * 46),
                y: lane || calm ? 3 + rnd() * 7 : 7 + rnd() * 14, z0: Z_FAR + ((i + rnd() * 0.6) / jellyCount) * SPAN
            });
        }
        for (let i = 0; i < 2; i++) {
            add('seahorse', 482 / 244, 2.6 + rnd() * 0.8, { x: (i ? 1 : -1) * (7 + rnd() * 10), y: 3 + rnd() * 5, z0: Z_FAR + (0.3 + i * 0.5) * SPAN, sway: true });
        }
        for (let i = 0; i < 2; i++) {
            add('crab', 339 / 407, 3.4, { x: (i ? -1 : 1) * (6 + rnd() * 9), y: 0, z0: Z_FAR + (0.1 + i * 0.5) * SPAN, floor: true });
        }
        // Clownfish hover in pairs, starfish rest on the sea floor
        for (let i = 0; i < 2; i++) {
            add('clownfish', 463 / 717, 3.4, { x: (i ? -1 : 1) * (5 + rnd() * 8), y: 2.5 + rnd() * 3, z0: Z_FAR + (0.2 + i * 0.5) * SPAN, sway: true });
            add('starfish', 640 / 670, 3.4, { x: (i ? 1 : -1) * (4 + rnd() * 9), y: 0, z0: Z_FAR + (0.42 + i * 0.5) * SPAN, floor: true, still: true });
        }
        this.drift = 0;
        sceneManager.add(this.group);
        this._load = (e) => this.setLoad(e.detail?.level);
        window.addEventListener('sg:load', this._load);
        this.setLoad(Number(document.documentElement.dataset.load ?? 1));
    }

    // A real payment arrives. If its animal is free (and the sea has room), it swims by and this returns true.
    take(txData) {
        const name = speciesFor(txData?.value);
        if (!name || txData.tracked) return false;
        if (this.nextIn > 0 || this.swimmers.filter((x) => x.active).length >= this.maxActive) return false;
        const s = this.swimmers.find((x) => x.k.name === name);
        if (!s || s.active) return false;
        this.launch(s, txData);
        this.nextIn = this.calm ? 6 + this.rnd() * 5 : 2 + this.rnd() * 3;      // CHILD: a calm pause before the next one
        return true;
    }

    // The waiting room's load (0..4) decides how many jellyfish drift here
    setLoad(level) {
        const jellies = this.jellies.filter((j) => j.name === 'jelly');
        const show = jelliesFor(level, jellies.length);
        jellies.forEach((j, i) => { j.off = i >= show; });
    }

    launch(s, txData) {
        {
            s.tx = txData;
            s.active = true;
            s.dir = this.rnd() < 0.5 ? -1 : 1;
            s.x = -s.dir * 72;
            s.y = s.k.y[0] + this.rnd() * (s.k.y[1] - s.k.y[0]);
            s.z = this.zRange[0] + this.rnd() * (this.zRange[1] - this.zRange[0]);
            s.mesh.visible = true;
            s.mesh.scale.x = Math.abs(s.mesh.scale.x) * (s.dir > 0 ? -1 : 1);   // the artwork looks left
        }
    }

    update(delta, real = delta) {
        this.time += delta;
        const t = this.time;

        this.nextIn -= delta;

        for (const s of this.swimmers) {
            if (!s.active) continue;
            const k = s.k, m = s.mesh;
            let pace = 1, lift = Math.sin(t * 0.5 + s.phase) * 1.2, tilt = Math.sin(t * 0.5 + s.phase + 1.2) * 0.08;
            if (k.move === 'jet') {                     // octopus and squid: push, glide, push
                const beat = Math.pow(Math.max(0, Math.sin(t * 1.5 + s.phase)), 3);
                pace = 0.35 + beat * 1.9;
                m.scale.y = k.width * k.aspect * (1 - beat * 0.1);
            } else if (k.move === 'leap') {             // dolphin: long playful arcs
                const a = t * 1.7 + s.phase;
                lift = Math.sin(a) * 2.6; tilt = Math.cos(a) * 0.32;
            } else if (k.move === 'bob') {              // pufferfish: paddles along, bobbing
                lift = Math.sin(t * 1.6 + s.phase) * 0.7; tilt = Math.sin(t * 1.6 + s.phase) * 0.06;
            }
            s.x += s.dir * k.speed * pace * delta;
            m.position.set(s.x, s.y + lift, s.z);
            m.rotation.z = tilt * -s.dir;
            // Touched by the manta: a happy wiggle
            if (s.react > 0) { s.react -= delta; m.rotation.z += Math.sin(t * 11) * 0.22 * Math.min(1, s.react); }
            s.material.uniforms.uTime.value = t + s.phase;
            s.material.uniforms.uFade.value = Math.min(1, (72 - Math.abs(s.x)) / 14);
            if (Math.abs(s.x) > 73) { s.active = false; s.tx = null; m.visible = false; }
        }

        this.drift = (this.drift + real * GRID_SPEED * 0.6 * rideSpeed()) % SPAN;
        for (const j of this.jellies) {
            const z = ((j.z0 + this.drift - Z_FAR) % SPAN + SPAN) % SPAN + Z_FAR;
            const h = j.w * j.aspect, m = j.mesh;
            if (j.still) {                              // starfish: lies on the floor, turning ever so slowly
                m.position.set(j.x, h * 0.45, z);
                m.rotation.z = Math.sin(t * 0.15 + j.phase) * 0.25;
            } else if (j.floor) {                       // crab: sideways steps over the sea floor
                m.position.set(j.x + Math.sin(t * 0.5 + j.phase) * 3, h * 0.5 + Math.abs(Math.sin(t * 6 + j.phase)) * 0.12, z);
                m.rotation.z = Math.sin(t * 6 + j.phase) * 0.05;
            } else if (j.sway) {                        // seahorse: upright, gently rocking
                m.position.set(j.x + Math.sin(t * 0.3 + j.phase) * 1.2, j.y + Math.sin(t * 0.8 + j.phase) * 0.9, z);
                m.rotation.z = Math.sin(t * 0.8 + j.phase) * 0.12;
            } else {                                    // jellyfish: pulsing bell
                const pulse = Math.sin(t * 1.3 + j.phase);
                m.position.set(j.x + Math.sin(t * 0.21 + j.phase) * 2, j.y + Math.sin(t * 0.33 + j.phase) * 1.6 + pulse * 0.25, z);
                m.scale.set(j.w * (1 + pulse * 0.05), h * (1 - pulse * 0.04), 1);
                m.rotation.z = Math.sin(t * 0.27 + j.phase) * 0.1;
            }
            // Touched by the manta: it lights up and slowly dims again
            if (j.glow > 0) j.glow = Math.max(0, j.glow - delta * 0.7);
            j.material.uniforms.uGain.value = 1.15 + (j.glow || 0) * 1.5;
            // out of the fog far away, gone before the camera; a jellyfish switched off by a quiet waiting room fades out
            j.vis = (j.vis ?? 1) + ((j.off ? 0 : 1) - (j.vis ?? 1)) * Math.min(1, real * 0.5);
            j.mesh.visible = j.vis > 0.02;
            j.material.uniforms.uFade.value = Math.min(1, Math.max(0, (z - Z_FAR) / 60)) * (1 - Math.min(1, Math.max(0, (z + 14) / 18))) * j.vis;
        }
    }

    dispose() {
        window.removeEventListener('sg:load', this._load);
        this.sceneManager.remove(this.group);
        this.group.traverse((o) => { o.material?.dispose?.(); });
    }
}
