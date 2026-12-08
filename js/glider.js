/**
 * SATOSHIS GRID - the Glider
 * The manta glider painted with Gemini (assets/manta.webp), seen from behind like the camera does.
 * A camera-facing plate with a living thruster glow; the caller turns the group by PI, so the plate turns back.
 */

import * as THREE from 'three';

const ART_URL = new URL('../assets/manta.webp', import.meta.url).href;
const ART_W = 8.5, ART_H = ART_W * 470 / 1200;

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

export function createGlider() {
    const root = new THREE.Group();

    const art = new THREE.Mesh(new THREE.PlaneGeometry(ART_W, ART_H),
        new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }));
    art.rotation.y = Math.PI;
    art.position.set(0, 1.2, 0);
    art.renderOrder = 10;                 // the hero is never hidden behind a passing animal
    art.material.depthTest = false;
    root.add(art);

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0.85 }));
    glow.renderOrder = 11;
    glow.scale.set(1.8, 1.8, 1);
    glow.position.set((0.503 - 0.5) * ART_W, (0.5 - 0.617) * ART_H, 0.05);
    art.add(glow);

    const under = new THREE.Mesh(new THREE.CircleGeometry(2.0, 32), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    under.rotation.x = -Math.PI / 2;
    under.position.set(0, -0.85, -0.4);
    under.scale.set(1.6, 2.0, 1);
    root.add(under);

    new THREE.TextureLoader().load(ART_URL, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        art.material.map = tex;
        art.material.opacity = 1;
        art.material.color.setScalar(1.35);   // lift the dark hull a little so it reads against the grid
        art.material.needsUpdate = true;
    });

    root.userData.update = (time, height = 1) => {
        const k = 0.5 + 0.5 * Math.sin(time * 2.4);
        glow.material.opacity = 0.7 + 0.3 * k;
        // the glow stays on the sea floor and fades as the manta climbs
        under.position.y = (0.12 - height) / root.scale.y;
        under.material.opacity = (0.32 + 0.12 * k) / (1 + Math.max(0, height - 1) * 0.35);
    };
    root.userData.disposable = true;
    return root;
}
