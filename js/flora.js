/**
 * SATOSHIS GRID - Glowing flora
 * Tall kelp with leafy blades in cyan and violet, like the key art: dense on both sides of the grid,
 * taller plants close to the path. The whole garden drifts toward the viewer with the grid floor
 * and wraps around far away in the fog, so new plants keep coming instead of riding along. One instanced mesh for all leaves (cheap to draw);
 * the current sways stems and leaves in the vertex shader.
 */

import * as THREE from 'three';
import { rideSpeed } from './ride.js';

const STALK_SEG = 14;
// Plants live between Z_FAR (hidden in the fog) and Z_NEAR (behind the camera at z 30)
const Z_FAR = -320, SPAN = 365;
const GRID_SPEED = 2.5; // same as the grid floor scroll

export class Flora {
    constructor(sceneManager, { low = false, small = false } = {}) {
        this.sceneManager = sceneManager;
        this.group = new THREE.Group();
        this.time = 0;
        this.drift = 0;
        this.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        const far = low ? 26 : (small ? 46 : 70);    // plants along the sides
        const near = low ? 6 : 16;                    // big plants close to the path
        const plants = [];
        let seed = 11;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

        for (let i = 0; i < far; i++) {
            const side = i % 2 ? 1 : -1;
            plants.push({
                x: side * (18 + rnd() * 80),
                z: Z_FAR + rnd() * SPAN,
                h: 16 + rnd() * 30,
                hue: rnd(),
                phase: rnd() * 6.28,
                size: 1.6 + rnd() * 1.4
            });
        }
        for (let i = 0; i < near; i++) {
            const side = i % 2 ? 1 : -1;
            plants.push({
                x: side * (19 + rnd() * 10),
                z: Z_FAR + ((i + rnd() * 0.6) / near) * SPAN,
                h: 30 + rnd() * 14,
                hue: rnd(),
                phase: rnd() * 6.28,
                size: 2.6 + rnd() * 1.0
            });
        }
        this.createStalks(plants);
        this.createLeaves(plants, low ? 12 : 20);
        sceneManager.add(this.group);
    }

    // Shared sway (same formula in both shaders): stronger toward the tip
    static swayGLSL() {
        return `
            uniform float uDrift;
            float wrapZ(float z) { return mod(z + uDrift - ${Z_FAR.toFixed(1)}, ${SPAN.toFixed(1)}) + ${Z_FAR.toFixed(1)}; }
            vec2 sway(float t, float phase, float time) {
                float k = t * t;
                return vec2(sin(time * 0.45 + phase + t * 2.2) * 3.2 * k,
                            cos(time * 0.37 + phase * 1.3) * 1.6 * k);
            }
        `;
    }

    createStalks(plants) {
        const pos = [], tt = [], ph = [], hue = [], hgt = [];
        for (const p of plants) {
            for (let s = 0; s < STALK_SEG; s++) {
                for (const k of [s, s + 1]) {
                    pos.push(p.x, 0, p.z);
                    tt.push(k / STALK_SEG);
                    ph.push(p.phase);
                    hue.push(p.hue);
                    hgt.push(p.h);
                }
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1));
        geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));
        geo.setAttribute('aHue', new THREE.Float32BufferAttribute(hue, 1));
        geo.setAttribute('aH', new THREE.Float32BufferAttribute(hgt, 1));
        this.stalkMat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uDrift: { value: 0 } },
            vertexShader: `
                uniform float uTime; attribute float aT; attribute float aPhase; attribute float aHue; attribute float aH;
                varying float vT; varying float vHue;
                ${Flora.swayGLSL()}
                void main() {
                    vec3 p = position;
                    p.z = wrapZ(p.z);
                    vec2 s = sway(aT, aPhase, uTime);
                    p.x += s.x; p.z += s.y; p.y = aT * aH;
                    vT = aT; vHue = aHue;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
                }
            `,
            fragmentShader: `
                varying float vT; varying float vHue;
                void main() {
                    vec3 a = vec3(0.15, 0.85, 0.8), b = vec3(0.45, 0.4, 1.0);
                    gl_FragColor = vec4(mix(a, b, step(0.6, vHue)) * (0.35 + vT * 0.5), 0.9);
                }
            `,
            transparent: true, depthWrite: false
        });
        const lines = new THREE.LineSegments(geo, this.stalkMat);
        lines.frustumCulled = false;
        this.group.add(lines);
    }

    createLeaves(plants, perPlant) {
        const count = plants.length * perPlant;
        const geo = new THREE.InstancedBufferGeometry();
        const base = new THREE.PlaneGeometry(1, 1);
        base.translate(0, 0.5, 0); // leaf grows from its stem point upward
        geo.index = base.index;
        geo.setAttribute('position', base.attributes.position);
        geo.setAttribute('uv', base.attributes.uv);

        const root = new Float32Array(count * 3);   // stalk base x, height, z
        const leaf = new Float32Array(count * 4);   // t along stalk, side, size, phase
        const hue = new Float32Array(count);
        let i = 0;
        for (const p of plants) {
            for (let k = 0; k < perPlant; k++) {
                const t = 0.08 + (k / perPlant) * 0.9;
                root.set([p.x, p.h, p.z], i * 3);
                const taper = 1.0 - t * 0.45;
                leaf.set([t, k % 2 ? 1 : -1, p.size * taper * (0.8 + ((k * 37) % 10) / 25), p.phase + k * 0.7], i * 4);
                hue[i] = p.hue > 0.6 ? 0.75 + (k % 3) * 0.08 : p.hue * 0.5;
                i++;
            }
        }
        geo.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 3));
        geo.setAttribute('aLeaf', new THREE.InstancedBufferAttribute(leaf, 4));
        geo.setAttribute('aHue', new THREE.InstancedBufferAttribute(hue, 1));
        geo.instanceCount = count;

        this.leafMat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uDrift: { value: 0 } },
            vertexShader: `
                uniform float uTime;
                attribute vec3 aRoot; attribute vec4 aLeaf; attribute float aHue;
                varying vec2 vUv; varying float vHue; varying float vT; varying float vFog;
                ${Flora.swayGLSL()}
                void main() {
                    float t = aLeaf.x, side = aLeaf.y, size = aLeaf.z, ph = aLeaf.w;
                    // Point on the swaying stalk
                    vec2 s = sway(t, ph - floor(ph / 6.2831) * 6.2831, uTime);
                    vec3 stem = vec3(aRoot.x + s.x, t * aRoot.y, wrapZ(aRoot.z) + s.y);
                    // Leaf: long blade, tilted outward and up, fluttering
                    float ang = side * (0.75 + 0.2 * sin(uTime * 1.1 + ph)) ;
                    vec2 q = vec2(position.x * size * 0.42, position.y * size * 1.9);
                    float c = cos(ang), sn = sin(ang);
                    vec2 r = vec2(c * q.x - sn * q.y, sn * q.x + c * q.y);
                    // Gentle curl along the blade
                    r.x += side * position.y * position.y * size * 0.35;
                    vec3 p = stem + vec3(-r.x, r.y, 0.0);
                    vUv = uv; vHue = aHue; vT = t;
                    vec4 mv = modelViewMatrix * vec4(p, 1.0);
                    vFog = 1.0 - exp(-pow(-mv.z * 0.0055, 2.0) * 2.2);
                    gl_Position = projectionMatrix * mv;
                }
            `,
            fragmentShader: `
                varying vec2 vUv; varying float vHue; varying float vT; varying float vFog;
                void main() {
                    // Leaf shape: pointed at both ends, widest a third up
                    float y = vUv.y;
                    float w = sin(3.14159 * pow(y, 0.75)) * 0.5;
                    float d = abs(vUv.x - 0.5);
                    if (d > w) discard;
                    float edge = smoothstep(w - 0.08, w, d);
                    float rib = 1.0 - smoothstep(0.0, 0.03, d);
                    vec3 cyan = vec3(0.05, 0.85, 0.85), blue = vec3(0.12, 0.45, 1.0), violet = vec3(0.5, 0.3, 1.0);
                    vec3 col = vHue < 0.35 ? mix(cyan, blue, vHue / 0.35) : mix(blue, violet, clamp((vHue - 0.6) / 0.3, 0.0, 1.0));
                    float glow = 0.26 + edge * 0.6 + rib * 0.3 + (1.0 - y) * 0.08;
                    glow *= 0.7 + vT * 0.35;
                    vec3 fogCol = vec3(0.016, 0.133, 0.172);
                    gl_FragColor = vec4(mix(col * glow, fogCol, vFog), (0.5 + edge * 0.35) * (1.0 - vFog * 0.6));
                }
            `,
            transparent: true, depthWrite: false, side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geo, this.leafMat);
        mesh.frustumCulled = false;
        this.group.add(mesh);
    }

    update(delta, real = delta) {
        if (!this.reducedMotion) this.time += delta;
        this.stalkMat.uniforms.uTime.value = this.time;
        this.leafMat.uniforms.uTime.value = this.time;
        // Drift with the grid floor (real time, ride speed) so plants come toward the viewer
        this.drift = (this.drift + real * GRID_SPEED * rideSpeed()) % SPAN;
        this.stalkMat.uniforms.uDrift.value = this.drift;
        this.leafMat.uniforms.uDrift.value = this.drift;
    }

    dispose() {
        this.sceneManager.remove(this.group);
        this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    }
}
