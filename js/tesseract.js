/**
 * SATOSHIS GRID - Tesseract
 * The Bitcoin block as a hypercube: a cube of light turning through the fourth dimension around its circuit heart.
 * 16 corners, 32 edges, rotated in 4D (XW, YW, ZW planes) and projected into the scene every frame.
 * Edges are light tubes (a hot core inside a soft halo), nearer in the fourth dimension = thicker and brighter.
 */

import * as THREE from 'three';

const VERTS = [];
for (let i = 0; i < 16; i++) VERTS.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
const EDGES = [];
for (let a = 0; a < 16; a++) for (let b = a + 1; b < 16; b++) {
    const x = a ^ b;
    if (x && !(x & (x - 1))) EDGES.push([a, b]);   // differ in exactly one coordinate
}

const TUBE = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
const UP = new THREE.Vector3(0, 1, 0);

let nodeTex = null;
function nodeTexture() {
    if (nodeTex) return nodeTex;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    nodeTex = new THREE.CanvasTexture(c);
    return nodeTex;
}

/**
 * @param {object} o  size: half edge of the 4D cube in world units; color: halo; hot: core colour
 */
export function createTesseract({ size = 1.5, color = 0xf7931a, hot = 0xffc266 } = {}) {
    const group = new THREE.Group();
    const mk = (c, opacity) => new THREE.MeshBasicMaterial({
        color: c, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide
    });
    const coreMat = mk(new THREE.Color(hot).multiplyScalar(1.25), 0.95);
    const haloMat = mk(color, 0.4);
    const core = new THREE.InstancedMesh(TUBE, coreMat, EDGES.length);
    const halo = new THREE.InstancedMesh(TUBE, haloMat, EDGES.length);
    core.frustumCulled = halo.frustumCulled = false;
    group.add(halo, core);

    const nodePos = new Float32Array(16 * 3);
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
    const nodeMat = new THREE.PointsMaterial({
        map: nodeTexture(), color: new THREE.Color(hot).multiplyScalar(1.4), size: size * 0.75, sizeAttenuation: true,
        transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    const nodes = new THREE.Points(nodeGeo, nodeMat);
    nodes.frustumCulled = false;
    group.add(nodes);

    const P = VERTS.map(() => new THREE.Vector3());
    const W = new Float32Array(16);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), dir = new THREE.Vector3(), mid = new THREE.Vector3(), sc = new THREE.Vector3();
    const DIST = 2.3;   // 4D eye distance

    const state = { speed: 1, glow: 1, angle: 0 };
    group.userData.tesseract = state;
    group.userData.materials = [coreMat, haloMat, nodeMat];

    group.userData.updateTesseract = (delta) => {
        state.angle += delta * state.speed;
        const t = state.angle;
        const a1 = t * 0.42, a2 = t * 0.27, a3 = t * 0.17;
        const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2), c3 = Math.cos(a3), s3 = Math.sin(a3);
        for (let i = 0; i < 16; i++) {
            let [x, y, z, w] = VERTS[i];
            let n = x * c1 - w * s1; w = x * s1 + w * c1; x = n;      // XW
            n = y * c2 - w * s2; w = y * s2 + w * c2; y = n;          // YW
            n = z * c3 - w * s3; w = z * s3 + w * c3; z = n;          // ZW
            const k = (DIST / (DIST - w)) * size;
            P[i].set(x * k, y * k, z * k);
            W[i] = w;
            nodePos[i * 3] = P[i].x; nodePos[i * 3 + 1] = P[i].y; nodePos[i * 3 + 2] = P[i].z;
        }
        nodeGeo.attributes.position.needsUpdate = true;
        for (let e = 0; e < EDGES.length; e++) {
            const [a, b] = EDGES[e];
            dir.subVectors(P[b], P[a]);
            const len = dir.length();
            mid.addVectors(P[a], P[b]).multiplyScalar(0.5);
            q.setFromUnitVectors(UP, dir.divideScalar(len || 1));
            const near = 0.75 + 0.35 * ((W[a] + W[b]) * 0.5 + 1);    // 0.75 .. 1.45
            const r = size * 0.04 * near;
            core.setMatrixAt(e, m.compose(mid, q, sc.set(r, len, r)));
            halo.setMatrixAt(e, m.compose(mid, q, sc.set(r * 4.2, len, r * 4.2)));
        }
        core.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
        coreMat.opacity = Math.min(1, 0.95 * state.glow);
        haloMat.opacity = 0.4 * state.glow;
        nodeMat.opacity = Math.min(1, 0.95 * state.glow);
    };
    group.userData.updateTesseract(0);
    return group;
}
