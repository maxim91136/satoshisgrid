/**
 * SATOSHIS GRID - Infinite Grid
 * Static line-based grid - movement suggested by other elements
 */

import * as THREE from 'three';

export class Grid {
    constructor(sceneManager) {
        this.sceneManager = sceneManager;
        this.gridGroup = new THREE.Group();
        this.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        this.createLineGrid();
        this.createCenterHighway();
        this.createHorizonGlow();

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
                uLine: { value: new THREE.Color(0x00ffff) },
                uFloor: { value: new THREE.Color(0x000a0d) },
                uHorizon: { value: new THREE.Color(0x00b3b3) },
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
                    vec2 g = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
                    float line = 1.0 - min(min(g.x, g.y), 1.0);
                    float dist = max(0.0, -vWorld.z + 30.0);
                    float fade = exp(-dist * 0.006);
                    // Lines get thinner/denser with distance: blend them into a soft glow so the horizon does not flicker
                    float far = smoothstep(150.0, 520.0, dist);
                    vec3 col = uFloor;
                    col += uLine * line * 1.25 * fade * (1.0 - far * 0.9);
                    col += uHorizon * far * far * 0.12;
                    // Warm reflection of the block on the floor, straight ahead
                    float warm = exp(-abs(vWorld.x) * 0.06) * smoothstep(20.0, 140.0, dist) * (1.0 - far);
                    col += uWarm * warm * 0.06;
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

    // Subtle center lane (the ride line); the floor grid itself carries the look
    createCenterHighway() {
        const geometry = new THREE.PlaneGeometry(0.6, 550);
        const material = new THREE.MeshBasicMaterial({
            color: 0x00ffff, transparent: true, opacity: 0.18, depthWrite: false, fog: false
        });
        const lane = new THREE.Mesh(geometry, material);
        lane.rotation.x = -Math.PI / 2;
        lane.position.set(0, 0.02, -175);
        lane.renderOrder = -1;
        this.gridGroup.add(lane);
    }

    createHorizonGlow() {
        // Bright horizon line where the grid meets the sky
        const geometry = new THREE.PlaneGeometry(2000, 6);
        const material = new THREE.ShaderMaterial({
            uniforms: { color: { value: new THREE.Color(0x00ffff) } },
            vertexShader: `
                varying vec2 vUv;
                void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
            `,
            fragmentShader: `
                uniform vec3 color;
                varying vec2 vUv;
                void main() {
                    float a = pow(1.0 - abs(vUv.y - 0.5) * 2.0, 3.0);
                    gl_FragColor = vec4(color, a * 0.35);
                }
            `,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        });
        const glow = new THREE.Mesh(geometry, material);
        glow.position.set(0, 2, -900);
        this.gridGroup.add(glow);
    }

    update(delta) {
        // The floor flows slowly toward the viewer (a sense of riding); paused for reduced motion
        if (!this.floorMaterial || this.reducedMotion) return;
        this.floorMaterial.uniforms.uScroll.value = (this.floorMaterial.uniforms.uScroll.value + delta * 12) % 1000;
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
