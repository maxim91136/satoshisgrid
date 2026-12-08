/**
 * SATOSHIS GRID - Painted creatures
 * Fish, whales and the giant shark are artwork painted with Gemini (assets/*.webp, head to the left).
 * Each one is a plate with many segments: a swimming wave runs from head to tail in the vertex shader,
 * and the plate sinks into the ocean fog with distance like everything else.
 */

import * as THREE from 'three';

const cache = new Map();
export function art(name) {
    if (!cache.has(name)) {
        const tex = new THREE.TextureLoader().load(new URL(`../assets/${name}.webp`, import.meta.url).href);
        tex.colorSpace = THREE.SRGBColorSpace;
        cache.set(name, tex);
    }
    return cache.get(name);
}

const GEO = new THREE.PlaneGeometry(1, 1, 20, 1);

/** amp: tail swing as a fraction of the height; beat: swings per second (roughly) */
export function createSprite(name, { width, aspect, amp = 0.08, beat = 2, gain = 1.3 }) {
    const material = new THREE.ShaderMaterial({
        uniforms: {
            uMap: { value: art(name) }, uTime: { value: 0 }, uAmp: { value: amp }, uBeat: { value: beat },
            uGain: { value: gain }, uStrength: { value: 1 }, uFade: { value: 1 }, uColor: { value: new THREE.Color(0xffffff) },
            uFog: { value: new THREE.Color(0x04222c) }
        },
        vertexShader: `
            uniform float uTime, uAmp, uBeat;
            varying vec2 vUv; varying float vFog;
            void main() {
                vUv = uv;
                vec3 p = position;
                float back = uv.x * uv.x;                       // head still, tail swings
                p.y += sin(uTime * uBeat - uv.x * 3.6) * uAmp * back;
                p.x += cos(uTime * uBeat - uv.x * 3.6) * uAmp * 0.25 * back;
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                vFog = 1.0 - exp(-pow(-mv.z * 0.0055, 2.0) * 1.6);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform sampler2D uMap; uniform float uGain, uStrength, uFade; uniform vec3 uColor, uFog;
            varying vec2 vUv; varying float vFog;
            void main() {
                vec4 t = texture2D(uMap, vUv);
                if (t.a < 0.02) discard;
                vec3 col = t.rgb * uColor * uGain * (0.55 + 0.45 * uStrength);
                gl_FragColor = vec4(mix(col, uFog, vFog), t.a * (1.0 - vFog * 0.85) * uFade);
                #include <colorspace_fragment>
            }
        `,
        transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(GEO, material);
    mesh.scale.set(width, width * aspect, 1);
    return { mesh, material };
}
