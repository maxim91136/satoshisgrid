import * as THREE from 'three';

/**
 * SATOSHIS GRID - Visual Effects
 * Camera shake, screen flash, bloom adjustments
 */

export class Effects {
    constructor(sceneManager) {
        this.sceneManager = sceneManager;

        this.isDisposed = false;

        // Flash overlay element
        this.flashOverlay = document.getElementById('flash-overlay');

        // Reusable darken overlay (prevent DOM accumulation)
        this.darkenOverlay = null;
        this.darkenTimeout = null;

        // Screen shake state
        this.isShaking = false;
        this.shakeIntensity = 0;
        this.shakeDuration = 0;

        // Bloom pulse state
        this.bloomPulse = 0;
        this.baseBloomStrength = 0.75; // matches the bloom pass in scene.js
        this.isBloomAnimating = false;

        // Whale indicator (reusable)
        this.whaleIndicator = null;
        this.whaleTimeout = null;

        // Throttle whale effects
        this.lastWhaleTime = 0;
        this.whaleThrottle = 500; // Min 500ms between whale effects

        // Flash timeout (to prevent stuck white screen)
        this.flashTimeout = null;

        this.shakeTimeout = null;
        this.bloomRafId = null;
    }

    // Calm ocean: no screen flashes and no camera shake (photosensitivity). Kept as no-ops for callers.
    flash() {}

    shake() {}

    // Combined effect for whale transactions (throttled)
    // tier: 0 = whale (10 BTC), 1 = mega whale (50 BTC), 2 = megalodon (500 BTC)
    onWhaleTransaction(tier = 0) {
        // Throttle to prevent spam
        const now = Date.now();
        if (now - this.lastWhaleTime < this.whaleThrottle) return;
        this.lastWhaleTime = now;
        window.dispatchEvent(new CustomEvent('sg:whale', { detail: { tier } }));

        // Intensity scales with tier
        const intensities = [0.4, 0.7, 1.0];
        const intensity = intensities[tier] || intensities[0];


        // Bloom pulse (only if not already animating)
        if (!this.isBloomAnimating) {
            const bloomStrengths = [0.78, 0.8, 0.85]; // barely: the whales themselves glow enough
            const bloomDurations = [2.0, 2.5, 3.0]; // slow swell, no flicker
            this.pulseBloom(bloomStrengths[tier] || 0.9, bloomDurations[tier] || 0.4);
        }


        // Show whale indicator
        this.showWhaleIndicator(tier);
    }

    // Pulse bloom effect (with animation lock)
    pulseBloom(targetStrength, duration) {
        if (!this.sceneManager.bloomPass || this.isBloomAnimating) return;

        this.isBloomAnimating = true;
        const startStrength = this.sceneManager.bloomPass.strength;
        const startTime = performance.now();

        const animate = () => {
            if (this.isDisposed) {
                this.isBloomAnimating = false;
                return;
            }
            const elapsed = (performance.now() - startTime) / 1000;
            const t = Math.min(elapsed / duration, 1);

            // Ease out
            const eased = 1 - Math.pow(1 - t, 3);

            if (t < 0.5) {
                // Ramp up (capped)
                const newStrength = startStrength + (targetStrength - startStrength) * (eased * 2);
                this.sceneManager.bloomPass.strength = Math.min(newStrength, 1.5);
            } else {
                // Ramp down
                this.sceneManager.bloomPass.strength = targetStrength -
                    (targetStrength - this.baseBloomStrength) * ((eased - 0.5) * 2);
            }

            if (t < 1) {
                this.bloomRafId = requestAnimationFrame(animate);
            } else {
                this.sceneManager.bloomPass.strength = this.baseBloomStrength;
                this.isBloomAnimating = false;
                this.bloomRafId = null;
            }
        };

        this.bloomRafId = requestAnimationFrame(animate);
    }

    // Darken screen briefly (reuses single overlay to prevent DOM accumulation)
    darkenScreen(intensity, duration) {
        // Clear any pending timeout
        if (this.darkenTimeout) {
            clearTimeout(this.darkenTimeout);
        }

        // Create overlay once, reuse it
        if (!this.darkenOverlay) {
            this.darkenOverlay = document.createElement('div');
            this.darkenOverlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: black;
                opacity: 0;
                pointer-events: none;
                z-index: 50;
            `;
            document.body.appendChild(this.darkenOverlay);
        }

        // Update transition duration and fade in
        this.darkenOverlay.style.transition = `opacity ${duration}s ease`;
        requestAnimationFrame(() => {
            this.darkenOverlay.style.opacity = intensity;
        });

        // Fade out
        this.darkenTimeout = setTimeout(() => {
            this.darkenOverlay.style.opacity = 0;
        }, duration * 500);
    }

    // Show whale indicator (reuses single element)
    // tier: 0 = whale, 1 = mega whale, 2 = megalodon
    showWhaleIndicator(tier = 0) {
        // Clear previous timeout
        if (this.whaleTimeout) {
            clearTimeout(this.whaleTimeout);
        }

        // Create indicator once, reuse it
        if (!this.whaleIndicator) {
            this.whaleIndicator = document.createElement('div');
            this.whaleIndicator.className = 'whale-alert';
            this.whaleIndicator.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                letter-spacing: 4px;
                z-index: 150;
                font-family: 'JetBrains Mono', monospace;
                white-space: nowrap;
                opacity: 0;
                transition: opacity 0.3s ease;
            `;
            document.body.appendChild(this.whaleIndicator);
        }

        // 3-tier configuration
        const labels = ['WHALE', 'MEGA WHALE', 'MEGALODON'];
        const fontSizes = ['14px', '18px', '24px'];
        const colors = ['#f7931a', '#ff8800', '#ff0000'];
        const glows = [
            'rgba(247,147,26,0.5)',
            'rgba(255,136,0,0.6)',
            'rgba(255,0,0,0.8)'
        ];
        const displayDurations = [1500, 2000, 3000];

        // Update content and style based on tier
        this.whaleIndicator.innerHTML = labels[tier] || labels[0];
        this.whaleIndicator.style.fontSize = fontSizes[tier] || fontSizes[0];
        this.whaleIndicator.style.color = colors[tier] || colors[0];
        this.whaleIndicator.style.textShadow = `0 0 20px ${glows[tier] || glows[0]}, 0 0 40px ${glows[tier] || glows[0]}`;

        // Add pulsing animation for megalodon
        if (tier === 2) {
            this.whaleIndicator.style.animation = 'pulse 0.5s ease-in-out infinite';
        } else {
            this.whaleIndicator.style.animation = '';
        }

        // Show
        this.whaleIndicator.style.opacity = '1';

        // Hide after delay (longer for higher tiers)
        this.whaleTimeout = setTimeout(() => {
            this.whaleIndicator.style.opacity = '0';
            this.whaleIndicator.style.animation = '';
        }, displayDurations[tier] || 1500);
    }

    // Update method called each frame
    update(delta) {
        // Rising bubbles from new blocks
        if (this.bubbles) {
            for (let i = this.bubbles.length - 1; i >= 0; i--) {
                const b = this.bubbles[i];
                b.t += delta;
                const arr = b.pts.geometry.attributes.position.array;
                for (let j = 0; j < arr.length; j += 3) {
                    arr[j] += b.vel[j] * delta + Math.sin(b.t * 2 + j) * delta * 0.3;
                    arr[j + 1] += b.vel[j + 1] * delta;
                    arr[j + 2] += b.vel[j + 2] * delta;
                }
                b.pts.geometry.attributes.position.needsUpdate = true;
                b.pts.material.uniforms.opacity.value = 0.9 * (1 - b.t / b.life);
                if (b.t >= b.life) {
                    this.sceneManager?.remove(b.pts);
                    b.pts.geometry.dispose();
                    b.pts.material.dispose();
                    this.bubbles.splice(i, 1);
                }
            }
        }
        // Shockwave rings from new blocks: grow and fade on the floor
        if (!this.rings) return;
        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            r.t += delta;
            const k = r.t / r.life;
            if (k >= 1) {
                this.sceneManager?.remove(r.mesh);
                r.mesh.material.dispose();
                this.rings.splice(i, 1);
                continue;
            }
            const scale = 1 + k * 45;
            r.mesh.scale.set(scale, scale, 1);
            r.mesh.material.opacity = (1 - k) * (1 - k) * 0.7;
        }
    }

    // Orange ring that races across the grid from the block (key art: block shockwave)
    shockwave(z = -60, color = 0xf7931a, x = 0) {
        if (!this.sceneManager || this.isDisposed) return;
        if (!Effects.RING_GEOMETRY) Effects.RING_GEOMETRY = new THREE.RingGeometry(0.965, 1, 128); // a thin line of light
        const material = new THREE.MeshBasicMaterial({
            color, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
        });
        material.color.multiplyScalar(1.1);
        const mesh = new THREE.Mesh(Effects.RING_GEOMETRY, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, 0.1, z);
        this.sceneManager.add(mesh);
        this.rings = this.rings || [];
        this.rings.push({ mesh, t: 0, life: 4.5 });
    }

    // New block: a slow ring across the seabed and a column of glowing bubbles rising from the block
    blockBurst(position) {
        if (!this.sceneManager || this.isDisposed || !position) return;
        this.shockwave(position.z, 0xf7931a, position.x);
        this.pulseBloom(1.05, 3.0);
        const n = 90;
        const pos = new Float32Array(n * 3);
        const vel = [];
        for (let i = 0; i < n; i++) {
            pos[i * 3] = position.x + (Math.random() - 0.5) * 4;
            pos[i * 3 + 1] = position.y + (Math.random() - 0.5) * 3;
            pos[i * 3 + 2] = position.z + (Math.random() - 0.5) * 4;
            vel.push((Math.random() - 0.5) * 1.5, 3 + Math.random() * 6, (Math.random() - 0.5) * 1.5);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        // Round, softly glowing bubbles (a ring with a bright rim, not squares)
        const mat = new THREE.ShaderMaterial({
            uniforms: { opacity: { value: 0.9 }, uScale: { value: window.devicePixelRatio || 1 } },
            vertexShader: `
                uniform float uScale;
                void main() {
                    vec4 mv = modelViewMatrix * vec4(position, 1.0);
                    gl_PointSize = uScale * 60.0 / -mv.z;
                    gl_Position = projectionMatrix * mv;
                }
            `,
            fragmentShader: `
                uniform float opacity;
                void main() {
                    float d = length(gl_PointCoord - 0.5) * 2.0;
                    if (d > 1.0) discard;
                    float rim = smoothstep(0.55, 0.9, d) * (1.0 - smoothstep(0.9, 1.0, d));
                    float core = (1.0 - d) * 0.25;
                    gl_FragColor = vec4(vec3(1.0, 0.82, 0.55) * (rim + core), (rim + core) * opacity);
                }
            `,
            transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const pts = new THREE.Points(geo, mat);
        this.sceneManager.add(pts);
        this.bubbles = this.bubbles || [];
        this.bubbles.push({ pts, vel, t: 0, life: 6 });
    }

    // Trigger effect for new block
    onNewBlock() {
        // Soft swell of light (no flash, no shake)
        this.pulseBloom(1.1, 3.0);

        // Shockwave across the grid
        this.shockwave();
    }

    dispose() {
        this.isDisposed = true;

        if (this.flashTimeout) {
            clearTimeout(this.flashTimeout);
            this.flashTimeout = null;
        }
        if (this.darkenTimeout) {
            clearTimeout(this.darkenTimeout);
            this.darkenTimeout = null;
        }
        if (this.whaleTimeout) {
            clearTimeout(this.whaleTimeout);
            this.whaleTimeout = null;
        }
        if (this.shakeTimeout) {
            clearTimeout(this.shakeTimeout);
            this.shakeTimeout = null;
        }
        if (this.bloomRafId) {
            cancelAnimationFrame(this.bloomRafId);
            this.bloomRafId = null;
        }

        document.body.classList.remove('shake');

        if (this.darkenOverlay && this.darkenOverlay.parentNode) {
            this.darkenOverlay.parentNode.removeChild(this.darkenOverlay);
        }
        this.darkenOverlay = null;

        if (this.whaleIndicator && this.whaleIndicator.parentNode) {
            this.whaleIndicator.parentNode.removeChild(this.whaleIndicator);
        }
        this.whaleIndicator = null;

        this.flashOverlay = null;
        this.sceneManager = null;
    }

}
