/**
 * SATOSHIS GRID - Whales of light
 * Big payments swim through the grid as whales made of light. Each rank has its own creature:
 *   WHALE (10 BTC+)       humpback: long wing-like flippers, belly grooves, Bitcoin orange
 *   MEGA WHALE (50 BTC+)  sperm whale: huge faceted block head, golden, sends out sonar rings
 *   MEGALODON (500 BTC+)  giant prehistoric shark: pointed snout, tall dorsal fin, gill slits,
 *                         rows of glowing teeth, a sickle tail; glowing red, swims with a sideways sweep
 * Sizes grow strongly with rank: about 12, 25 and 42 units long.
 * Procedural geometry (built once per kind), a fresnel "hologram" shader, segment-wise swimming.
 */

import * as THREE from 'three';

// ---------- Kinds ----------

const KINDS = [
    {   // humpback
        name: 'humpback',
        color: 0xf7931a, hot: 0xffd27a,
        length: 16, radial: 28, flat: 0.8, scale: 0.75, strength: 0.65,
        profile: [[0, 0.15], [0.03, 1.0], [0.08, 1.5], [0.16, 1.85], [0.28, 2.05], [0.4, 2.05], [0.52, 1.85], [0.62, 1.5], [0.72, 1.1], [0.82, 0.7], [0.92, 0.38], [1, 0.22]],
        cuts: [0, 0.6, 1],
        swim: 'vertical', beat: 2.2, amp: 0.16,
        pectoral: { at: 0.24, len: 5.5, width: 1.6, pairs: 1 },
        dorsal: [{ at: 0.66, len: 1.2 }],
        fluke: 1.0,
        grooves: true
    },
    {   // sperm whale
        name: 'sperm',
        color: 0xe9a93c, hot: 0xffe2a8,
        length: 20, radial: 8, flat: 0.95, scale: 1.25, strength: 0.62,
        profile: [[0, 1.55], [0.015, 1.95], [0.08, 2.15], [0.3, 2.2], [0.38, 2.0], [0.5, 1.7], [0.64, 1.25], [0.78, 0.8], [0.9, 0.45], [1, 0.22]],
        cuts: [0, 0.45, 0.75, 1],
        swim: 'vertical', beat: 1.7, amp: 0.13,
        pectoral: { at: 0.42, len: 2.4, width: 1.1, pairs: 1 },
        dorsal: [{ at: 0.58, len: 0.7 }, { at: 0.66, len: 0.55 }, { at: 0.73, len: 0.45 }],
        fluke: 1.25,
        sonar: true
    },
    {   // megalodon
        name: 'megalodon',
        color: 0xff3d14, hot: 0xffb36b,
        length: 22, radial: 20, flat: 1.0, wide: 0.78, scale: 1.9, strength: 0.92,
        profile: [[0, 0.08], [0.04, 0.75], [0.1, 1.35], [0.2, 1.8], [0.32, 2.0], [0.45, 1.85], [0.6, 1.4], [0.75, 0.85], [0.88, 0.42], [1, 0.22]],
        cuts: [0, 0.35, 0.6, 0.8, 1],
        swim: 'lateral', beat: 1.3, amp: 0.15,
        pectoral: { at: 0.3, len: 5.2, width: 1.9, pairs: 1 },
        dorsal: [{ at: 0.36, len: 4.4 }, { at: 0.8, len: 0.9 }],
        sharkTail: 1.25,
        gills: true,
        teeth: 11,
        aura: true
    }
];

// ---------- Geometry helpers ----------

function radiusAt(profile, s) {
    for (let i = 1; i < profile.length; i++) {
        if (s <= profile[i][0]) {
            const [s0, r0] = profile[i - 1], [s1, r1] = profile[i];
            return r0 + (r1 - r0) * ((s - s0) / (s1 - s0));
        }
    }
    return profile[profile.length - 1][1];
}

// One body segment from s=from to s=to; local z = 0 at its front, body toward -Z
function segmentGeometry(kind, from, to) {
    const pts = [];
    const steps = Math.max(6, Math.round((to - from) * 34));
    for (let i = 0; i <= steps; i++) {
        const s = from + (to - from) * (i / steps);
        pts.push(new THREE.Vector2(Math.max(0.02, radiusAt(kind.profile, s)), -(s - from) * kind.length));
    }
    const geo = new THREE.LatheGeometry(pts, kind.radial);
    geo.rotateX(Math.PI / 2);
    geo.scale(kind.wide || 1, kind.flat, 1);
    return geo;
}

function finGeometry(len, width) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.6, len * 0.2, width * 0.5, len * 0.8, width * 0.12, len);
    s.bezierCurveTo(-width * 0.05, len * 0.7, -width * 0.2, len * 0.3, 0, 0);
    return new THREE.ShapeGeometry(s, 12);
}

function flukeGeometry(k) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(1.2 * k, -0.6 * k, 3.6 * k, -1.0 * k, 4.6 * k, -2.6 * k);
    s.bezierCurveTo(3.2 * k, -1.9 * k, 1.6 * k, -1.6 * k, 0, -1.1 * k);
    s.bezierCurveTo(-1.6 * k, -1.6 * k, -3.2 * k, -1.9 * k, -4.6 * k, -2.6 * k);
    s.bezierCurveTo(-3.6 * k, -1.0 * k, -1.2 * k, -0.6 * k, 0, 0);
    const geo = new THREE.ShapeGeometry(s, 16);
    geo.rotateX(Math.PI / 2);
    return geo;
}

// Vertical sickle tail of a shark, upper lobe longer; lies in the YZ plane, pointing back (-Z)
function sharkTailGeometry(k) {
    const s = new THREE.Shape();
    s.moveTo(0, 0.5 * k);
    s.bezierCurveTo(1.4 * k, 1.6 * k, 2.8 * k, 3.4 * k, 3.6 * k, 4.6 * k);
    s.bezierCurveTo(2.6 * k, 2.6 * k, 1.8 * k, 1.0 * k, 1.1 * k, 0.1 * k);
    s.bezierCurveTo(1.8 * k, -0.9 * k, 2.4 * k, -1.8 * k, 2.6 * k, -2.8 * k);
    s.bezierCurveTo(1.6 * k, -1.8 * k, 0.8 * k, -0.9 * k, 0, -0.5 * k);
    s.lineTo(0, 0.5 * k);
    const geo = new THREE.ShapeGeometry(s, 16);
    geo.rotateY(Math.PI / 2);
    return geo;
}

const CACHE = new Map();
function kindGeometry(tier) {
    if (CACHE.has(tier)) return CACHE.get(tier);
    const kind = KINDS[tier];
    const segs = [];
    for (let i = 0; i < kind.cuts.length - 1; i++) segs.push(segmentGeometry(kind, kind.cuts[i], kind.cuts[i + 1]));
    const pec = finGeometry(kind.pectoral.len, kind.pectoral.width);
    const g = {
        segs,
        pectoral: pec, pectoralEdge: new THREE.EdgesGeometry(pec),
        dorsal: (kind.dorsal || []).map((d) => { const f = finGeometry(d.len, d.len * 0.75); return { geo: f, edge: new THREE.EdgesGeometry(f) }; }),
        fluke: kind.sharkTail ? sharkTailGeometry(kind.sharkTail) : flukeGeometry(kind.fluke), flukeEdge: null,
        eye: new THREE.SphereGeometry(0.14, 8, 8),
        wake: (() => { const w = new THREE.PlaneGeometry(3.2 * (kind.fluke || kind.sharkTail), 26, 1, 1); w.rotateX(Math.PI / 2); return w; })(),
        hitbox: new THREE.BoxGeometry(10 * kind.scale, 6 * kind.scale, kind.length * 1.2)
    };
    g.flukeEdge = new THREE.EdgesGeometry(g.fluke);
    if (kind.grooves) {
        const pts = [];
        for (let k = -3; k <= 3; k++) {
            const a = Math.PI / 2 + k * 0.17;
            for (let i = 0; i < 14; i++) {
                const s0 = 0.05 + i * 0.03, s1 = s0 + 0.03;
                const r0 = radiusAt(kind.profile, s0) * 1.01, r1 = radiusAt(kind.profile, s1) * 1.01;
                pts.push(Math.cos(a) * r0, -Math.sin(a) * r0 * kind.flat, -s0 * kind.length);
                pts.push(Math.cos(a) * r1, -Math.sin(a) * r1 * kind.flat, -s1 * kind.length);
            }
        }
        g.grooves = new THREE.BufferGeometry();
        g.grooves.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    }
    if (kind.teeth) { g.tooth = new THREE.ConeGeometry(0.09, 0.42, 4); g.tooth.rotateX(Math.PI); }
    if (kind.gills) {
        const pts = [];
        for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
            const sz = 0.2 + k * 0.022, r = radiusAt(kind.profile, sz) * 1.01, w = kind.wide || 1;
            for (let i = 0; i < 6; i++) {
                const a0 = -0.55 + i * 0.18, a1 = a0 + 0.18;
                pts.push(side * Math.cos(a0) * r * w, Math.sin(a0) * r * kind.flat, -sz * kind.length);
                pts.push(side * Math.cos(a1) * r * w, Math.sin(a1) * r * kind.flat, -sz * kind.length);
            }
        }
        g.gills = new THREE.BufferGeometry();
        g.gills.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    }
    if (kind.sonar) g.ring = new THREE.RingGeometry(0.92, 1, 48);
    if (kind.aura) g.aura = new THREE.SphereGeometry(1, 24, 16);
    CACHE.set(tier, g);
    return g;
}

// ---------- Materials ----------

function hologramMaterial(color, hot, strength) {
    return new THREE.ShaderMaterial({
        uniforms: { uColor: { value: color.clone() }, uHot: { value: hot.clone() }, uStrength: { value: strength }, uTime: { value: 0 } },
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
                float bands = smoothstep(0.95, 1.0, abs(sin(vP.z * 1.1 + uTime * 1.5)));
                float rings = smoothstep(0.96, 1.0, abs(sin(atan(vP.y, vP.x) * 6.0)));
                float body = 0.12 + rim * 1.05 + bands * 0.18 + rings * 0.14;
                vec3 col = mix(uColor, uHot, rim * 0.6) * body * uStrength;
                gl_FragColor = vec4(col, clamp(body, 0.0, 1.0));
            }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
}

function flatMaterial(color, strength) {
    return new THREE.MeshBasicMaterial({
        color: color.clone().multiplyScalar(0.55 * strength), transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
}

function lineMaterial(color, opacity) {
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
                float along = vUv.y;
                float across = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 1.6);
                float flicker = 0.8 + 0.2 * sin(uTime * 9.0 + along * 30.0);
                gl_FragColor = vec4(uColor * 1.3, pow(along, 1.8) * across * flicker * 0.45);
            }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
}

// Dark-red halo around the megalodon: bright at the silhouette, invisible in the middle
function auraMaterial(color) {
    return new THREE.ShaderMaterial({
        uniforms: { uColor: { value: color.clone() }, uStrength: { value: 1 } },
        vertexShader: `
            varying vec3 vN; varying vec3 vV;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uColor; uniform float uStrength; varying vec3 vN; varying vec3 vV;
            void main() {
                float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
                gl_FragColor = vec4(uColor * 0.6, f * 0.1 * uStrength);
            }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide
    });
}

// ---------- Whale ----------

/**
 * Build a whale of the given rank. tier 0 = whale (humpback), 1 = mega whale (sperm whale),
 * 2 = megalodon (giant shark). Returns { group, hitbox, update(time, near) }.
 */
export function createWhale(tier = 0) {
    const t = Math.max(0, Math.min(2, tier | 0));
    const kind = KINDS[t];
    const g = kindGeometry(t);
    const color = new THREE.Color(kind.color);
    const hot = new THREE.Color(kind.hot);
    const L = kind.length;

    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);
    const hitbox = new THREE.Mesh(g.hitbox, new THREE.MeshBasicMaterial({ visible: false }));
    group.add(hitbox);

    const holo = hologramMaterial(color, hot, kind.strength);
    const flatMat = flatMaterial(color, kind.strength);
    const lineMat = lineMaterial(color, 0.6);
    const edgeMat = lineMaterial(color, 0.95);
    const hotMat = new THREE.MeshBasicMaterial({ color: hot.clone(), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const flat = (geo, edge) => { const m = new THREE.Mesh(geo, flatMat); m.add(new THREE.LineSegments(edge, edgeMat)); return m; };

    // Segment chain: each pivot sits at the front of its segment, children follow
    const pivots = [];
    let parent = body;
    for (let i = 0; i < g.segs.length; i++) {
        const pivot = new THREE.Group();
        pivot.position.z = i === 0 ? L / 2 : -(kind.cuts[i] - kind.cuts[i - 1]) * L;
        pivot.add(new THREE.Mesh(g.segs[i], holo));
        parent.add(pivot);
        pivots.push(pivot);
        parent = pivot;
    }
    // Map a body position s (0..1) to its segment pivot and local z
    const at = (s) => {
        let i = kind.cuts.length - 2;
        for (let k = 0; k < kind.cuts.length - 1; k++) if (s <= kind.cuts[k + 1]) { i = k; break; }
        return { pivot: pivots[i], z: -(s - kind.cuts[i]) * L };
    };

    if (g.grooves) pivots[0].add(new THREE.LineSegments(g.grooves, lineMat));
    if (g.gills) pivots[0].add(new THREE.LineSegments(g.gills, edgeMat));

    // Flippers
    const fins = [];
    for (let p = 0; p < kind.pectoral.pairs; p++) {
        const s = kind.pectoral.at + p * 0.16;
        const { pivot, z } = at(s);
        const r = radiusAt(kind.profile, s);
        for (const side of [-1, 1]) {
            const holder = new THREE.Group();
            holder.position.set(side * r * 0.85 * (kind.wide || 1), -r * 0.45 * kind.flat, z);
            const fin = flat(g.pectoral, g.pectoralEdge);
            fin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.82 * side, -0.38, -0.45).normalize());
            holder.add(fin);
            pivot.add(holder);
            fins.push({ holder, side });
        }
    }

    // Dorsal fin(s) / humps
    (kind.dorsal || []).forEach((d, i) => {
        const { pivot, z } = at(d.at);
        const f = flat(g.dorsal[i].geo, g.dorsal[i].edge);
        f.rotation.set(0, Math.PI / 2, kind.sharkTail ? -0.45 : -0.9);
        f.position.set(0, radiusAt(kind.profile, d.at) * kind.flat * 0.95, z);
        pivot.add(f);
    });

    // Megalodon: two rows of glowing teeth along the open jaw
    if (kind.teeth) {
        for (let i = 0; i < kind.teeth; i++) {
            const u = i / (kind.teeth - 1) * 2 - 1;          // -1..1 around the mouth
            const sz = 0.05 + Math.abs(u) * 0.07;
            const r = radiusAt(kind.profile, sz) * 0.9;
            const x = u * r * (kind.wide || 1), y = -r * 0.55 * kind.flat;
            const top = new THREE.Mesh(g.tooth, hotMat);
            top.position.set(x, y + 0.3, -sz * L);
            pivots[0].add(top);
            const bottom = new THREE.Mesh(g.tooth, hotMat);
            bottom.rotation.x = Math.PI;
            bottom.position.set(x, y - 0.25, -sz * L - 0.15);
            pivots[0].add(bottom);
        }
    }

    // Tail fluke on the last segment
    const last = pivots[pivots.length - 1];
    const flukePivot = new THREE.Group();
    flukePivot.position.z = -(1 - kind.cuts[kind.cuts.length - 2]) * L;
    flukePivot.add(flat(g.fluke, g.flukeEdge));
    last.add(flukePivot);

    // Eyes
    const eyeBase = hot.clone();
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeBase.clone(), transparent: true, opacity: 0.85 });
        for (let e = 0; e < 1; e++) {
        const s = 0.1 + e * 0.035;
        const r = radiusAt(kind.profile, s);
        for (const side of [-1, 1]) {
            const eye = new THREE.Mesh(g.eye, eyeMat);
            eye.position.set(side * r * 0.92 * (kind.wide || 1), r * 0.25, -s * L);
            pivots[0].add(eye);
        }
    }

    // Wake behind the tail
    const wakeMat = wakeMaterial(color);
    const wake = new THREE.Mesh(g.wake, wakeMat);
    wake.position.z = flukePivot.position.z - 13;
    last.add(wake);

    // Mega whale: sonar rings pulse out in front of its head
    const sonar = [];
    if (g.ring) {
        for (let i = 0; i < 3; i++) {
            const m = new THREE.MeshBasicMaterial({ color: hot.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
            const ring = new THREE.Mesh(g.ring, m);
            ring.position.z = 0.5;
            pivots[0].add(ring);
            sonar.push({ ring, m, offset: i / 3 });
        }
    }

    // Megalodon: dark-red aura
    let aura = null;
    if (g.aura) {
        aura = new THREE.Mesh(g.aura, auraMaterial(color));
        aura.scale.set(4.5, 4.5, L * 0.6);
        body.add(aura);
    }

    group.scale.setScalar(kind.scale);
    const phase = Math.random() * 10;

    return {
        group,
        hitbox,
        kind: kind.name,
        // near: 1 far away, smaller close to the camera (no glare up close)
        update(time, near = 1) {
            const tt = time + phase;
            holo.uniforms.uTime.value = tt;
            holo.uniforms.uStrength.value = kind.strength * near;
            wakeMat.uniforms.uTime.value = tt;
            wakeMat.uniforms.uColor.value.copy(color).multiplyScalar(near);
            flatMat.opacity = 0.85 * near;
            lineMat.opacity = 0.6 * near;
            edgeMat.opacity = 0.95 * near;
            hotMat.opacity = 0.9 * near;
            eyeMat.color.copy(eyeBase).multiplyScalar(0.5 + 0.5 * near);

            // Swimming: each segment follows the one in front with a delay
            for (let i = 1; i < pivots.length; i++) {
                const w = Math.sin(tt * kind.beat - i * 0.9) * kind.amp * (0.6 + i * 0.25);
                if (kind.swim === 'lateral') pivots[i].rotation.y = w;
                else pivots[i].rotation.x = w;
            }
            const flap = Math.sin(tt * kind.beat - pivots.length * 0.9) * 0.4;
            if (kind.swim === 'lateral') flukePivot.rotation.y = flap; else flukePivot.rotation.x = flap;
            if (kind.swim === 'lateral') {
                body.rotation.y = Math.sin(tt * kind.beat * 0.5) * 0.05;
            } else {
                body.rotation.x = Math.sin(tt * kind.beat + 1.4) * 0.05;
                body.rotation.z = Math.sin(tt * 0.6) * 0.06;
            }
            fins.forEach((f) => { f.holder.rotation.z = Math.sin(tt * kind.beat * 0.5) * 0.18 * f.side; });

            sonar.forEach((s) => {
                const k = (tt * 0.35 + s.offset) % 1;
                s.ring.scale.setScalar(1 + k * 7);
                s.ring.position.z = 0.5 + k * 5;
                s.m.opacity = (1 - k) * (1 - k) * 0.55 * near;
            });

            if (aura) aura.material.uniforms.uStrength.value = (0.7 + 0.3 * Math.sin(tt * 0.8)) * near;
        }
    };
}
