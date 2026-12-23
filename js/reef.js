/**
 * SATOSHIS GRID - The block reef (CALM ride)
 * On the sea floor stands one coral for each of the last real blocks (js/coral.js grows it from the block's hash).
 * They drift by with the floor. When a new block is found, a new coral grows up in front of the visitor and takes the
 * place of the oldest one. Without real blocks there are no corals: nothing here is made up.
 */

import * as THREE from 'three';
import { growCoral, colourAt, isHash } from './coral.js';
import { rideSpeed } from './ride.js';

const Z_NEAR = 45, SPAN = 320, GRID_SPEED = 2.5;
const TALL = 11;              // the tallest coral, in world units
const GROW_S = 7, RISE_S = 1.6;
const FOG = -220;             // further away nothing can be seen
const BEHIND = 38;            // the camera stands at 30; a wide coral still shows at the edge just in front of it

// A round twig. Thickness and colour run on from one twig into the next, so that a branch has no joints
const TWIG = new THREE.CylinderGeometry(1, 1, 1, 9, 1, true);
// Like the painted plants around it: dark inside, a glowing edge, small points of light on the skin
function paint(shader) {
    shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 footColour;\nattribute float taper;\nvarying vec3 vBody, vSide;\nvarying vec2 vSkin;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
            float up = position.y + 0.5;
            transformed.xz *= mix(1.0, taper, up);
            vBody = mix(footColour, instanceColor, up);
            vSide = normalMatrix * mat3(instanceMatrix) * vec3(normal.x, 0.0, normal.z);
            vSkin = vec2(uv.x * 7.0, up * 4.0 + float(gl_InstanceID) * 0.37);`);
    shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vBody, vSide;\nvarying vec2 vSkin;')
        .replace('#include <color_fragment>', `
            vec3 side = normalize(vSide);
            float edge = pow(1.0 - abs(side.z), 1.6), light = 0.5 + 0.5 * dot(side, normalize(vec3(-0.5, 0.7, 0.5)));
            vec2 cell = floor(vSkin), at = fract(vSkin) - 0.5;
            float dot1 = step(0.55, fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5)) * smoothstep(0.26, 0.05, length(at)) * smoothstep(0.45, 0.15, fwidth(vSkin.y));   // too small to see: left out
            diffuseColor.rgb = vBody * (0.08 + 0.2 * light + 0.55 * edge) + (vBody * 0.5 + 0.12) * dot1 * (1.0 - edge);`);
}
const UP = new THREE.Vector3(0, 1, 0);

export class Reef {
    constructor(sceneManager, { low = false } = {}) {
        this.sceneManager = sceneManager;
        this.group = new THREE.Group();
        this.max = low ? 4 : 8;
        this.items = [];
        this.time = 0;
        this.reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        this.twigMat = new THREE.MeshBasicMaterial();
        this.twigMat.onBeforeCompile = paint;
        this.tipMat = new THREE.MeshBasicMaterial({ color: 0xb0b0b0 });
        this.tipGeo = new THREE.SphereGeometry(1, 6, 5);
        sceneManager.add(this.group);
    }

    /**
     * The last blocks, in any order. Fills the free places; a list also arrives after every lost connection, and then the
     * blocks that were missed take the places of the oldest ones.
     */
    setBlocks(blocks) {
        const list = blocks.filter((b) => isHash(b.id) && !this.items.some((it) => it.block.id === b.id)).sort((a, b) => b.height - a.height);
        for (const block of list) {
            const old = this.items.find((it) => it.block.height === block.height) ?? (this.items.length < this.max ? null : this.oldest());
            if (old) {
                if (old.block.height > block.height) return;
                const { side } = old, { z } = old.mesh.position;
                this.drop(old);
                this.plant(block, z, side, 1);
                continue;
            }
            const last = this.items.at(-1), z = last ? last.mesh.position.z - SPAN / this.max : -34;
            this.plant(block, z < Z_NEAR - SPAN ? z + SPAN : z, last ? -last.side : -1, 1);
        }
    }

    oldest() { return this.items.reduce((a, b) => (b.block.height < a.block.height ? b : a)); }

    /** A new block was found: its coral grows up in view. Returns true if one was planted. */
    grow(block) {
        if (!isHash(block?.id) || this.items.some((it) => it.block.id === block.id)) return false;
        const side = this.items[0] ? -this.items[0].side : 1;
        this.items.filter((it) => it.block.height === block.height).forEach((it) => this.drop(it));    // replaced by a longer chain
        while (this.items.length >= this.max) this.drop(this.oldest());
        this.plant(block, -46, side, this.reducedMotion ? 1 : 0, true);
        return true;
    }

    plant(block, z, side, grown, first = false) {
        const coral = growCoral(block.id, block.tx_count);
        const s = TALL * coral.size, n = coral.twigs.length;
        const shape = TWIG.clone(), foot = new Float32Array(n * 3), taper = new Float32Array(n);
        const twigs = new THREE.InstancedMesh(shape, this.twigMat, n), tips = new THREE.InstancedMesh(this.tipGeo, this.tipMat, coral.tips.length);
        const c = new THREE.Color();
        coral.twigs.forEach((t, i) => {
            c.set(colourAt(coral.colours, t.a[1])).toArray(foot, i * 3);
            twigs.setColorAt(i, c.set(colourAt(coral.colours, t.b[1])));
            taper[i] = t.rb / t.ra;
        });
        shape.setAttribute('footColour', new THREE.InstancedBufferAttribute(foot, 3));
        shape.setAttribute('taper', new THREE.InstancedBufferAttribute(taper, 1));
        coral.tips.forEach((_, i) => tips.setColorAt(i, c.set(coral.colours[2])));
        twigs.frustumCulled = tips.frustumCulled = false;
        const mesh = new THREE.Group();
        mesh.add(twigs, tips);
        const digit = parseInt(block.id[61], 16) / 15;             // where it stands is in the hash too
        mesh.position.set(side * (10.5 + digit * 7), -0.1, z);
        mesh.rotation.y = side * -0.25;
        const item = { block, coral, mesh, twigs, tips, side, s, grown, name: `reef:${block.height}`, top: new THREE.Vector3() };
        this.shape(item);
        if (grown && !this.reducedMotion) mesh.scale.setScalar(1e-3);     // a coral that arrives late rises, it does not pop up
        this.group.add(mesh);
        if (first) this.items.unshift(item); else this.items.push(item);
    }

    // Twigs appear from the foot to the tips, one generation after the other
    shape(it) {
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), dir = new THREE.Vector3(), mid = new THREE.Vector3(), sc = new THREE.Vector3();
        const g = it.grown * 1.25;
        it.coral.twigs.forEach((t, i) => {
            const k = Math.min(1, Math.max(0, (g - t.born) / t.takes));
            dir.set(t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2]);
            const len = dir.length() || 1e-6;
            q.setFromUnitVectors(UP, dir.clone().divideScalar(len));
            mid.set(...t.a).addScaledVector(dir, k / 2).multiplyScalar(it.s);
            const r = Math.max(1e-5, t.ra * it.s * (0.3 + 0.7 * Math.min(1, it.grown * 1.1)) * (k > 0 ? 1 : 0));
            it.twigs.setMatrixAt(i, m.compose(mid, q, sc.set(r, Math.max(1e-5, len * k * it.s * 1.06), r)));
        });
        const bud = Math.max(1e-5, Math.min(1, Math.max(0, (g - 1) * 4)) * it.s * 0.011);
        q.identity();
        it.coral.tips.forEach((p, i) => it.tips.setMatrixAt(i, m.compose(mid.set(...p).multiplyScalar(it.s), q, sc.setScalar(bud))));
        it.twigs.instanceMatrix.needsUpdate = it.tips.instanceMatrix.needsUpdate = true;
    }

    update(delta, real = delta) {
        if (!this.reducedMotion) this.time += delta;
        for (const it of this.items) {
            it.mesh.position.z += real * GRID_SPEED * rideSpeed();
            if (it.mesh.position.z > Z_NEAR) it.mesh.position.z -= SPAN;
            it.mesh.visible = it.mesh.position.z < BEHIND && it.mesh.position.z > FOG;                        // behind the visitor or lost in the dark: not drawn
            if (it.mesh.scale.x < 1) it.mesh.scale.setScalar(Math.min(1, it.mesh.scale.x + real / RISE_S));
            it.mesh.rotation.z = Math.sin(this.time * 0.4 + it.block.height) * 0.018;      // a breath of current
            if (it.grown < 1) { it.grown = Math.min(1, it.grown + real / GROW_S); this.shape(it); }
        }
    }

    /** For tapping: [name, middle, size] of every coral in reach */
    places() {
        return this.items.filter((it) => it.mesh.position.z < 6 && it.mesh.position.z > -140)
            .map((it) => [it.name, it.top.copy(it.mesh.position).setY(it.s * 0.55), it.s * 0.5]);
    }

    drop(it) { this.items.splice(this.items.indexOf(it), 1); this.group.remove(it.mesh); it.twigs.geometry.dispose(); it.twigs.dispose(); it.tips.dispose(); }

    dispose() {
        [...this.items].forEach((it) => this.drop(it));
        this.sceneManager.remove(this.group);
        this.twigMat.dispose(); this.tipMat.dispose(); this.tipGeo.dispose();
    }
}
