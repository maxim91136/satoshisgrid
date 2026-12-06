/**
 * SATOSHIS GRID - Infinite Grid
 * Static line-based grid - movement suggested by other elements
 */

import * as THREE from 'three';
import { rideSpeed } from './ride.js';

export class Grid {
    constructor(sceneManager) {
        this.sceneManager = sceneManager;
        this.gridGroup = new THREE.Group();
        this.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        this.createLineGrid();

        this.sceneManager.add(this.gridGroup);
    }

    // Glowing neon floor: thin bright cyan lines on a near-black floor, fading into a horizon glow.
    // Drawn in one shader (antialiased with fwidth), the grid slowly flows toward the viewer.
    createLineGrid() {
        const geometry = new THREE.PlaneGeometry(1400, 1400, 1, 1);
        this.floorMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uScroll: { value: 0 },
                uCell: { value: 10.0 },
                uLine: { value: new THREE.Color(0x00e6d2) },
                uFloor: { value: new THREE.Color(0x010b10) },
                uHorizon: { value: new THREE.Color(0x04222c) }, // ocean fog (js/ocean.js)
                uWarm: { value: new THREE.Color(0xf7931a) }
            },
            vertexShader: `
                varying vec3 vWorld;
                void main() {
                    vec4 w = modelMatrix * vec4(position, 1.0);
                    vWorld = w.xyz;
                    gl_Position = projectionMatrix * viewMatrix * w;
                }
            `,
            fragmentShader: `
                uniform float uScroll;
                uniform float uCell;
                uniform vec3 uLine;
                uniform vec3 uFloor;
                uniform vec3 uHorizon;
                uniform vec3 uWarm;
                varying vec3 vWorld;
                void main() {
                    vec2 coord = vec2(vWorld.x, vWorld.z + uScroll) / uCell;
                    vec2 fw = fwidth(coord);
                    vec2 g = abs(fract(coord - 0.5) - 0.5) / (fw * 1.4);
                    float line = 1.0 - min(min(g.x, g.y), 1.0);
                    // Anti-flicker: where lines get thinner than a pixel, fade them out instead of shimmering
                    line *= 1.0 - smoothstep(0.12, 0.45, max(fw.x, fw.y));
                    float dist = max(0.0, -vWorld.z + 30.0);
                    vec3 col = uFloor + uLine * line * 0.75;
                    // Warm glow of the block on the seabed, straight ahead
                    float warm = exp(-abs(vWorld.x) * 0.05) * smoothstep(10.0, 80.0, dist) * exp(-dist * 0.01);
                    col += uWarm * warm * 0.08;
                    // Deep-water fog: the floor dissolves into the ocean
                    float fog = 1.0 - exp(-pow(dist * 0.0055, 2.0) * 3.0);
                    col = mix(col, uHorizon, clamp(fog, 0.0, 1.0));
                    gl_FragColor = vec4(col, 1.0);
                }
            `,
            depthWrite: true,
            fog: false
        });
        const floor = new THREE.Mesh(geometry, this.floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, -0.02, -300);
        floor.renderOrder = -2;
        this.gridGroup.add(floor);
    }

    update(delta) {
        // The floor flows slowly toward the viewer (a sense of riding); paused for reduced motion
        // The seabed drifts very slowly toward the viewer: calm, no shimmer
        if (!this.floorMaterial || this.reducedMotion) return;
        this.floorMaterial.uniforms.uScroll.value = (this.floorMaterial.uniforms.uScroll.value - delta * 2.5 * rideSpeed()) % 1000;
    }

    setScrollSpeed(speed) {
        // No-op for static grid
    }

    dispose() {
        if (this.gridGroup) {
            this.sceneManager.remove(this.gridGroup);

            this.gridGroup.traverse((obj) => {
                if (obj.geometry) {
                    try { obj.geometry.dispose(); } catch (_) { /* ignore */ }
                }
                if (obj.material) {
                    if (Array.isArray(obj.material)) {
                        obj.material.forEach((m) => {
                            try { m.dispose(); } catch (_) { /* ignore */ }
                        });
                    } else {
                        try { obj.material.dispose(); } catch (_) { /* ignore */ }
                    }
                }
            });

            this.gridGroup.clear();
            this.gridGroup = null;
        }
    }
}
