/**
 * SATOSHIS GRID - Light whales
 * Big transactions (10 BTC and more) swim through the grid as glowing orange whales made of light,
 * like the key art. Procedural geometry (shared), a fresnel "hologram" shader, swimming tail and fins.
 */

import * as THREE from 'three';

const ORANGE = new THREE.Color(0xf7931a);
const HOT = new THREE.Color(0xffd27a);

// Body profile along the length (0 = snout, 1 = tail stock): [position, radius]
const PROFILE = [
    [0.00, 0.15], [0.03, 1.0], [0.08, 1.5], [0.16, 1.85], [0.28, 2.05], [0.40, 2.05],
    [0.52, 1.85], [0.62, 1.5], [0.72, 1.1], [0.82, 0.7], [0.92, 0.38], [1.00, 0.22]
];
const LENGTH = 16;
const SPLIT = 0.6; // front part / tail part (the tail bends)

function lathePart(from, to) {
    // Sample the profile evenly between from and to, so front and tail meet without a gap
    const pts = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
        const s = from + (to - from) * (i / steps);
        pts.push(new THREE.Vector2(Math.max(0.02, radiusAt(s)), -(s - from) * LENGTH));
    }
    const geo = new THREE.LatheGeometry(pts, 28);
    geo.rotateX(Math.PI / 2);           // lathe axis Y -> Z: snout at z = 0, body toward -Z (the whale swims toward +Z, the viewer)
    geo.scale(1.0, 0.8, 1.0);           // a bit flatter than round
    return geo;
}

function finGeometry(len, width) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.6, len * 0.2, width * 0.5, len * 0.8, width * 0.12, len);
    s.bezierCurveTo(-width * 0.05, len * 0.7, -width * 0.2, len * 0.3, 0, 0);
    return new THREE.ShapeGeometry(s, 12);
}

function flukeGeometry() {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(1.2, -0.6, 3.6, -1.0, 4.6, -2.6);
    s.bezierCurveTo(3.2, -1.9, 1.6, -1.6, 0, -1.1);
    s.bezierCurveTo(-1.6, -1.6, -3.2, -1.9, -4.6, -2.6);
    s.bezierCurveTo(-3.6, -1.0, -1.2, -0.6, 0, 0);
    const geo = new THREE.ShapeGeometry(s, 16);
    geo.rotateX(Math.PI / 2); // lie flat, pointing backward (-Y -> -Z)
    return geo;
}

let SHARED = null;
function shared() {
    if (SHARED) return SHARED;
    const front = lathePart(0, SPLIT);
    const tail = lathePart(SPLIT, 1);
    // Belly grooves: short lines along the underside of the front body (z = -s * LENGTH in front space)
    const grooves = [];
    for (let k = -3; k <= 3; k++) {
        const a = Math.PI / 2 + k * 0.17;
        for (let i = 0; i < 14; i++) {
            const s0 = 0.05 + i * 0.03, s1 = s0 + 0.03;
            const r0 = radiusAt(s0) * 1.01, r1 = radiusAt(s1) * 1.01;
            grooves.push(Math.cos(a) * r0, -Math.sin(a) * r0 * 0.8, -s0 * LENGTH);
            grooves.push(Math.cos(a) * r1, -Math.sin(a) * r1 * 0.8, -s1 * LENGTH);
        }
    }
    const grooveGeo = new THREE.BufferGeometry();
    grooveGeo.setAttribute('position', new THREE.Float32BufferAttribute(grooves, 3));

    const pectoral = finGeometry(5.5, 1.6);
    const dorsal = finGeometry(1.2, 0.9);
    const fluke = flukeGeometry();
    const wake = new THREE.PlaneGeometry(3.2, 26, 1, 1);
    wake.rotateX(Math.PI / 2); // uv.y = 1 at +Z (right behind the tail)
    const pectoralEdge = new THREE.EdgesGeometry(pectoral);
    const dorsalEdge = new THREE.EdgesGeometry(dorsal);
    const flukeEdge = new THREE.EdgesGeometry(fluke);
    // Mouth line along both sides of the head
    const mouth = [];
    for (const side of [-1, 1]) {
        for (let i = 0; i < 10; i++) {
            const s0 = 0.02 + i * 0.022, s1 = s0 + 0.022;
            const y0 = -0.15 - Math.sin((s0 / 0.24) * Math.PI) * 0.35, y1 = -0.15 - Math.sin((s1 / 0.24) * Math.PI) * 0.35;
            mouth.push(side * radiusAt(s0) * 1.0, y0 * radiusAt(s0), -s0 * LENGTH);
            mouth.push(side * radiusAt(s1) * 1.0, y1 * radiusAt(s1), -s1 * LENGTH);
        }
    }
    const mouthGeo = new THREE.BufferGeometry();
    mouthGeo.setAttribute('position', new THREE.Float32BufferAttribute(mouth, 3));
    const eye = new THREE.SphereGeometry(0.14, 8, 8);
    const hitbox = new THREE.BoxGeometry(10, 6, 20);
    SHARED = { front, tail, grooveGeo, mouthGeo, pectoral, dorsal, fluke, pectoralEdge, dorsalEdge, flukeEdge, wake, eye, hitbox };
    return SHARED;
}

function radiusAt(s) {
    for (let i = 1; i < PROFILE.length; i++) {
        if (s <= PROFILE[i][0]) {
            const [s0, r0] = PROFILE[i - 1], [s1, r1] = PROFILE[i];
            return r0 + (r1 - r0) * ((s - s0) / (s1 - s0));
        }
    }
    return PROFILE[PROFILE.length - 1][1];
}

function hologramMaterial(color, strength) {
    return new THREE.ShaderMaterial({
        uniforms: { uColor: { value: color.clone() }, uHot: { value: HOT.clone() }, uStrength: { value: strength }, uTime: { value: 0 } },
        vertexShader: `
            varying vec3 vN; varying vec3 vV; varying vec3 vP;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vN = normalize(normalMatrix * normal);
                vV = normalize(-mv.xyz);
                vP = position;
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uColor; uniform vec3 uHot; uniform float uStrength; uniform float uTime;
            varying vec3 vN; varying vec3 vV; varying vec3 vP;
            void main() {
                float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
                // Panel lines running along the body (the "machine whale" look), slowly flowing
                float bands = smoothstep(0.95, 1.0, abs(sin(vP.z * 1.1 + uTime * 1.5)));
                float rings = smoothstep(0.96, 1.0, abs(sin(atan(vP.y, vP.x) * 6.0)));
                float body = 0.12 + rim * 1.05 + bands * 0.18 + rings * 0.14;
                vec3 col = mix(uColor, uHot, rim * 0.6) * body * uStrength;
                gl_FragColor = vec4(col, clamp(body, 0.0, 1.0));
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
}

// Fins and flukes are flat: a translucent fill plus a bright outline reads better than a rim shader
function finMaterial(color, strength) {
    const m = new THREE.MeshBasicMaterial({
        color: color.clone().multiplyScalar(0.55 * strength), transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    return m;
}

function glowLineMaterial(color, opacity) {
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    m.color.multiplyScalar(1.4);
    return m;
}

function wakeMaterial(color) {
    return new THREE.ShaderMaterial({
        uniforms: { uColor: { value: color.clone() }, uTime: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
            uniform vec3 uColor; uniform float uTime; varying vec2 vUv;
            void main() {
                float along = vUv.y;                       // 1 = at the tail, 0 = far behind
                float across = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 1.6);
                float flicker = 0.8 + 0.2 * sin(uTime * 9.0 + along * 30.0);
                float a = pow(along, 1.8) * across * flicker * 0.45;
                gl_FragColor = vec4(uColor * 1.3, a);
            }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
}

/**
 * Build a whale. tier 0 = whale, 1 = mega whale, 2 = leviathan.
 * Returns { group, hitbox, update(time) }.
 */
export function createWhale(tier = 0) {
    const g = shared();
    const scale = [0.8, 1.2, 1.75][tier] ?? 0.8;
    const strength = [0.75, 0.85, 1.0][tier] ?? 0.75; // soft: whales pass close to the viewer
    const color = tier === 2 ? new THREE.Color(0xff6a1a) : ORANGE;

    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const hitbox = new THREE.Mesh(g.hitbox, new THREE.MeshBasicMaterial({ visible: false }));
    group.add(hitbox);

    const holo = hologramMaterial(color, strength);
    const front = new THREE.Mesh(g.front, holo);
    front.position.z = (SPLIT * LENGTH) / 2;          // centre the whale around the origin
    body.add(front);

    const lineMat = glowLineMaterial(color, 0.6);
    front.add(new THREE.LineSegments(g.grooveGeo, lineMat));
    front.add(new THREE.LineSegments(g.mouthGeo, lineMat));
    const finMat = finMaterial(color, strength);
    const edgeMat = glowLineMaterial(color, 0.95);
    const flat = (geo, edge) => { const m = new THREE.Mesh(geo, finMat); m.add(new THREE.LineSegments(edge, edgeMat)); return m; };

    // Tail: pivots at the split so it can swim up and down
    const tailPivot = new THREE.Group();
    tailPivot.position.z = front.position.z - SPLIT * LENGTH;
    body.add(tailPivot);
    const tail = new THREE.Mesh(g.tail, holo);
    tailPivot.add(tail);
    const flukePivot = new THREE.Group();
    flukePivot.position.z = -(1 - SPLIT) * LENGTH;
    tailPivot.add(flukePivot);
    const fluke = flat(g.fluke, g.flukeEdge);
    flukePivot.add(fluke);

    // Pectoral fins (long, like a humpback): from the flank outward, backward and down
    const finFor = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(1.7 * side, -0.9, front.position.z - 0.24 * LENGTH);
        const fin = flat(g.pectoral, g.pectoralEdge);
        const dir = new THREE.Vector3(0.82 * side, -0.38, -0.45).normalize();
        fin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        pivot.add(fin);
        body.add(pivot);
        return pivot;
    };
    const finL = finFor(-1);
    const finR = finFor(1);
    const dorsal = flat(g.dorsal, g.dorsalEdge);
    dorsal.rotation.set(0, Math.PI / 2, -0.9);
    dorsal.position.set(0, 1.35, front.position.z - 0.66 * LENGTH);
    body.add(dorsal);

    const eyeBase = new THREE.Color(0xffd28a);
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeBase.clone(), transparent: true, opacity: 0.8 });
    const eyeL = new THREE.Mesh(g.eye, eyeMat);
    eyeL.position.set(-1.75, -0.15, front.position.z - 0.12 * LENGTH);
    const eyeR = eyeL.clone();
    eyeR.position.x = 1.75;
    body.add(eyeL, eyeR);

    // Glowing wake behind the tail
    const wakeMat = wakeMaterial(color);
    const wake = new THREE.Mesh(g.wake, wakeMat);
    wake.position.set(0, 0, front.position.z - LENGTH - 12);
    body.add(wake);

    group.scale.setScalar(scale);
    const phase = Math.random() * 10;

    return {
        group,
        hitbox,
        // near: 1 far away, smaller when the whale is close to the camera (no glare up close)
        update(time, near = 1) {
            const t = time + phase;
            holo.uniforms.uStrength.value = strength * near;
            finMat.opacity = 0.85 * near;
            lineMat.opacity = 0.6 * near;
            edgeMat.opacity = 0.95 * near;
            wakeMat.uniforms.uColor.value.copy(color).multiplyScalar(near);
            eyeMat.color.copy(eyeBase).multiplyScalar(0.5 + 0.5 * near);
            const beat = 2.2 - tier * 0.4;
            holo.uniforms.uTime.value = t;
            wakeMat.uniforms.uTime.value = t;
            tailPivot.rotation.x = Math.sin(t * beat) * 0.16;
            flukePivot.rotation.x = Math.sin(t * beat - 0.9) * 0.42;
            body.rotation.x = Math.sin(t * beat + 1.4) * 0.05;
            body.rotation.z = Math.sin(t * 0.6) * 0.06;
            finL.rotation.z = Math.sin(t * beat * 0.5) * 0.18;
            finR.rotation.z = -Math.sin(t * beat * 0.5) * 0.18;
        }
    };
}
