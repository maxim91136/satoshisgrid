/**
 * SATOSHIS GRID - Glowing flora
 * Bioluminescent kelp painted with Gemini (assets/kelp.webp: three plants side by side): dense on both sides
 * of the grid, taller plants close to the path. The whole garden drifts toward the viewer with the grid floor
 * and wraps around far away in the fog. One instanced mesh for all plants; the current sways them in the
 * vertex shader, stronger toward the tip. Brightness becomes opacity, so black in the artwork is see-through and plants never blow out.
 */

import * as THREE from 'three';
import { rideSpeed, getRide } from './ride.js';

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

        const calm = getRide() !== 'wild';        // CHILLED: an airy garden, not a thicket
        const far = calm ? (low ? 12 : 20) : low ? 18 : (small ? 28 : 40);    // plants along the sides
        const near = calm ? 5 : low ? 5 : 10;                    // big plants close to the path
        const plants = [];
        let seed = 11;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < far; i++) {
            const side = i % 2 ? 1 : -1;
            plants.push({ x: side * (20 + rnd() * 80), z: Z_FAR + rnd() * SPAN, h: 18 + rnd() * 26, kind: Math.floor(rnd() * 3), phase: rnd() * 6.28, flip: rnd() < 0.5 });
        }
        for (let i = 0; i < near; i++) {
            const side = i % 2 ? 1 : -1;
            plants.push({ x: side * (21 + rnd() * 9), z: Z_FAR + ((i + rnd() * 0.6) / near) * SPAN, h: 30 + rnd() * 14, kind: i % 3, phase: rnd() * 6.28, flip: rnd() < 0.5 });
        }

        this.plants = plants;                    // kept so a tap can ask which plant this is (js/game.js)
        const geo = new THREE.InstancedBufferGeometry();
        const base = new THREE.PlaneGeometry(1, 1, 1, 10);
        base.translate(0, 0.5, 0);                    // grows from the floor upward
        geo.index = base.index;
        geo.setAttribute('position', base.attributes.position);
        geo.setAttribute('uv', base.attributes.uv);
        const n = plants.length;
        const root = new Float32Array(n * 4);         // x, z, height, phase
        const look = new Float32Array(n * 2);         // kind (0..2), flip (-1 | 1)
        plants.forEach((p, i) => { root.set([p.x, p.z, p.h, p.phase], i * 4); look.set([p.kind, p.flip ? -1 : 1], i * 2); });
        geo.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 4));
        geo.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 2));
        geo.instanceCount = n;

        this.texture = new THREE.TextureLoader().load(new URL('../assets/kelp.webp', import.meta.url).href);
        this.texture.colorSpace = THREE.SRGBColorSpace;
        this.material = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uDrift: { value: 0 }, uMap: { value: this.texture } },
            vertexShader: `
                uniform float uTime, uDrift;
                attribute vec4 aRoot; attribute vec2 aLook;
                varying vec2 vUv; varying float vFog;
                float wrapZ(float z) { return mod(z + uDrift - ${Z_FAR.toFixed(1)}, ${SPAN.toFixed(1)}) + ${Z_FAR.toFixed(1)}; }
                void main() {
                    float t = position.y, h = aRoot.z, ph = aRoot.w;
                    float k = t * t;
                    vec3 p = vec3(aRoot.x + position.x * h * 0.56 * aLook.y, t * h, wrapZ(aRoot.y));
                    p.x += sin(uTime * 0.45 + ph + t * 2.2) * 2.6 * k;
                    p.z += cos(uTime * 0.37 + ph * 1.3) * 1.4 * k;
                    vUv = vec2((aLook.x + uv.x) / 3.0, uv.y);
                    vec4 mv = modelViewMatrix * vec4(p, 1.0);
                    vFog = 1.0 - exp(-pow(-mv.z * 0.0055, 2.0) * 2.2);
                    gl_Position = projectionMatrix * mv;
                }
            `,
            fragmentShader: `
                uniform sampler2D uMap;
                varying vec2 vUv; varying float vFog;
                void main() {
                    vec3 col = texture2D(uMap, vUv).rgb;
                    // light on glass: the brighter the paint, the more solid; never brighter than the artwork itself
                    float a = clamp(max(col.r, max(col.g, col.b)) * 1.7, 0.0, 1.0);
                    a *= (1.0 - vFog * 0.9) * smoothstep(0.0, 0.03, vUv.y) * 0.8;
                    gl_FragColor = vec4(mix(col * 0.9, vec3(0.016, 0.133, 0.172), vFog), a);
                    #include <colorspace_fragment>
                }
            `,
            transparent: true, depthWrite: false, side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geo, this.material);
        mesh.frustumCulled = false;
        this.group.add(mesh);
        sceneManager.add(this.group);
    }

    /** Where a plant stands right now (it drifts with the floor and wraps around) */
    placeOf(p, out) { return out.set(p.x, p.h * 0.5, ((p.z + this.drift - Z_FAR) % SPAN + SPAN) % SPAN + Z_FAR); }

    update(delta, real = delta) {
        if (!this.reducedMotion) this.time += delta;
        this.material.uniforms.uTime.value = this.time;
        // Drift with the grid floor (real time, ride speed) so plants come toward the viewer
        this.drift = (this.drift + real * GRID_SPEED * rideSpeed()) % SPAN;
        this.material.uniforms.uDrift.value = this.drift;
    }

    dispose() {
        this.sceneManager.remove(this.group);
        this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
        this.texture.dispose();
    }
}
