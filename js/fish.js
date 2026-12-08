/**
 * SATOSHIS GRID - Glowing fish
 * Ordinary transactions swim through the ocean as bioluminescent fish, painted with Gemini (js/sprite.js).
 * Small payments: slim cyan fish; medium payments: bigger violet fish with circuit patterns.
 */

import * as THREE from 'three';
import { createSprite } from './sprite.js';

const HITBOX = new THREE.BoxGeometry(4, 3, 6);
const HIT_MAT = new THREE.MeshBasicMaterial({ visible: false });

/** kind: 'small' | 'medium'. Returns { group, hitbox, material, update(time, near) }. */
export function createFish(kind = 'small') {
    const medium = kind === 'medium';
    const { mesh, material } = medium
        ? createSprite('fish-medium', { width: 5.2, aspect: 391 / 480, amp: 0.07, beat: 5, gain: 1.1 })
        : createSprite('fish-small', { width: 4.4, aspect: 246 / 420, amp: 0.1, beat: 7, gain: 1.15 });
    const group = new THREE.Group();
    group.add(mesh);
    const hitbox = new THREE.Mesh(HITBOX, HIT_MAT);
    group.add(hitbox);
    group.scale.setScalar(0.85 + Math.random() * 0.4);
    const phase = Math.random() * 20;
    const speed = 0.85 + Math.random() * 0.4;
    let faced = false;
    return {
        group,
        hitbox,
        material,
        // near: 1 far away, smaller close to the camera (no glare when a fish swims right past)
        update(time, near = 1, fade = 1) {
            if (!faced) { faced = true; if (group.position.x < 0) mesh.scale.x *= -1; }   // look toward the path
            material.uniforms.uTime.value = time * speed + phase;
            material.uniforms.uStrength.value = near;
            material.uniforms.uFade.value = fade;
        }
    };
}
