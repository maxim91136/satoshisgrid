/**
 * SATOSHIS GRID - the Glider
 * Our own vehicle, built from code (no external model): a manta-like light glider.
 * Dark glassy hull with an orange rim, swept wings with glowing edges, a cyan canopy,
 * twin tail fins and a soft thruster glow. The nose points to +Z, the caller turns it.
 */

import * as THREE from 'three';

// Cool body so the warm whales and the orange trail keep their own colour; orange only at the thruster
const ORANGE = new THREE.Color(0xf7931a);
const HOT = new THREE.Color(0xffd27a);
const CYAN = new THREE.Color(0x00e6d2);
const ICE = new THREE.Color(0x9ff7ff);
const BODY = new THREE.Color(0x19c9d8);

// Dark body with a bright fresnel rim: the silhouette reads from every side, even from behind
function rimMaterial(base, rim, power = 2.2, strength = 1.15) {
    return new THREE.ShaderMaterial({
        uniforms: { uBase: { value: base }, uRim: { value: rim }, uPower: { value: power }, uStrength: { value: strength } },
        vertexShader: `
            varying vec3 vN; varying vec3 vV;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uBase; uniform vec3 uRim; uniform float uPower; uniform float uStrength;
            varying vec3 vN; varying vec3 vV;
            void main() {
                float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower);
                float top = clamp(vN.y * 0.5 + 0.5, 0.0, 1.0);
                vec3 col = uBase * (0.6 + 0.8 * top) + uRim * f * uStrength;
                gl_FragColor = vec4(col, 1.0);
            }
        `,
        side: THREE.DoubleSide
    });
}

function glowLine(geometry, color, opacity = 0.95) {
    const mat = new THREE.LineBasicMaterial({ color: color.clone().multiplyScalar(1.5), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    return new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 20), mat);
}

function additive(color, opacity) {
    return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
}

function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,200,120,1)');
    grad.addColorStop(0.25, 'rgba(247,147,26,0.55)');
    grad.addColorStop(1, 'rgba(247,147,26,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// Wing: swept delta in the XZ plane (nose +Z), one side; mirrored by the caller
function wingGeometry(side) {
    const s = new THREE.Shape();
    // x = outward, y = along z (shape plane), later rotated flat
    s.moveTo(0.5, 2.6);
    s.bezierCurveTo(1.6, 1.6, 3.2, -0.2, 4.6, -2.7);   // leading edge sweeping back
    s.lineTo(4.1, -3.0);                                // wing tip
    s.bezierCurveTo(3.0, -2.1, 1.6, -1.8, 0.5, -2.2);   // trailing edge
    s.lineTo(0.5, 2.6);
    const geo = new THREE.ShapeGeometry(s, 14);
    geo.rotateX(Math.PI / 2);   // shape y -> world z (nose side +Z)
    if (side < 0) geo.scale(-1, 1, 1);
    return geo;
}

const ART_URL = new URL('../assets/manta.webp', import.meta.url).href;
const ART_W = 16, ART_H = ART_W * 481 / 1200;

export function createGlider() {
    const outer = new THREE.Group();
    const root = new THREE.Group();   // procedural fallback, hidden once the artwork has loaded
    outer.add(root);
    const pulse = [];

    // ---- Hull: a flattened teardrop, nose to +Z ----
    const prof = [[0, 0.06], [0.05, 0.42], [0.14, 0.68], [0.3, 0.82], [0.48, 0.78], [0.66, 0.6], [0.82, 0.38], [0.94, 0.22], [1, 0.12]];
    const pts = prof.map(([s, r]) => new THREE.Vector2(r, 3.4 - s * 7.2));
    const hullGeo = new THREE.LatheGeometry(pts, 24);
    hullGeo.rotateX(Math.PI / 2);   // lathe axis Y -> Z, nose to +Z
    hullGeo.scale(1.05, 0.5, 1);
    const hull = new THREE.Mesh(hullGeo, rimMaterial(new THREE.Color(0x041c26), BODY, 2.0, 1.4));
    root.add(hull);

    // ---- Panel lines: thin glowing rings around the hull, like the concept art ----
    for (const s of [0.2, 0.36, 0.55, 0.72]) {
        const r = prof.reduce((a, b) => (Math.abs(b[0] - s) < Math.abs(a[0] - s) ? b : a))[1];
        const z = 3.4 - s * 7.2;
        const pts = [];
        for (let k = 0; k <= 32; k++) {
            const a = (k / 32) * Math.PI;
            pts.push(new THREE.Vector3(Math.cos(a) * r * 1.05 * 1.01, Math.sin(a) * r * 0.5 * 1.01, z));
        }
        const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
        root.add(ring);
    }

    // ---- Spine light along the top ----
    const spineGeo = new THREE.BoxGeometry(0.08, 0.05, 5.4);
    const spine = new THREE.Mesh(spineGeo, additive(ICE, 0.95));
    spine.position.set(0, 0.42, -0.4);
    root.add(spine);

    // ---- Canopy: cyan glass dome ----
    const canopyGeo = new THREE.SphereGeometry(0.62, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    canopyGeo.scale(1, 1.0, 1.9);
    const canopy = new THREE.Mesh(canopyGeo, rimMaterial(new THREE.Color(0x03242b), ORANGE, 1.6, 1.3));
    canopy.position.set(0, 0.34, 0.9);
    root.add(canopy);

    // ---- Wings ----
    for (const side of [-1, 1]) {
        const wGeo = wingGeometry(side);
        const wing = new THREE.Mesh(wGeo, rimMaterial(new THREE.Color(0x05161d), BODY, 1.4, 0.8));
        wing.rotation.z = side * 0.14;     // slight dihedral
        wing.position.y = -0.05;
        root.add(wing);
        const edges = glowLine(wGeo, ICE, 1);
        edges.rotation.z = wing.rotation.z;
        edges.position.copy(wing.position);
        root.add(edges);

        // wing tip light
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), additive(ICE, 1));
        tip.position.set(side * 4.35, -0.05 + Math.sin(0.14) * 4.35, -2.85);
        root.add(tip);
        pulse.push(tip);

        // twin tail fin, leaning outward
        const finShape = new THREE.Shape();
        finShape.moveTo(0, 0); finShape.lineTo(0.9, 1.5); finShape.lineTo(1.5, 1.5); finShape.lineTo(1.5, 0); finShape.lineTo(0, 0);
        const finGeo = new THREE.ShapeGeometry(finShape);
        finGeo.rotateY(Math.PI / 2);
        finGeo.translate(0, 0, 0);
        const fin = new THREE.Mesh(finGeo, rimMaterial(new THREE.Color(0x05161d), BODY, 1.2, 0.9));
        fin.position.set(side * 0.75, 0.05, -2.6);
        fin.rotation.z = side * -0.35;
        fin.scale.set(1, 1.5, 1);
        root.add(fin);
        const finEdge = glowLine(finGeo, ICE, 1);
        finEdge.position.copy(fin.position);
        finEdge.rotation.copy(fin.rotation);
        finEdge.scale.copy(fin.scale);
        root.add(finEdge);
    }

    // ---- Thruster: ring plus soft glow, visible from behind ----
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 10, 28), additive(HOT, 1));
    ring.position.set(0, 0.02, -3.78);
    root.add(ring);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    glow.scale.set(3.4, 3.4, 1);
    glow.position.set(0, 0.05, -4.0);
    root.add(glow);

    // ---- Under glow on the grid ----
    const under = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    under.rotation.x = -Math.PI / 2;
    under.position.set(0, -0.85, -0.4);
    under.scale.set(1.3, 2.0, 1);
    root.add(under);

    // ---- Artwork: the concept manta as a camera-facing plate with its own thruster glow ----
    const art = new THREE.Mesh(new THREE.PlaneGeometry(ART_W, ART_H),
        new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }));
    art.rotation.y = Math.PI;          // the caller turns the glider by PI, this turns it back to the camera
    art.position.set(0, 2.0, 0);
    art.visible = false;
    const artGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    artGlow.scale.set(3.2, 3.2, 1);
    artGlow.position.set((0.503 - 0.5) * ART_W, (0.5 - 0.617) * ART_H, 0.05);
    art.add(artGlow);
    outer.add(art);
    new THREE.TextureLoader().load(ART_URL, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        art.material.map = tex;
        art.material.opacity = 1;
        art.material.color.setScalar(1.35);   // lift the dark hull a little so it reads against the grid
        art.material.needsUpdate = true;
        art.visible = true;
        root.visible = false;
    });

    outer.userData.update = (time) => {
        const k = 0.5 + 0.5 * Math.sin(time * 2.4);
        glow.material.opacity = 0.72 + 0.28 * k;
        artGlow.material.opacity = 0.7 + 0.3 * k;
        pulse.forEach((m, i) => m.scale.setScalar(0.85 + 0.3 * (0.5 + 0.5 * Math.sin(time * 3 + i * 1.7))));
        under.material.opacity = 0.45 + 0.15 * k;
    };
    outer.userData.disposable = true;
    return outer;
}
