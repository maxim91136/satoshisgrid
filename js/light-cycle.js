/**
 * SATOSHIS GRID - The glider, its light trail and the forming block
 */

import * as THREE from 'three';
import { createGlider } from './glider.js';
import { createTesseract } from './tesseract.js';
import { progress, breathe } from './blockclock.js';
import { rideLife } from './ride.js';
import { specialBlock } from './logic.js';

const BITCOIN_ORANGE = 0xf7931a;
const ROAD_CYAN = 0x00ffff;

// SHARED GEOMETRIES for monuments and particles (prevents memory leak!)
const SHARED_MONUMENT_GEOMETRIES = {
    block: new THREE.BoxGeometry(4, 4, 4),
    half: new THREE.BoxGeometry(2, 4, 4),
    seam: new THREE.PlaneGeometry(4.2, 4.2),
    particle: new THREE.SphereGeometry(0.2, 6, 6)
};
// EdgesGeometry for monument outline (computed once)
const SHARED_MONUMENT_EDGES = new THREE.EdgesGeometry(SHARED_MONUMENT_GEOMETRIES.block);
const SHARED_HALF_EDGES = new THREE.EdgesGeometry(SHARED_MONUMENT_GEOMETRIES.half);

// Circuit texture for the block cube (drawn once on a canvas, like the key art's glowing circuit block)
let CIRCUIT_TEXTURE = null;
function circuitTexture() {
    if (CIRCUIT_TEXTURE) return CIRCUIT_TEXTURE;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    x.fillStyle = '#2a0f00';
    x.fillRect(0, 0, size, size);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    x.lineCap = 'square';
    const trace = (w, color) => {
        x.strokeStyle = color; x.lineWidth = w;
        for (let i = 0; i < 26; i++) {
            let px = Math.round(rnd() * 16) * 16, py = Math.round(rnd() * 16) * 16;
            x.beginPath(); x.moveTo(px, py);
            for (let k = 0; k < 4; k++) {
                if (rnd() < 0.5) px += (rnd() < 0.5 ? -1 : 1) * 16 * (1 + Math.floor(rnd() * 4));
                else py += (rnd() < 0.5 ? -1 : 1) * 16 * (1 + Math.floor(rnd() * 4));
                x.lineTo(px, py);
            }
            x.stroke();
            x.fillStyle = color; x.fillRect(px - 4, py - 4, 8, 8);
        }
    };
    seed = 7; trace(7, 'rgba(255,140,20,0.35)');
    seed = 7; trace(3, '#ffb347');
    // Frame and a bright core square, like a chip
    x.strokeStyle = '#ffcf80'; x.lineWidth = 6; x.strokeRect(6, 6, size - 12, size - 12);
    x.strokeStyle = '#fff0c8'; x.lineWidth = 4; x.strokeRect(size / 2 - 34, size / 2 - 34, 68, 68);
    x.fillStyle = 'rgba(255,220,150,0.9)'; x.fillRect(size / 2 - 14, size / 2 - 14, 28, 28);
    CIRCUIT_TEXTURE = new THREE.CanvasTexture(c);
    CIRCUIT_TEXTURE.colorSpace = THREE.SRGBColorSpace;
    CIRCUIT_TEXTURE.anisotropy = 4;
    return CIRCUIT_TEXTURE;
}

export class LightCycle {
    constructor(sceneManager, effects) {
        this.sceneManager = sceneManager;
        this.effects = effects;

        this.isDisposed = false;

        this.vehiclePosition = new THREE.Vector3(0, 0, -15);
        this.isMining = true;
        this.fillLevel = 0;
        this.transactionCount = 0;
        this.cubeGroup = new THREE.Group();
        this.particles = [];
        this.monuments = [];
        this.maxMonuments = 10;
        this.bike = null;
        this.trail = null;

        // Trick animation system
        this.trickState = 'cruise';  // cruise, curve, wiggle
        this.trickTime = 0;
        this.trickDuration = 0;
        this.nextTrickIn = 15 + Math.random() * 15; // calm: 15-30s before the first trick
        this.baseRotation = { x: 0, y: Math.PI, z: 0 };
        this.curveDirection = 1;

        // Reusable math objects (avoid per-frame allocations)
        this._tmpPos = new THREE.Vector3();
        this._tmpPos2 = new THREE.Vector3();
        this._tmpTan = new THREE.Vector3();
        this._tmpUp = new THREE.Vector3(0, 1, 0);
        this._tmpMatrix = new THREE.Matrix4();
        this._tmpQuat = new THREE.Quaternion();
        this._modelForwardFixQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

        // Use shared geometry for particles
        this.particleGeometry = SHARED_MONUMENT_GEOMETRIES.particle;
        this.maxParticles = 15; // Strict limit for stability

        // Pushing block (temporary, after block found)
        this.pushingBlock = null;
        this.pushingBlockTimeout = null;

        this.createFormingBlock();
        this.loadLightCycle();
        // Trail created after bike loads (see loadLightCycle callback)
        this.sceneManager.add(this.cubeGroup);

        // Console command for testing
        window.doBlock = (height = 0) => this.onBlockFound({ height }); // test: doBlock(1050000) shows the halving
    }

    loadLightCycle() {
        // Our own glider, built from code (js/glider.js)
        this.bike = createGlider();
        this.bike.scale.setScalar(1.45);
        this.bike.position.copy(this.vehiclePosition);
        this.bike.position.y = 1;
        this.bike.rotation.y = Math.PI; // Nach vorne ausrichten
        this.cubeGroup.add(this.bike);

        // Create trail after the vehicle exists
        this.createLightTrail();
    }

    createLightTrail() {
        const trailLength = 50;
        const trailHeight = 8;

        // Plane für horizontalen Trail am Boden (wie klassischer Tron Light Cycle Trail)
        // PlaneGeometry(width, depth) - width entlang X, depth entlang Y
        const geometry = new THREE.PlaneGeometry(4, trailLength, 1, 40);

        this.trailMaterial = new THREE.ShaderMaterial({
            uniforms: {
                color: { value: new THREE.Color(BITCOIN_ORANGE) },
                time: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 color;
                uniform float time;
                varying vec2 vUv;

                void main() {
                    // vUv.y = 0 am Bike (vorne), vUv.y = 1 hinten (fade out)
                    float fade = pow(1.0 - vUv.y, 1.4) * smoothstep(0.0, 0.04, vUv.y);
                    float pulse = 0.9 + 0.1 * sin(time * 3.0 + vUv.y * 14.0);
                    float d = abs(vUv.x - 0.5) * 2.0;
                    // thin hot core inside a wide soft glow, narrowing toward the end
                    float narrow = mix(1.0, 2.4, vUv.y);
                    float core = exp(-pow(d * 9.0 * narrow, 2.0));
                    float halo = exp(-pow(d * 2.6 * narrow, 2.0));
                    float alpha = fade * pulse * (core * 0.85 + halo * 0.3);
                    vec3 finalColor = mix(color, vec3(1.0, 0.78, 0.45), core);

                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.trail = new THREE.Mesh(geometry, this.trailMaterial);

        // Trail horizontal auf dem Boden, hinter dem Bike
        this.trail.rotation.x = -Math.PI / 2;  // Flach auf den Boden

        // Position: Direkt hinter dem Bike
        this.trail.position.set(
            this.vehiclePosition.x,
            0.15,  // Deutlich über dem Grid (Z-Fighting vermeiden)
            this.vehiclePosition.z + trailLength / 2 + 4
        );

        this.cubeGroup.add(this.trail);

        // Vertical glow panels removed for the calm ocean look (they read as flickering bars)

        this.trailLength = trailLength;
        this.trailHeight = trailHeight;
    }

    createVerticalGlow(length, height) {
        // Vertikale Lichtwand - dünn, aber sichtbar
        const glowGeo = new THREE.PlaneGeometry(0.5, height);

        const glowMat = new THREE.ShaderMaterial({
            uniforms: {
                color: { value: new THREE.Color(BITCOIN_ORANGE) },
                time: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                varying float vZ;
                void main() {
                    vUv = uv;
                    vZ = position.z;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 color;
                uniform float time;
                varying vec2 vUv;

                void main() {
                    // Vertikal: heller in der Mitte
                    float vertical = 1.0 - pow(abs(vUv.y - 0.5) * 2.0, 1.5);
                    float pulse = 0.8 + 0.2 * sin(time * 3.0);
                    float alpha = vertical * pulse * 0.6;

                    vec3 finalColor = mix(color, vec3(1.0, 0.8, 0.4), vertical * 0.3);
                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        // Erstelle mehrere vertikale Glow-Panels entlang der Trail-Länge
        this.verticalGlows = [];
        const panelCount = 8;
        const spacing = length / panelCount;

        for (let i = 0; i < panelCount; i++) {
            const glow = new THREE.Mesh(glowGeo, glowMat.clone());
            glow.position.set(
                this.vehiclePosition.x,
                height / 2,
                this.vehiclePosition.z + 4 + i * spacing
            );
            // Leichte Fade basierend auf Entfernung
            const fadeAmount = 1 - (i / panelCount) * 0.8;
            glow.material.uniforms.color.value = new THREE.Color(BITCOIN_ORANGE).multiplyScalar(fadeAmount);

            this.cubeGroup.add(glow);
            this.verticalGlows.push(glow);
        }

        this.glowMaterial = glowMat;
    }

    addTransaction(txData) {
        this.transactionCount++;
        this.fillLevel = Math.min(this.fillLevel + 0.01, 1);
        // Particles removed for stability
    }

    onBlockFound(blockData) {
        if (!this.isMining) return;
        console.log('🔶 Block found!', blockData);
        this.effects.flash();
        window.dispatchEvent(new CustomEvent('sg:block', { detail: blockData }));

        // Create pushing block in front of bike
        this.createPushingBlock(blockData);
        this.reset();


        // The bike greets the new block with a gentle S-curve
        this.trickState = 'curve';
        this.trickTime = 0;
        this.trickDuration = 6;
        this.curveDirection = Math.random() > 0.5 ? 1 : -1;
    }

    createPushingBlock(blockData) {
        // Remove existing pushing block if any
        if (this.pushingBlock) {
            this.releasePushingBlock();
        }

        // Clear any pending timeout
        if (this.pushingBlockTimeout) {
            clearTimeout(this.pushingBlockTimeout);
        }

        const group = new THREE.Group();

        // Glowing circuit cube (key art), built from two halves so it can split at the halving
        const coreMat = new THREE.MeshBasicMaterial({ map: circuitTexture(), color: new THREE.Color(0xffffff).multiplyScalar(1.6), fog: false });
        const edgeMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0xffd9a0).multiplyScalar(1.8), fog: false });
        // The circuit cube is the heart; around it the block turns through the fourth dimension
        const heart = new THREE.Group();
        heart.scale.setScalar(0.5);
        group.add(heart);
        const tess = createTesseract({ size: 1.55 });
        group.add(tess);
        const halves = [-1, 1].map((side) => {
            const h = new THREE.Group();
            h.add(new THREE.Mesh(SHARED_MONUMENT_GEOMETRIES.half, coreMat));
            h.add(new THREE.LineSegments(SHARED_HALF_EDGES, edgeMat));
            h.position.x = side;
            heart.add(h);
            return h;
        });
        const shellMat = new THREE.MeshBasicMaterial({
            color: BITCOIN_ORANGE, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const shell = new THREE.Mesh(SHARED_MONUMENT_GEOMETRIES.block, shellMat);
        shell.scale.setScalar(1.25);
        heart.add(shell);
        // Golden seam of light, only visible when the block splits
        const seamMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(0xffd27a).multiplyScalar(2), transparent: true, opacity: 0,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
        });
        const seam = new THREE.Mesh(SHARED_MONUMENT_GEOMETRIES.seam, seamMat);
        seam.rotation.y = Math.PI / 2;
        heart.add(seam);
        group.userData.core = coreMat;
        group.userData.shell = shell;
        group.userData.born = performance.now();
        // Landing: the block sinks slowly onto the sea floor, then rings and bubbles (see updatePushingBlock)
        group.userData.anim = {
            t: 0, landed: false, halves, seamMat, shell, tess,
            halving: specialBlock(Number(blockData?.height)) === 'halving'
        };

        // Position in front of bike (negative Z is forward direction)
        group.position.set(
            this.vehiclePosition.x,
            16,                               // starts high, sinks to y = 2
            this.vehiclePosition.z - 30       // well ahead of the bike, so the bike never covers it
        );

        group.userData.blockData = blockData;
        this.cubeGroup.add(group);
        this.pushingBlock = group;

        // After 60 seconds, release the block
        this.pushingBlockTimeout = setTimeout(() => {
            this.releasePushingBlock();
        }, 60000);

        console.log('📦 Pushing block created (60s)');
    }

    releasePushingBlock() {
        if (!this.pushingBlock) return;

        // Simply remove the block (disappears after 60s)
        this.cubeGroup.remove(this.pushingBlock);

        // Dispose materials
        this.pushingBlock.traverse((child) => {
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });

        this.pushingBlock = null;
        if (this.pushingBlockTimeout) {
            clearTimeout(this.pushingBlockTimeout);
            this.pushingBlockTimeout = null;
        }

        console.log('📦 Block disappeared after 60s');
    }

    createMonument(blockData) {
        const group = new THREE.Group();

        // Use SHARED geometry (prevents memory leak!)
        const material = new THREE.MeshBasicMaterial({
            color: BITCOIN_ORANGE,
            transparent: true,
            opacity: 0.85
        });
        const block = new THREE.Mesh(SHARED_MONUMENT_GEOMETRIES.block, material);
        group.add(block);

        // Use SHARED edges geometry
        const outline = new THREE.LineSegments(SHARED_MONUMENT_EDGES, new THREE.LineBasicMaterial({ color: 0xffffff }));
        group.add(outline);

        group.position.set(this.vehiclePosition.x, 2, this.vehiclePosition.z);
        this.sceneManager.add(group);
        this.monuments.push(group);
        this.animateMonumentFall(group);

        while (this.monuments.length > this.maxMonuments) {
            const oldest = this.monuments.shift();
            oldest.userData.disposed = true; // Cancel any running animation
            this.sceneManager.remove(oldest);
            // DON'T dispose geometries - they are shared!
            // Only dispose materials
            oldest.traverse((child) => {
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });
        }
    }

    animateMonumentFall(monument) {
        const startY = monument.position.y;
        const startZ = monument.position.z;
        const duration = 0.5;
        let elapsed = 0;

        // Lift up first, then fall
        monument.position.y = 15;

        const animate = () => {
            // Stop animation if monument was disposed
            if (monument.userData.disposed) return;

            elapsed += 0.016;
            const t = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            monument.position.y = 15 - (15 - 2) * eased;
            monument.position.z = startZ + (t * 30);  // Move backward from current position
            if (t < 1) requestAnimationFrame(animate);
            else this.sceneManager.shake(0.3);
        };
        requestAnimationFrame(animate);
    }

    reset() {
        this.fillLevel = 0;
        this.transactionCount = 0;
        this.particles.forEach(p => {
            this.cubeGroup.remove(p);
            // Only dispose material, geometry is shared!
            p.material.dispose();
        });
        this.particles = [];
    }

    startRandomTrick() {
        const tricks = ['curve', 'wiggle'];
        const trick = tricks[Math.floor(Math.random() * tricks.length)];

        this.trickState = trick;
        this.trickTime = 0;
        this.curveDirection = Math.random() > 0.5 ? 1 : -1;

        switch (trick) {
            case 'curve':
                this.trickDuration = 6; // slow S-curve
                break;
            case 'wiggle':
                this.trickDuration = 4; // slow sway
                break;
        }

        // Next trick in 20-40s (calm ocean)
        this.nextTrickIn = (20 + Math.random() * 20) / rideLife();
    }

    updateTrick(delta, time) {
        if (!this.bike) return;

        const t = this.trickTime / this.trickDuration;
        const hover = Math.sin(time * 2) * 0.15;

        if (t >= 1) {
            // Trick complete - return to cruise
            this.trickState = 'cruise';
            return;
        }

        // Smooth ease in/out
        const ease = Math.sin(t * Math.PI);

        switch (this.trickState) {
            case 'curve':
                // Gentle S-curve: move X, bank Z
                const curveX = Math.sin(t * Math.PI * 2) * 3 * this.curveDirection;
                const banking = Math.cos(t * Math.PI * 2) * 0.15 * this.curveDirection;

                this.bike.position.x = this.baseX + curveX;
                this.bike.position.y = 1 + hover;
                this.bike.rotation.x = 0;
                this.bike.rotation.y = Math.PI;
                this.bike.rotation.z = banking;
                break;

            case 'wiggle':
                // Quick side-to-side wiggle
                const wiggleX = Math.sin(t * Math.PI * 4) * 1.5 * ease;
                const wiggleZ = Math.cos(t * Math.PI * 4) * 0.1;

                this.bike.position.x = this.baseX + wiggleX;
                this.bike.position.y = 1 + hover;
                this.bike.rotation.x = 0;
                this.bike.rotation.y = Math.PI;
                this.bike.rotation.z = wiggleZ;
                break;
        }
    }

    update(delta) {
        if (this.isDisposed) return;
        if (!this.isMining) return;
        const time = Date.now() * 0.001;

        // Trick timing
        this.nextTrickIn -= delta;
        if (this.trickState === 'cruise' && this.nextTrickIn <= 0) {
            this.startRandomTrick();
        }

        // Update trick animation
        if (this.trickState !== 'cruise') {
            this.trickTime += delta;
            this.updateTrick(delta, time);
        }

        // Carving path (base for cruise and tricks): two slow waves, never jerky
        this.carveT = (this.carveT || 0) + delta * rideLife();
        const ct = this.carveT;
        const cx = Math.sin(ct * 0.23) * 3.2 + Math.sin(ct * 0.57 + 1.3) * 0.9;
        this.baseVX = (cx - (this.baseX ?? cx)) / Math.max(delta, 1e-3);
        this.baseX = cx;
        this.recordTrailX(this.bike ? this.bike.position.x : cx, time);

        // Bike schweben + trick position
        if (this.bike) {
            const hover = Math.sin(time * 2) * 0.15;

            if (this.trickState === 'cruise') {
                // Slow carving through the ocean: lean into the curves, yaw with the path
                const vx = this.baseVX || 0;
                this.bike.position.x = this.baseX;
                this.bike.position.y = 1 + hover;
                this.bike.rotation.x = 0;
                this.bike.rotation.y = Math.PI - vx * 0.05;
                this.bike.rotation.z = THREE.MathUtils.clamp(vx * 0.12, -0.35, 0.35);
            }
            // You fly: blend from the autopilot path to the pilot's hand (js/game.js)
            const pl = this.pilot;
            if (pl && pl.k > 0.001) {
                if (pl.k > 0.5) { this.trickState = 'cruise'; this.nextTrickIn = Math.max(this.nextTrickIn, 6); }
                const b = this.bike;
                b.position.x += (pl.x - b.position.x) * pl.k;
                b.position.y += pl.y * pl.k;
                // Lean clearly into the turn: steer left and the left wing dips, steer right and the right wing dips.
                // (No yaw: the manta is a painted plate, turning it sideways only squashes it and looks the same both ways.)
                const lean = THREE.MathUtils.clamp((pl.tx - pl.x) * 0.09 + pl.vx * 0.02, -0.6, 0.6);
                this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * Math.min(1, delta * 6);
                b.rotation.y += (Math.PI - b.rotation.y) * pl.k;
                b.rotation.z += (this.lean - b.rotation.z) * pl.k;
            }
            // A loop on tap (CHILLED): one slow roll with a little hop
            if (this.loopT > 0) {
                this.loopT -= delta;
                const u = 1 - Math.max(0, this.loopT) / 1.1, e = u * u * (3 - 2 * u);
                this.bike.rotation.z += e * Math.PI * 2 * (this.loopDir || 1);
                this.bike.position.y += Math.sin(u * Math.PI) * 2.2;
            }
            // Inside a current swirl the manta rolls with the water
            if (this.swirlT > 0) { this.swirlT -= delta; this.bike.rotation.z += Math.sin(time * 9) * 0.22; }
            // A bumped stone makes the manta wobble for a moment
            if (this.bumpT > 0) {
                this.bumpT -= delta;
                this.bike.rotation.z += Math.sin(time * 28) * 0.35 * Math.max(0, this.bumpT) / 0.6;
            }
            this.bike.userData.update?.(time, this.bike.position.y);
            if (this.trail) this.trail.position.y = Math.max(0.15, this.bike.position.y - 0.6);
        }

        // Trail Animation
        if (this.trailMaterial && this.trailMaterial.uniforms) {
            this.trailMaterial.uniforms.time.value = time;
        }

        // Vertical Glow Animation + follow bike X
        if (this.verticalGlows && this.bike) {
            this.verticalGlows.forEach((glow, i) => {
                if (glow.material.uniforms) {
                    glow.material.uniforms.time.value = time + i * 0.5;
                }
                glow.position.x = this.trailXAt(time, glow.position.z - this.vehiclePosition.z);
            });
        }

        this.updateFormingBlock(delta);
        this.updatePushingBlock(delta);

        // Trail bends along the path the bike actually took
        this.bendTrail(time);

        // Particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.position.lerp(p.userData.target, delta * 5);
            p.userData.life -= delta * 2;
            p.material.opacity = p.userData.life;
            if (p.userData.life <= 0) {
                this.cubeGroup.remove(p);
                // Only dispose material, geometry is shared!
                p.material.dispose();
                this.particles.splice(i, 1);
            }
        }
    }

    // New block: sink onto the floor (3 s), on touchdown two rings and bubbles; at the halving it then
    // splits into two halves with a golden seam of light
    updatePushingBlock(delta) {
        const g = this.pushingBlock;
        const a = g?.userData.anim;
        if (!a) return;
        a.t += delta;
        // fast while it falls, calm once it rests
        a.tess.userData.tesseract.speed = a.landed ? 1 : 3.2;
        a.tess.userData.updateTesseract(delta);
        const LAND = 3;
        if (!a.landed) {
            const k = Math.min(1, a.t / LAND);
            const ease = 1 - Math.pow(1 - k, 3);
            g.position.y = 16 - 10 * ease;   // the hypercube comes to rest floating above the path
            g.rotation.y = (1 - ease) * 1.2;
            if (k >= 1) {
                a.landed = true;
                a.landedAt = a.t;
                this.effects.blockBurst?.(g.position);
                setTimeout(() => { if (!this.isDisposed && this.pushingBlock === g) this.effects.shockwave?.(g.position.z, 0xffb347, g.position.x); }, 600);
            }
            return;
        }
        // Gentle afterglow pulse of the shell
        a.shell.material.opacity = 0.18 + Math.sin((a.t - a.landedAt) * 1.4) * 0.07;
        if (a.halving) {
            const k = Math.min(1, (a.t - a.landedAt) / 3);
            const ease = k * k * (3 - 2 * k);
            a.halves[0].position.x = -1 - ease * 1.4;
            a.halves[1].position.x = 1 + ease * 1.4;
            a.halves[0].rotation.y = -ease * 0.12;
            a.halves[1].rotation.y = ease * 0.12;
            a.seamMat.opacity = Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.5) * 0.9;
            a.shell.visible = k < 0.2;
        }
    }

    // The next block takes shape on the horizon in Bitcoin's rhythm: small and dim right after a block,
    // full size and bright after about ten minutes, then it waits and pulses until the block is found.
    createFormingBlock() {
        const group = new THREE.Group();
        this.formingCore = new THREE.MeshBasicMaterial({ map: circuitTexture(), color: new THREE.Color(0.4, 0.4, 0.4), transparent: true, opacity: 0.9, fog: false });
        const fHeart = new THREE.Mesh(SHARED_MONUMENT_GEOMETRIES.block, this.formingCore);
        fHeart.scale.setScalar(0.5);
        group.add(fHeart);
        this.formingTess = createTesseract({ size: 1.55 });
        group.add(this.formingTess);
        this.formingShell = new THREE.MeshBasicMaterial({
            color: BITCOIN_ORANGE, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const shell = new THREE.Mesh(SHARED_MONUMENT_GEOMETRIES.block, this.formingShell);
        shell.scale.setScalar(0.65);
        group.add(shell);
        group.position.set(0, 16, -230);
        this.formingBlock = group;
        this.sceneManager.add(group);
    }

    updateFormingBlock(delta) {
        if (!this.formingBlock) return;
        const p = progress();
        const b = breathe();
        const filled = Math.min(1, p);
        const late = Math.max(0, p - 1);
        const scale = 0.8 + filled * 1.8;
        this.formingBlock.scale.setScalar(scale);
        this.formingBlock.rotation.y += delta * (0.05 + filled * 0.1);
        this.formingBlock.rotation.x = Math.sin(this.formingBlock.rotation.y * 0.7) * 0.15;
        this.formingBlock.position.y = 16 + Math.sin(performance.now() * 0.0004) * 1.2;
        const glow = 0.35 + filled * 1.1 + b * 0.25 + late * Math.sin(performance.now() * 0.003) * 0.3;
        // Cargo delivered by the player makes the block flare up for a moment (js/game.js)
        if (this.deliverFlash > 0) this.deliverFlash = Math.max(0, this.deliverFlash - delta * 2.5);
        const flash = this.deliverFlash || 0;
        this.formingCore.color.setScalar(glow + flash * 1.5);
        this.formingShell.opacity = 0.08 + filled * 0.22 + b * 0.06;
        // The hypercube wakes with the block: slow and faint at first, fast and bright when it is due
        const ts = this.formingTess.userData.tesseract;
        ts.speed = 0.35 + filled * 1.1 + late * 1.2;
        ts.glow = 0.25 + filled * 0.75 + b * 0.15 + flash * 0.8;
        this.formingTess.userData.updateTesseract(delta);
    }

    // History of the bike's x position, so the trail can follow the curve it rode
    recordTrailX(x, time) {
        this.trailHist = this.trailHist || [];
        this.trailHist.push(time, x);
        while (this.trailHist.length > 2 && time - this.trailHist[0] > 6) this.trailHist.splice(0, 2);
    }

    // x of the bike `dist` units behind it (the seabed drifts back at TRAIL_SPEED units per second)
    trailXAt(time, dist) {
        const h = this.trailHist;
        if (!h || h.length < 2) return this.bike ? this.bike.position.x : 0;
        const target = time - Math.max(0, dist) / 14;
        for (let i = h.length - 2; i >= 0; i -= 2) {
            if (h[i] <= target) {
                const j = i + 2;
                if (j >= h.length) return h[i + 1];
                const f = (target - h[i]) / Math.max(1e-6, h[j] - h[i]);
                return h[i + 1] + (h[j + 1] - h[i + 1]) * f;
            }
        }
        return h[1];
    }

    bendTrail(time) {
        if (!this.trail) return;
        const geo = this.trail.geometry;
        const pos = geo.attributes.position;
        if (!this.trailBase) this.trailBase = Float32Array.from(pos.array);
        // Plane rotated flat: local y maps to world -z. Distance behind the bike for each vertex row:
        const centerZ = this.trail.position.z;
        for (let i = 0; i < pos.count; i++) {
            const ly = this.trailBase[i * 3 + 1];
            const worldZ = centerZ - ly;
            const dist = worldZ - this.vehiclePosition.z;
            pos.array[i * 3] = this.trailBase[i * 3] + this.trailXAt(time, dist);
        }
        pos.needsUpdate = true;
        this.trail.position.x = 0;
    }

    getStats() {
        return { fillLevel: this.fillLevel, transactionCount: this.transactionCount, monumentCount: this.monuments.length };
    }

    dispose() {
        this.isDisposed = true;
        if (this.formingBlock) {
            this.sceneManager.remove(this.formingBlock);
            this.formingCore?.dispose();
            this.formingShell?.dispose();
            this.formingBlock = null;
        }

        if (this.pushingBlockTimeout) {
            clearTimeout(this.pushingBlockTimeout);
            this.pushingBlockTimeout = null;
        }

        if (this.pushingBlock) {
            this.releasePushingBlock();
        }

        // Remove any particles (materials only, geometry is shared)
        this.particles.forEach((p) => {
            try { this.cubeGroup.remove(p); } catch (_) { /* ignore */ }
            if (p.material) {
                try { p.material.dispose(); } catch (_) { /* ignore */ }
            }
        });
        this.particles = [];

        // Dispose vertical glows (materials are cloned; geometry is shared)
        if (this.verticalGlows) {
            this.verticalGlows.forEach((glow) => {
                try { this.cubeGroup.remove(glow); } catch (_) { /* ignore */ }
                if (glow.material) {
                    try { glow.material.dispose(); } catch (_) { /* ignore */ }
                }
            });
            this.verticalGlows = null;
        }
        this.glowMaterial = null;

        // Dispose trail (geometry/material are owned)
        if (this.trail) {
            try { this.cubeGroup.remove(this.trail); } catch (_) { /* ignore */ }
            if (this.trail.geometry) {
                try { this.trail.geometry.dispose(); } catch (_) { /* ignore */ }
            }
            if (this.trail.material) {
                try { this.trail.material.dispose(); } catch (_) { /* ignore */ }
            }
            this.trail = null;
        }
        if (this.trailMaterial) {
            try { this.trailMaterial.dispose(); } catch (_) { /* ignore */ }
            this.trailMaterial = null;
        }

        // Dispose bike materials; if fallback bike, also dispose its geometry
        if (this.bike) {
            try { this.cubeGroup.remove(this.bike); } catch (_) { /* ignore */ }
            const isFallbackBike = false;

            this.bike.traverse?.((child) => {
                if (!child) return;
                if (child.geometry) { try { child.geometry.dispose(); } catch (_) { /* ignore */ } }
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach((m) => {
                            try { m.dispose(); } catch (_) { /* ignore */ }
                        });
                    } else {
                        try { child.material.dispose(); } catch (_) { /* ignore */ }
                    }
                }
            });

            if (isFallbackBike && this.bike.geometry) {
                try { this.bike.geometry.dispose(); } catch (_) { /* ignore */ }
            }
            this.bike = null;
        }

        // Remove monuments (materials only; geometries are shared)
        this.monuments.forEach((mon) => {
            mon.userData.disposed = true;
            try { this.sceneManager.remove(mon); } catch (_) { /* ignore */ }
            mon.traverse((child) => {
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach((m) => {
                            try { m.dispose(); } catch (_) { /* ignore */ }
                        });
                    } else {
                        try { child.material.dispose(); } catch (_) { /* ignore */ }
                    }
                }
            });
        });
        this.monuments = [];

        // Remove from scene
        if (this.cubeGroup) {
            try { this.sceneManager.remove(this.cubeGroup); } catch (_) { /* ignore */ }
            this.cubeGroup.clear();
            this.cubeGroup = null;
        }

        this.sceneManager = null;
        this.effects = null;
    }
}
