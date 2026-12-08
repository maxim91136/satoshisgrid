/**
 * SATOSHIS GRID - Sea life
 * The ocean's own inhabitants, painted with Gemini: octopuses jetting across the path, sea turtles gliding
 * high above and jellyfish bobbing in the water. They are not transactions, they simply live here.
 * Swimmers cross from one side to the other and then come back the other way; jellyfish drift toward the
 * viewer with the grid floor and wrap around in the fog.
 */

import * as THREE from 'three';
import { createSprite } from './sprite.js';
import { rideSpeed, getRide } from './ride.js';

const Z_FAR = -260, SPAN = 280;
const GRID_SPEED = 2.5;

export class SeaLife {
    constructor(sceneManager, { low = false, small = false } = {}) {
        this.sceneManager = sceneManager;
        this.group = new THREE.Group();
        this.time = 0;
        this.swimmers = [];
        this.jellies = [];
        // CHILLED is the aquarium: the octopus comes by more often and closer. WILD keeps the path clearer.
        const calm = getRide() !== 'wild';
        this.pause = calm ? [18, 14] : [14, 22];
        let seed = 404;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

        const swimmer = (name, opt, n) => {
            for (let i = 0; i < n; i++) {
                const { mesh, material } = createSprite(name, opt);
                const s = {
                    mesh, material, jet: opt.jet, w: opt.width,
                    dir: i % 2 ? 1 : -1, speed: opt.speed * (0.8 + rnd() * 0.4),
                    z: opt.z[0] + rnd() * (opt.z[1] - opt.z[0]), y: opt.y[0] + rnd() * (opt.y[1] - opt.y[0]),
                    phase: rnd() * 6.28, wait: i * opt.gap + rnd() * 6, x: 0, active: false
                };
                mesh.visible = false;
                this.swimmers.push(s);
                this.group.add(mesh);
            }
        };
        // Octopus: swims in jets, head first, the arms trailing
        swimmer('octopus', { width: calm ? 21 : 16, aspect: 473 / 1000, amp: 0.06, beat: 2.2, gain: 1.4, jet: true, speed: 5.5, z: calm ? [-38, -19] : [-44, -24], y: [4, 10], gap: 26 }, calm || low ? 1 : 2);
        // Sea turtle: a slow, steady glide higher up
        swimmer('turtle', { width: 12, aspect: 522 / 800, amp: 0.035, beat: 1.4, gain: 1.3, jet: false, speed: 3.6, z: [-48, -22], y: [9, 15], gap: 38 }, calm || low ? 1 : 2);

        const count = calm ? 4 : low ? 4 : (small ? 6 : 9);
        for (let i = 0; i < count; i++) {
            const w = 3.2 + rnd() * 3.2;
            const { mesh, material } = createSprite('jelly', { width: w, aspect: 760 / 393, amp: 0, gain: 1.15 });
            const side = i % 2 ? 1 : -1;
            // WILD: every second jellyfish drifts in the flight lane and has to be dodged (js/game.js)
            const lane = !calm && i % 2 === 0;
            const j = { mesh, material, w, lane, x: lane ? (rnd() * 2 - 1) * 13 : calm ? side * (5 + rnd() * 12) : side * (9 + rnd() * 46), y: lane || calm ? 3 + rnd() * 7 : 7 + rnd() * 14, z0: Z_FAR + ((i + rnd() * 0.6) / count) * SPAN, phase: rnd() * 6.28 };
            this.jellies.push(j);
            this.group.add(mesh);
        }
        this.drift = 0;
        sceneManager.add(this.group);
    }

    update(delta, real = delta) {
        this.time += delta;
        const t = this.time;

        for (const s of this.swimmers) {
            if (!s.active) {
                s.wait -= delta;
                if (s.wait > 0) continue;
                s.active = true; s.dir = -s.dir; s.x = -s.dir * 75;
                s.mesh.visible = true;
                s.mesh.scale.x = Math.abs(s.mesh.scale.x) * (s.dir > 0 ? -1 : 1);   // artwork looks left
            }
            // Octopus: push, glide, push. Turtle: even pace.
            const beat = s.jet ? Math.pow(Math.max(0, Math.sin(t * 1.5 + s.phase)), 3) : 0;
            s.x += s.dir * s.speed * (s.jet ? 0.35 + beat * 1.9 : 1) * delta;
            const m = s.mesh;
            m.position.set(s.x, s.y + Math.sin(t * 0.5 + s.phase) * 1.2, s.z);
            m.rotation.z = Math.sin(t * 0.5 + s.phase + 1.2) * 0.08 * -s.dir;
            // Touched by the manta: a happy wiggle
            if (s.react > 0) { s.react -= delta; m.rotation.z += Math.sin(t * 11) * 0.22 * Math.min(1, s.react); }
            if (s.jet) m.scale.y = s.w * (473 / 1000) * (1 - beat * 0.1);
            s.material.uniforms.uTime.value = t + s.phase;
            s.material.uniforms.uFade.value = Math.min(1, (75 - Math.abs(s.x)) / 14);
            if (Math.abs(s.x) > 76) { s.active = false; s.mesh.visible = false; s.wait = s.jet ? this.pause[0] + Math.random() * this.pause[1] : 14 + Math.random() * 22; }
        }

        this.drift = (this.drift + real * GRID_SPEED * 0.6 * rideSpeed()) % SPAN;
        for (const j of this.jellies) {
            const z = ((j.z0 + this.drift - Z_FAR) % SPAN + SPAN) % SPAN + Z_FAR;
            const pulse = Math.sin(t * 1.3 + j.phase);
            j.mesh.position.set(j.x + Math.sin(t * 0.21 + j.phase) * 2, j.y + Math.sin(t * 0.33 + j.phase) * 1.6 + pulse * 0.25, z);
            j.mesh.scale.set(j.w * (1 + pulse * 0.05), j.w * (760 / 393) * (1 - pulse * 0.04), 1);
            j.mesh.rotation.z = Math.sin(t * 0.27 + j.phase) * 0.1;
            // Touched by the manta: it lights up and slowly dims again
            if (j.glow > 0) j.glow = Math.max(0, j.glow - delta * 0.7);
            j.material.uniforms.uGain.value = 1.15 + (j.glow || 0) * 1.5;
            // out of the fog far away, gone before the camera
            j.material.uniforms.uFade.value = Math.min(1, Math.max(0, (z - Z_FAR) / 60)) * (1 - Math.min(1, Math.max(0, (z + 14) / 18)));
        }
    }

    dispose() {
        this.sceneManager.remove(this.group);
        this.group.traverse((o) => { o.material?.dispose?.(); });
    }
}
