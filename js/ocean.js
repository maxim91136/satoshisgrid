/**
 * SATOSHIS GRID - Deep ocean
 * The grid lies on the floor of a calm, bioluminescent ocean: a water column that brightens toward the
 * surface (with slow caustics), soft light shafts, drifting plankton and glowing kelp along the sides.
 * Everything moves slowly; nothing flashes.
 */

import * as THREE from 'three';
import { breathe, progress } from './blockclock.js';
import { rideLife } from './ride.js';

export const OCEAN_FOG = 0x04222c;

export class Ocean {
    constructor(sceneManager) {
        this.sceneManager = sceneManager;
        this.group = new THREE.Group();
        this.time = 0;
        this.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        const small = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;

        const scene = sceneManager.scene;
        scene.background = new THREE.Color(OCEAN_FOG);
        scene.fog = new THREE.FogExp2(OCEAN_FOG, 0.0055);

        this.createWater();
        this.createShafts();
        this.createPlankton(small ? 700 : 1400);
        this.createKelp(small ? 50 : 90);
        sceneManager.add(this.group);
    }

    // Water column: dark below, teal haze at the horizon, brighter surface with slow caustics above
    createWater() {
        this.waterMat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uFog: { value: new THREE.Color(OCEAN_FOG) } },
            vertexShader: `
                varying vec3 vDir;
                void main() {
                    vDir = normalize(position);
                    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    gl_Position = p.xyww;
                }
            `,
            fragmentShader: `
                uniform float uTime; uniform vec3 uFog;
                varying vec3 vDir;
                float caustic(vec2 p, float t) {
                    float c = 0.0;
                    c += sin(p.x * 3.1 + t * 0.35 + sin(p.y * 2.3 + t * 0.21));
                    c += sin(p.y * 3.7 - t * 0.29 + sin(p.x * 1.9 - t * 0.17));
                    c += sin((p.x + p.y) * 2.6 + t * 0.23);
                    return pow(max(0.0, c / 3.0), 3.0);
                }
                void main() {
                    float y = vDir.y;
                    vec3 deep = vec3(0.004, 0.02, 0.035);
                    vec3 haze = uFog;
                    vec3 shallow = vec3(0.02, 0.22, 0.28);
                    vec3 col = mix(haze, deep, smoothstep(0.0, -0.25, y));
                    col = mix(col, shallow, smoothstep(0.05, 0.75, y));
                    // Surface: shimmering caustics and a soft sun glow straight ahead
                    vec2 sp = vDir.xz / max(0.15, y) * 1.2;
                    float c = caustic(sp, uTime) * smoothstep(0.25, 0.9, y);
                    col += vec3(0.25, 0.75, 0.8) * c * 0.35;
                    float sun = pow(max(0.0, dot(vDir, normalize(vec3(0.0, 0.85, -0.5)))), 24.0);
                    col += vec3(0.5, 0.9, 0.9) * sun * 0.35;
                    gl_FragColor = vec4(col, 1.0);
                }
            `,
            side: THREE.BackSide,
            depthWrite: false,
            fog: false
        });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), this.waterMat);
        dome.renderOrder = -10;
        this.group.add(dome);
    }

    // A few soft light shafts from the surface, swaying slowly
    createShafts() {
        this.shaftMat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uBreath: { value: 0.5 } },
            vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
            fragmentShader: `
                uniform float uTime; uniform float uBreath; varying vec2 vUv;
                void main() {
                    float across = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 2.0);
                    float down = smoothstep(0.0, 0.9, vUv.y);
                    float shimmer = 0.75 + 0.25 * sin(uTime * 0.4 + vUv.x * 6.0);
                    gl_FragColor = vec4(vec3(0.35, 0.85, 0.85), across * down * shimmer * (0.035 + uBreath * 0.05));
                }
            `,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false
        });
        this.shafts = [];
        const geo = new THREE.PlaneGeometry(1, 1);
        for (let i = 0; i < 7; i++) {
            const m = new THREE.Mesh(geo, this.shaftMat);
            const w = 14 + Math.random() * 22;
            m.scale.set(w, 170, 1);
            m.position.set(-120 + i * 40 + Math.random() * 20, 60, -120 - Math.random() * 160);
            m.rotation.z = -0.25 + Math.random() * 0.1;
            m.userData.phase = Math.random() * 6;
            this.group.add(m);
            this.shafts.push(m);
        }
    }

    // Plankton: tiny glowing particles drifting upward, twinkling softly
    createPlankton(count) {
        const pos = new Float32Array(count * 3);
        const seed = new Float32Array(count);
        const col = new Float32Array(count * 3);
        const palette = [[0.3, 1.0, 0.95], [0.4, 0.8, 1.0], [0.75, 0.55, 1.0], [0.4, 1.0, 0.6], [1.0, 0.6, 0.9]];
        for (let i = 0; i < count; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 300;
            pos[i * 3 + 1] = Math.random() * 90;
            pos[i * 3 + 2] = -320 + Math.random() * 360;
            seed[i] = Math.random() * 100;
            const p = palette[Math.random() < 0.7 ? Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 3)];
            col.set(p, i * 3);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
        geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
        this.planktonMat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uScale: { value: window.devicePixelRatio || 1 }, uBreath: { value: 0.5 } },
            vertexShader: `
                uniform float uTime; uniform float uScale; uniform float uBreath;
                attribute float aSeed; attribute vec3 aColor;
                varying vec3 vColor; varying float vTw;
                void main() {
                    vec3 p = position;
                    p.y = mod(p.y + uTime * (0.6 + fract(aSeed) * 0.8), 90.0);
                    p.x += sin(uTime * 0.2 + aSeed) * 2.0;
                    p.z += cos(uTime * 0.15 + aSeed * 1.3) * 2.0;
                    vec4 mv = modelViewMatrix * vec4(p, 1.0);
                    vTw = (0.55 + 0.45 * sin(uTime * (0.6 + fract(aSeed * 7.0)) + aSeed)) * (0.7 + uBreath * 0.5);
                    vColor = aColor;
                    gl_PointSize = (1.2 + fract(aSeed * 3.0) * 2.2) * uScale * (160.0 / -mv.z);
                    gl_Position = projectionMatrix * mv;
                }
            `,
            fragmentShader: `
                varying vec3 vColor; varying float vTw;
                void main() {
                    float d = length(gl_PointCoord - 0.5);
                    float a = smoothstep(0.5, 0.0, d);
                    gl_FragColor = vec4(vColor * vTw * 0.9, a * vTw * 0.8);
                }
            `,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        });
        this.plankton = new THREE.Points(geo, this.planktonMat);
        this.plankton.frustumCulled = false;
        this.group.add(this.plankton);
    }

    // Bioluminescent kelp along both sides of the grid, swaying in the current
    createKelp(count) {
        const pos = [];
        const t = [];
        const base = [];
        const hue = [];
        const SEG = 10;
        for (let i = 0; i < count; i++) {
            const side = i % 2 ? 1 : -1;
            const x = side * (22 + Math.random() * 90);
            const z = -300 + Math.random() * 250; // not right in front of the camera
            const h = 10 + Math.random() * 28;
            const c = Math.random();
            for (let s = 0; s < SEG; s++) {
                for (const k of [s, s + 1]) {
                    pos.push(x, (k / SEG) * h, z);
                    t.push(k / SEG);
                    base.push(x * 0.37 + z * 0.21);
                    hue.push(c);
                }
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
        geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(base, 1));
        geo.setAttribute('aHue', new THREE.Float32BufferAttribute(hue, 1));
        this.kelpMat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                uniform float uTime; attribute float aT; attribute float aSeed; attribute float aHue;
                varying float vT; varying float vHue; varying float vPulse;
                void main() {
                    vec3 p = position;
                    float sway = sin(uTime * 0.5 + aSeed + aT * 2.5) * aT * aT * 3.0;
                    p.x += sway; p.z += cos(uTime * 0.4 + aSeed) * aT * aT * 1.5;
                    vT = aT; vHue = aHue;
                    vPulse = 0.6 + 0.4 * sin(uTime * 0.7 - aT * 4.0 + aSeed);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
                }
            `,
            fragmentShader: `
                varying float vT; varying float vHue; varying float vPulse;
                void main() {
                    vec3 a = vec3(0.1, 0.9, 0.75);
                    vec3 b = vec3(0.6, 0.35, 1.0);
                    vec3 col = mix(a, b, step(0.65, vHue));
                    float glow = (0.25 + vT * 0.9) * vPulse;
                    gl_FragColor = vec4(col * glow, 0.85);
                }
            `,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        });
        const kelp = new THREE.LineSegments(geo, this.kelpMat);
        kelp.frustumCulled = false;
        this.group.add(kelp);
    }

    update(delta) {
        // Bitcoin rhythm: the ocean breathes once a minute (ten breaths per block) and grows a little
        // brighter while the next block is being found
        if (!this.reducedMotion) this.time += delta * rideLife();
        const t = this.time;
        const b = this.reducedMotion ? 0.5 : breathe();
        const lift = Math.min(1, progress()) * 0.3;
        this.shaftMat.uniforms.uBreath.value = b + lift;
        this.planktonMat.uniforms.uBreath.value = b + lift;
        this.waterMat.uniforms.uTime.value = t;
        this.shaftMat.uniforms.uTime.value = t;
        this.planktonMat.uniforms.uTime.value = t;
        this.kelpMat.uniforms.uTime.value = t;
        for (const s of this.shafts) s.rotation.z = -0.2 + Math.sin(t * 0.08 + s.userData.phase) * 0.06;
    }

    dispose() {
        this.sceneManager.remove(this.group);
        this.group.traverse((o) => {
            o.geometry?.dispose();
            o.material?.dispose?.();
        });
    }
}
