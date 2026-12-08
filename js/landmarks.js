/**
 * SATOSHIS GRID - Landmarks
 * The world beyond the kelp: whale-skeleton arches, floating monoliths and glowing coral cities.
 * Built from code in the grid's own language (thin neon edges, faint additive faces),
 * cool cyan and violet only, so the warm whales and the orange trail keep the stage.
 * They drift toward the viewer with the grid floor and wrap around far away in the fog.
 */

import * as THREE from 'three';
import { rideSpeed } from './ride.js';

const Z_FAR = -320, SPAN = 365;
const GRID_SPEED = 2.5;

const CYAN = 0x1fe8e0;
const ICE = 0x9ff7ff;
const VIOLET = 0x7a5cff;

function edges(geometry, color, opacity = 0.8) {
    return new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry, 25),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
    );
}

function faces(geometry, color, opacity) {
    return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    }));
}

// A giant rib cage on the sea floor: a spine and arching ribs, you ride past and between them
function ribArch(rnd) {
    const g = new THREE.Group();
    const count = 7 + Math.floor(rnd() * 4);
    const length = count * 3.2;
    const radius = 14 + rnd() * 8;
    const spine = [];
    for (let i = 0; i < count; i++) {
        const z = i * 3.2 - length / 2;
        const r = radius * (0.55 + 0.45 * Math.sin((i / (count - 1)) * Math.PI));
        const pts = [];
        for (let k = 0; k <= 16; k++) {
            const a = (k / 16) * Math.PI;           // half circle over the path
            pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.9, z));
        }
        const rib = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: ICE, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
        g.add(rib);
        spine.push(new THREE.Vector3(0, r * 0.9, z));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(spine),
        new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })));
    return g;
}

// A tall floating slab with a faint inner glow, like an ancient circuit stone
function monolith(rnd) {
    const g = new THREE.Group();
    const w = 3 + rnd() * 3, h = 14 + rnd() * 14, d = 1.2 + rnd();
    const geo = new THREE.BoxGeometry(w, h, d);
    g.add(edges(geo, rnd() > 0.5 ? VIOLET : CYAN, 0.95));
    g.add(faces(geo, VIOLET, 0.06));
    // circuit lines on the front face
    const pts = [];
    for (let i = 0; i < 6; i++) {
        const y = -h / 2 + ((i + 0.5) / 6) * h;
        const x0 = (rnd() - 0.5) * w * 0.7, x1 = (rnd() - 0.5) * w * 0.7;
        pts.push(new THREE.Vector3(x0, y, d / 2 + 0.02), new THREE.Vector3(x1, y, d / 2 + 0.02));
        pts.push(new THREE.Vector3(x1, y, d / 2 + 0.02), new THREE.Vector3(x1, y + h / 7, d / 2 + 0.02));
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: ICE, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })));
    g.userData.float = { base: 12 + rnd() * 8, phase: rnd() * 6.28 };
    return g;
}

// A little city of glowing prisms rising from the floor
function coralCity(rnd) {
    const g = new THREE.Group();
    const n = 9 + Math.floor(rnd() * 8);
    for (let i = 0; i < n; i++) {
        const r = 0.9 + rnd() * 1.6;
        const h = 3 + rnd() * rnd() * 22;
        const geo = new THREE.CylinderGeometry(r * 0.6, r, h, 5 + Math.floor(rnd() * 3));
        const m = new THREE.Group();
        const c = rnd() > 0.35 ? CYAN : VIOLET;
        m.add(edges(geo, c, 0.9));
        m.add(faces(geo, c, 0.07));
        m.position.set((rnd() - 0.5) * 16, h / 2, (rnd() - 0.5) * 16);
        g.add(m);
    }
    return g;
}

export class Landmarks {
    constructor(sceneManager, { low = false, small = false } = {}) {
        this.sceneManager = sceneManager;
        this.group = new THREE.Group();
        this.time = 0;
        this.drift = 0;
        this.items = [];
        let seed = 77;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

        const total = low ? 5 : (small ? 7 : 11);
        const kinds = [ribArch, monolith, coralCity];
        for (let i = 0; i < total; i++) {
            const kind = kinds[i % 3];
            const obj = kind(rnd);
            const side = i % 2 ? 1 : -1;
            const x = side * (34 + rnd() * 50);
            // Rib arches straddle the path now and then, everything else stands to the sides
            obj.position.x = kind === ribArch ? (rnd() - 0.5) * 6 : x;
            const z = Z_FAR + ((i + rnd() * 0.5) / total) * SPAN;
            this.items.push({ obj, z0: z, y0: 0 });
            this.group.add(obj);
        }
        sceneManager.add(this.group);
    }

    update(delta, real = delta) {
        this.time += delta;
        this.drift = (this.drift + real * GRID_SPEED * rideSpeed()) % SPAN;
        for (const it of this.items) {
            const z = ((it.z0 + this.drift - Z_FAR) % SPAN + SPAN) % SPAN + Z_FAR;
            it.obj.position.z = z;
            const f = it.obj.userData.float;
            if (f) {
                it.obj.position.y = f.base + Math.sin(this.time * 0.35 + f.phase) * 1.2;
                it.obj.rotation.y = Math.sin(this.time * 0.1 + f.phase) * 0.3;
            }
        }
    }

    dispose() {
        this.sceneManager.remove(this.group);
        this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    }
}
