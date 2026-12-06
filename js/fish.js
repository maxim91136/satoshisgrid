/**
 * SATOSHIS GRID - Glowing fish
 * Ordinary transactions swim through the ocean as small bioluminescent fish. Shared geometry, the tail
 * wiggles in the vertex shader. Small payments: cyan fish; medium payments: bigger violet-teal fish.
 */

import * as THREE from 'three';

let GEO = null;
function geometry() {
    if (GEO) return GEO;
    // Body from a lathe (snout at z = +1.5, tail at z = -1.5), plus a tail fin, merged into one geometry
    const prof = [[0, 0.02], [0.1, 0.32], [0.3, 0.48], [0.55, 0.42], [0.8, 0.22], [1, 0.06]];
    const pts = prof.map(([s, r]) => new THREE.Vector2(r, -s * 3));
    const body = new THREE.LatheGeometry(pts, 12);
    body.rotateX(Math.PI / 2);
    body.translate(0, 0, 1.5);
    body.scale(0.7, 1.0, 1.0); // slim, tall fish

    const tail = new THREE.BufferGeometry();
    tail.setAttribute('position', new THREE.Float32BufferAttribute([
        0, 0, -1.35, 0, 0.75, -2.35, 0, 0.05, -1.95,
        0, 0, -1.35, 0, -0.05, -1.95, 0, -0.75, -2.35
    ], 3));
    tail.computeVertexNormals();

    const merged = new THREE.BufferGeometry();
    const bp = body.toNonIndexed().attributes.position.array;
    const bn = body.toNonIndexed().attributes.normal.array;
    const tp = tail.attributes.position.array;
    const tn = new Float32Array(tp.length).fill(0);
    for (let i = 0; i < tn.length; i += 3) tn[i] = 1;
    const p = new Float32Array(bp.length + tp.length); p.set(bp); p.set(tp, bp.length);
    const n = new Float32Array(bn.length + tn.length); n.set(bn); n.set(tn, bn.length);
    merged.setAttribute('position', new THREE.BufferAttribute(p, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    GEO = { fish: merged, hitbox: new THREE.BoxGeometry(4, 3, 6) };
    return GEO;
}

export function fishMaterial(color, strength = 1) {
    return new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uStrength: { value: strength } },
        vertexShader: `
            uniform float uTime;
            varying vec3 vN; varying vec3 vV; varying float vZ;
            void main() {
                vec3 p = position;
                // Swim: the rear of the fish swings side to side, more toward the tail
                float back = clamp((1.2 - p.z) / 3.5, 0.0, 1.0);
                p.x += sin(uTime * 7.0 - p.z * 1.3) * back * back * 0.55;
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                vN = normalize(normalMatrix * normal);
                vV = normalize(-mv.xyz);
                vZ = p.z;
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uColor; uniform float uStrength;
            varying vec3 vN; varying vec3 vV; varying float vZ;
            void main() {
                float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
                float stripe = smoothstep(0.85, 1.0, sin(vZ * 4.0) * 0.5 + 0.5) * 0.5;
                float glow = (0.25 + rim * 1.3 + stripe) * uStrength;
                gl_FragColor = vec4(uColor * glow, clamp(glow, 0.0, 1.0));
            }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
}

/** kind: 'small' | 'medium'. Returns { group, hitbox, material, update(time) }. */
export function createFish(kind = 'small') {
    const g = geometry();
    const medium = kind === 'medium';
    const color = medium ? (Math.random() < 0.5 ? 0x9d7bff : 0x3dffc5) : (Math.random() < 0.8 ? 0x2ef2ff : 0x7fd8ff);
    const baseStrength = medium ? 1.1 : 0.95;
    const material = fishMaterial(color, baseStrength);
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(g.fish, material);
    group.add(mesh);
    const hitbox = new THREE.Mesh(g.hitbox, new THREE.MeshBasicMaterial({ visible: false }));
    group.add(hitbox);
    group.scale.setScalar(medium ? 1.7 : 0.9);
    const phase = Math.random() * 20;
    const speed = 0.85 + Math.random() * 0.4;
    return {
        group,
        hitbox,
        material,
        // near: 1 far away, smaller close to the camera (no glare when a fish swims right past)
        update(time, near = 1) {
            material.uniforms.uTime.value = time * speed + phase;
            material.uniforms.uStrength.value = baseStrength * near;
        }
    };
}
