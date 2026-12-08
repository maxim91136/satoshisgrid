/**
 * SATOSHIS GRID - Whales
 * Big transactions glide through the grid as giants of dark glass with glowing circuit lines, painted with Gemini.
 * Three ranks by value: humpback (10 BTC and more), sperm whale (100 BTC), megalodon (500 BTC).
 * Each is a segmented plate (js/sprite.js) with a slow swimming wave and a faint halo in its rank colour.
 */

import * as THREE from 'three';
import { createSprite } from './sprite.js';

const KINDS = [
    { name: 'humpback',  art: 'whale-humpback', width: 17, aspect: 422 / 1100, beat: 1.5, amp: 0.07, halo: 0xf7931a },
    { name: 'sperm',     art: 'whale-sperm',    width: 27, aspect: 311 / 1100, beat: 1.2, amp: 0.06, halo: 0xe9a93c },
    { name: 'megalodon', art: 'whale-shark',    width: 40, aspect: 442 / 1100, beat: 1.0, amp: 0.05, halo: 0xff4a3a }
];

let haloTex = null;
function haloTexture() {
    if (haloTex) return haloTex;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 64, 0, 128, 64, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.14)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.setTransform(1, 0, 0, 0.5, 0, 32);
    g.fillStyle = grad;
    g.fillRect(0, -64, 256, 256);
    haloTex = new THREE.CanvasTexture(c);
    return haloTex;
}

/** tier 0..2. Returns { group, hitbox, kind, face(dir), update(time, near) }. */
export function createWhale(tier = 0) {
    const kind = KINDS[Math.min(KINDS.length - 1, Math.max(0, tier))];
    const group = new THREE.Group();
    const h = kind.width * kind.aspect;

    const haloMat = new THREE.MeshBasicMaterial({
        map: haloTexture(), color: kind.halo, transparent: true, opacity: 0.2,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(kind.width * 1.5, h * 2.6), haloMat);
    halo.position.z = -0.3;
    group.add(halo);

    const { mesh, material } = createSprite(kind.art, { width: kind.width, aspect: kind.aspect, amp: kind.amp, beat: kind.beat, gain: 1.0 });
    group.add(mesh);

    const hitbox = new THREE.Mesh(new THREE.BoxGeometry(kind.width, h, 6), new THREE.MeshBasicMaterial({ visible: false }));
    group.add(hitbox);
    const phase = Math.random() * 10;

    return {
        group,
        hitbox,
        kind: kind.name,
        height: h,
        // the artwork looks left; swimming to the right it is mirrored
        face(dir) { mesh.scale.x = Math.abs(mesh.scale.x) * (dir > 0 ? -1 : 1); },
        // near: 1 far away, smaller close to the camera (no glare up close)
        update(time, near = 1, fade = 1) {
            const tt = time + phase;
            material.uniforms.uTime.value = tt;
            material.uniforms.uStrength.value = near;
            material.uniforms.uFade.value = fade;
            haloMat.opacity = (0.16 + 0.06 * Math.sin(tt * 0.8)) * near * fade;
        }
    };
}
