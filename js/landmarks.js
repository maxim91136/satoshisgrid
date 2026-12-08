/**
 * SATOSHIS GRID - Landmarks
 * The world beyond the kelp, painted with Gemini in the grid's own style (see assets/lm-*.webp):
 * a whale-skeleton arch that you ride through, glowing coral cities and floating circuit monoliths.
 * Each piece is a camera-facing plate drawn additively (black = see-through), so it reads as light in the water.
 * They drift toward the viewer with the grid floor, fade in out of the fog and fade out before the camera.
 */

import * as THREE from 'three';
import { rideSpeed, getRide } from './ride.js';

const Z_FAR = -320, SPAN = 365;
const GRID_SPEED = 2.5;

// width in world units, image aspect, where the artwork's feet are (fraction from the top)
const KINDS = {
    ribs:     { url: '../assets/lm-ribs.webp',     w: 74, aspect: 720 / 1280, foot: 0.92, x: () => 0,                      lift: 0,  glow: 0.55 },
    coral:    { url: '../assets/lm-coral.webp',    w: 96, aspect: 720 / 1280, foot: 0.97, x: (s, r) => s * (62 + r * 40),   lift: 0,  glow: 0.75 },
    monolith: { url: '../assets/lm-monolith.webp', w: 34, aspect: 893 / 900,  foot: 0.9,  x: (s, r) => s * (40 + r * 34),   lift: 7,  glow: 0.8 }
};

function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

export class Landmarks {
    constructor(sceneManager, { low = false, small = false } = {}) {
        this.sceneManager = sceneManager;
        this.group = new THREE.Group();
        this.time = 0;
        this.drift = 0;
        this.items = [];
        this.textures = [];
        let seed = 77;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

        const order = ['ribs', 'coral', 'monolith', 'coral', 'monolith', 'ribs', 'coral', 'monolith', 'coral'];
        const total = getRide() !== 'wild' ? 5 : low ? 4 : (small ? 6 : order.length);
        const loader = new THREE.TextureLoader();
        const tex = {};
        for (const k of Object.keys(KINDS)) {
            tex[k] = loader.load(new URL(KINDS[k].url, import.meta.url).href, (t) => { t.colorSpace = THREE.SRGBColorSpace; });
            this.textures.push(tex[k]);
        }

        for (let i = 0; i < total; i++) {
            const kind = KINDS[order[i]];
            const h = kind.w * kind.aspect;
            const mat = new THREE.MeshBasicMaterial({
                map: tex[order[i]], transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
                depthWrite: false, fog: false, side: THREE.DoubleSide
            });
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(kind.w, h), mat);
            const side = i % 2 ? 1 : -1;
            mesh.position.x = kind.x(side, rnd());
            mesh.position.y = (kind.foot - 0.5) * h + kind.lift;
            mesh.renderOrder = -1;                       // behind the plants and the glider
            this.items.push({ mesh, kind, name: order[i], z0: Z_FAR + ((i + 0.3 + rnd() * 0.4) / total) * SPAN, y0: mesh.position.y, phase: rnd() * 6.28 });
            this.group.add(mesh);
        }
        sceneManager.add(this.group);
    }

    update(delta, real = delta) {
        this.time += delta;
        this.drift = (this.drift + real * GRID_SPEED * rideSpeed()) % SPAN;
        for (const it of this.items) {
            const z = ((it.z0 + this.drift - Z_FAR) % SPAN + SPAN) % SPAN + Z_FAR;
            it.mesh.position.z = z;
            if (it.kind.lift) it.mesh.position.y = it.y0 + Math.sin(this.time * 0.35 + it.phase) * 0.8;
            // out of the fog far away, gone before it reaches the camera
            it.mesh.material.opacity = it.kind.glow * smooth(Z_FAR, Z_FAR + 140, z) * (1 - smooth(-40, -4, z));
        }
    }

    dispose() {
        this.sceneManager.remove(this.group);
        this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
        this.textures.forEach((t) => t.dispose());
    }
}
