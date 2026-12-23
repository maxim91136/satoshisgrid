/**
 * SATOSHIS GRID - Transaction Visualization
 * Glowing fish (small and medium payments) and light whales (10 BTC and more) in the deep-ocean grid
 */

import * as THREE from 'three';
import { THRESHOLDS, txType, txSpeed, yPositionForType, whaleTier } from './logic.js';
import { createWhale } from './whale.js';
import { createFish } from './fish.js';
import { rideSpeed, getRide } from './ride.js';
import { fmtInt, getLang } from './i18n.js';
import { getJson } from './mempool-api.js';
import { isLow } from './quality.js';


// Colors
const COLORS = {
    CYAN: 0x00ffff,
    ORANGE: 0xf7931a,
    RED: 0xff0000,
    WHITE: 0xffffff
};

// Invisible material for hitboxes
const HITBOX_MATERIAL = new THREE.MeshBasicMaterial({
    visible: false
});

class Transaction {
    constructor(data, sceneManager) {
        this.data = data;
        this.sceneManager = sceneManager;
        this.mesh = null;
        this.trail = null;
        this.speed = this.calculateSpeed() * 0.35 * rideSpeed(); // calm ocean (CHILLED); WILD swims faster
        this.active = true;
        this.type = this.determineType();

        this.createMesh();
    }

    determineType() {
        return txType(this.data.value);
    }

    calculateSpeed() {
        // Higher fee rate = faster speed
        return txSpeed(this.data.feeRate);
    }

    createMesh() {
        const btcValue = this.data.value / 100000000;

        switch (this.type) {
            case 'lightCycle':
                this.createLightCycle();
                break;
            case 'armoredTransport':
                this.createArmoredTransport();
                break;
            case 'recognizerSmall':
            case 'recognizerLarge':
                this.createRecognizer(this.type === 'recognizerLarge');
                break;
        }

        // Position at horizon
        const xOffset = (Math.random() - 0.5) * 80;
        this.mesh.position.set(xOffset, this.getYPosition(), -175 + Math.random() * 40);
        if (this.whale) {
            // Whales come to you: start off to one side far away and cross the middle close to the viewer
            const x0 = -this.swimDir * (22 + Math.random() * 14);
            const crossZ = -5 + Math.random() * 20;          // where they pass the centre line
            this.whaleDrift = -x0 / (crossZ + 150);          // sideways units per unit forward
            this.mesh.position.x = x0;
            this.mesh.position.y = this.whaleBaseY;
            // Head along the path, turned a little more so the side profile shows
            this.mesh.rotation.y = -0.25 * this.swimDir;
            this.whale.face(this.swimDir);
        }
        if (this.fish) {
            this.wildRide = getRide() === 'wild';
            // WILD: every fish swims where the manta can reach it (it flies within x ±15, height 0 to 10)
            if (this.wildRide) this.mesh.position.x = (Math.random() - 0.5) * 28;
            this.mesh.position.y = this.wildRide ? 2 + Math.random() * 9 : 1.5 + Math.random() * 14;
            this.baseY = this.mesh.position.y;
            this.wave = Math.random() * 6;
        }
        this.mesh.userData.txData = this.data;

        // Your own tracked transaction: Bitcoin orange and larger, so it stands out in the stream
        if (this.data.tracked) {
            this.mesh.traverse((obj) => {
                if (obj.material?.uniforms?.uColor) obj.material.uniforms.uColor.value.setHex(COLORS.ORANGE);
                else if (obj.material && obj.material !== HITBOX_MATERIAL && obj.material.color) obj.material.color.setHex(COLORS.ORANGE);
            });
            this.mesh.scale.multiplyScalar(1.8);
            this.mesh.position.x = 0;
        }

        this.sceneManager.add(this.mesh);
    }

    getYPosition() {
        return yPositionForType(this.type);
    }

    // Ordinary transactions are glowing fish (js/fish.js); medium ones are bigger and violet or green
    createLightCycle() {
        this.fish = createFish('small');
        this.mesh = this.fish.group;
    }

    createArmoredTransport() {
        this.fish = createFish('medium');
        this.mesh = this.fish.group;
    }

    createRecognizer(isLarge) {
        // Whales swim through the grid as glowing orange whales made of light (js/whale.js)
        const tier = whaleTier(this.data.value) ?? (isLarge ? 1 : 0);
        this.whale = createWhale(tier);
        const group = this.whale.group;
        // Swim diagonally across the grid so the side profile shows
        this.swimDir = Math.random() < 0.5 ? -1 : 1;
        // CHILLED: well above the sea floor. WILD: at the manta's flying height, so they have to be dodged (sideways or over the top)
        this.whaleBaseY = this.whale.height * 0.5 + (getRide() === 'wild' ? 1.5 + Math.random() * 1.5 : 4 + Math.random() * 3);
        this.mesh = group;
        // Whales glide at their own calm pace (not by fee), the bigger the slower: ~30 to 45 s to pass by
        this.speed = (7 - tier * 1.2) * rideSpeed();
    }

    update(delta) {
        if (!this.active || !this.mesh) return;

        // Move toward camera
        this.mesh.position.z += this.speed * delta;

        // Fish: gentle wavy path. A caught fish (pull) is flown to the manta by the game: hands off its position,
        // or the wave keeps setting it back to its old height and it never arrives.
        if (this.fish) {
            const t = performance.now() * 0.001;
            if (!this.pull) {
                this.mesh.position.y = this.baseY + Math.sin(t * 0.9 + this.wave) * 0.8;
                this.mesh.position.x += Math.cos(t * 0.6 + this.wave) * delta * 1.2;
            }
            const dist = Math.hypot(this.mesh.position.x, this.mesh.position.y - 15, this.mesh.position.z - 30);
            // Fade out before the camera: no fish plate fills the screen or hides the manta.
            // WILD: only once the fish has passed the manta (z -15), never while it can still be caught.
            const z = this.mesh.position.z;
            const fade = this.wildRide ? (z + 10) / 12 : (z + 22) / 16;
            this.fish.update(t, Math.min(1, Math.max(0.25, (dist - 6) / 30)), 1 - Math.min(1, Math.max(0, fade)));
        }

        // Whales: swim diagonally, rise and fall gently, animate tail and fins
        if (this.whale) {
            const t = performance.now() * 0.001;
            this.mesh.position.x += this.whaleDrift * this.speed * delta;
            this.mesh.position.y = this.whaleBaseY + Math.sin(t * 0.8) * 1.2;
            // Dim the glow as the whale comes close, so it never dazzles
            const dist = Math.hypot(this.mesh.position.x, this.mesh.position.y - 15, this.mesh.position.z - 30);
            const near = Math.min(1, Math.max(0.3, (dist - 12) / 55));
            // Once past the manta a whale fades out, so it never hangs between the camera and the hero
            this.whale.update(t, near, 1 - Math.min(1, Math.max(0, (this.mesh.position.z + 11) / 9)));
            // slow dive and rise: the nose follows the path up and down
            this.mesh.rotation.z = (0.07 + Math.cos(t * 0.8) * 0.06) * -this.swimDir;
        }

        // Deactivate when past camera
        if (this.mesh.position.z > (this.whale ? 70 : 50)) {
            this.active = false;
        }
    }

    dispose() {
        if (this.mesh) {
            this.sceneManager.remove(this.mesh);
            this.mesh.traverse((child) => {
                // DON'T dispose geometries - they are shared!
                // Only dispose materials
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });
            this.mesh = null;
        }
    }
}

export class TransactionManager {
    constructor(sceneManager, lightCycle, effects) {
        this.sceneManager = sceneManager;
        this.lightCycle = lightCycle;
        this.effects = effects;
        this.transactions = [];
        // Enough room for slow fish to actually reach the viewer (the oldest fish are the closest ones)
        // CHILLED is the calm aquarium: few fish, one whale at a time (the others wait their turn)
        this.calm = getRide() !== 'wild';
        this.whaleQueue = [];
        this.maxTransactions = this.calm ? 12 : isLow() ? 60 : ((window.matchMedia && window.matchMedia('(max-width: 768px)').matches) ? 90 : 130);

        // For click detection
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this._windowClickHandler = null;
        this._closeClickHandler = null;
        this._closeBtn = null;
        this._panel = null;

        // Block panel elements
        this._blockCloseBtn = null;
        this._blockPanel = null;

        this.setupClickHandler();
    }

    setupClickHandler() {
        // Setup TX panel close button handler once
        this._closeBtn = document.getElementById('tx-panel-close');
        this._panel = document.getElementById('tx-panel');
        if (this._closeBtn && this._panel) {
            this._closeClickHandler = (event) => {
                event.stopPropagation();
                this._panel.classList.add('hidden');
            };
            this._closeBtn.addEventListener('click', this._closeClickHandler);
        }

        // Setup Block panel close button handler
        this._blockCloseBtn = document.getElementById('block-panel-close');
        this._blockPanel = document.getElementById('block-panel');
        if (this._blockCloseBtn && this._blockPanel) {
            this._blockCloseHandler = (event) => {
                event.stopPropagation();
                this._blockPanel.classList.add('hidden');
            };
            this._blockCloseBtn.addEventListener('click', this._blockCloseHandler);
        }

        // Raycast click handler - ignore UI elements
        this._windowClickHandler = (event) => {
            // CALM ride: a tap tells a story instead (js/game.js), no data panels for small children
            if (this.calm) return;
            // WILD: a click on the water shoots (js/game.js). Payment details only with Shift held, never by accident.
            if (!event.shiftKey) return;
            // Ignore clicks on UI elements
            if (event.target.closest('.tx-panel') ||
                event.target.closest('.block-panel') ||
                event.target.closest('.hud') ||
                event.target.closest('.side-menu') ||
                event.target.closest('.share-modal') ||
                event.target.closest('button')) {
                return;
            }

            this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

            this.raycaster.setFromCamera(this.mouse, this.sceneManager.camera);

            // Collect transaction meshes
            const meshes = this.transactions
                .filter(tx => tx.mesh)
                .map(tx => tx.mesh);

            // Add pushing block mesh if exists
            if (this.lightCycle?.pushingBlock) {
                meshes.push(this.lightCycle.pushingBlock);
            }

            const intersects = this.raycaster.intersectObjects(meshes, true);

            if (intersects.length > 0) {
                let obj = intersects[0].object;
                // Traverse up to find userData
                while (obj.parent && !obj.userData.txData && !obj.userData.blockData) {
                    obj = obj.parent;
                }
                if (obj.userData.blockData) {
                    this.showBlockInfo(obj.userData.blockData);
                } else if (obj.userData.txData) {
                    this.showTransactionInfo(obj.userData.txData);
                }
            }
        };
        window.addEventListener('click', this._windowClickHandler);
    }

    showTransactionInfo(data) {
        const panel = document.getElementById('tx-panel');
        const btcValue = (data.value / 100000000).toFixed(8);

        const txIdElement = document.getElementById('tx-id');
        const txid = data.txid || 'Unknown';

        // Make TXID a clickable link to mempool.space
        txIdElement.textContent = txid;
        if (txid !== 'Unknown') {
            txIdElement.href = `https://mempool.space/tx/${txid}`;
        } else {
            txIdElement.href = '#';
        }

        document.getElementById('tx-value').textContent = `${btcValue} BTC`;
        document.getElementById('tx-fee').textContent = `${data.feeRate || '--'} sat/vB`;
        document.getElementById('tx-size').textContent = `${data.vsize || '--'} vB`;

        panel.classList.remove('hidden');
        // Close button handler is set up once in setupClickHandler()
    }

    showBlockInfo(data) {
        const panel = document.getElementById('block-panel');

        // Block height
        document.getElementById('block-height-info').textContent =
            (data.height != null ? fmtInt(data.height) : '---');

        // Miner/Pool info
        const minerEl = document.getElementById('block-miner');
        const poolName = data.extras?.pool?.name;
        const poolSlug = data.extras?.pool?.slug;
        if (poolName) {
            minerEl.textContent = poolName;
            minerEl.href = poolSlug
                ? `https://mempool.space/mining/pool/${poolSlug}`
                : '#';
        } else {
            // Fetch pool info if not in WebSocket data
            minerEl.textContent = '...';
            minerEl.href = '#';
            if (data.id) {
                this.fetchPoolInfo(data.id, minerEl);
            }
        }

        // Block hash with link
        const hashEl = document.getElementById('block-hash');
        const hash = data.id || 'Unknown';
        hashEl.textContent = hash !== 'Unknown' ? hash.substring(0, 16) + '...' : '---';
        hashEl.href = hash !== 'Unknown'
            ? `https://mempool.space/block/${hash}`
            : '#';

        // Transaction count
        document.getElementById('block-tx-count').textContent =
            (data.tx_count != null ? fmtInt(data.tx_count) : '---');

        // Size in MB
        const sizeMB = data.size ? (data.size / 1000000).toFixed(2) : '---';
        document.getElementById('block-size').textContent = `${sizeMB} MB`;

        // Timestamp
        const time = data.timestamp
            ? new Date(data.timestamp * 1000).toLocaleTimeString(getLang() === 'de' ? 'de-DE' : 'en-GB')
            : '---';
        document.getElementById('block-time').textContent = time;

        panel.classList.remove('hidden');
    }

    async fetchPoolInfo(blockHash, minerEl) {
        try {
            const blockData = await getJson(`/v1/block/${encodeURIComponent(blockHash)}`);
            const poolName = blockData.extras?.pool?.name;
            const poolSlug = blockData.extras?.pool?.slug;
            if (poolName) {
                minerEl.textContent = poolName;
                minerEl.href = poolSlug
                    ? `https://mempool.space/mining/pool/${poolSlug}`
                    : '#';
            } else {
                minerEl.textContent = 'Unknown';
            }
        } catch (error) {
            minerEl.textContent = 'Unknown';
        }
    }

    addTransaction(txData, fromQueue = false) {
        if (this.calm && !txData.tracked) {
            const isWhale = txData.value / 100000000 >= THRESHOLDS.WHALE;
            if (isWhale && this.transactions.some((tx) => tx.whale)) {
                if (this.whaleQueue.length < 4) this.whaleQueue.push(txData);
                return null;
            }
            if (!isWhale && this.transactions.length >= this.maxTransactions) return null;   // no crowding, no fish cut short
        }
        // Limit active transactions
        if (this.transactions.length >= this.maxTransactions) {
            // In WILD the oldest fish is the one right in front of the manta: never pull it away. A full sea skips new small fish.
            if (getRide() === 'wild' && !txData.tracked && txData.value / 100000000 < THRESHOLDS.WHALE) return null;
            this.cleanupOldest();
        }

        const tx = new Transaction(txData, this.sceneManager);
        this.transactions.push(tx);

        // Trigger effects for whale transactions (3-tier system)
        const btcValue = txData.value / 100000000;
        if (btcValue >= THRESHOLDS.WHALE) {
            // Determine whale tier: 0 = whale, 1 = mega whale, 2 = leviathan
            let tier = 0;
            if (btcValue >= THRESHOLDS.LEVIATHAN) {
                tier = 2;
            } else if (btcValue >= THRESHOLDS.MEGA_WHALE) {
                tier = 1;
            }
            if (!fromQueue) this.effects.onWhaleTransaction(tier);
        }

        return tx;
    }

    // Make room: remove the oldest ordinary fish. Whales and your own tracked payment are never cut short.
    cleanupOldest() {
        let i = this.transactions.findIndex((tx) => !tx.whale && !tx.data?.tracked);
        if (i < 0) i = 0;
        const [oldest] = this.transactions.splice(i, 1);
        if (oldest) {
            oldest.dispose();
        }
    }

    update(delta) {
        if (this.whaleQueue.length && !this.transactions.some((tx) => tx.whale)) this.addTransaction(this.whaleQueue.shift(), true);
        // Update all transactions
        for (let i = this.transactions.length - 1; i >= 0; i--) {
            const tx = this.transactions[i];
            tx.update(delta);

            // Remove inactive transactions
            if (!tx.active) {
                tx.dispose();
                this.transactions.splice(i, 1);
            }
        }
    }

    // Get count by type for stats
    getStats() {
        const stats = {
            lightCycles: 0,
            armoredTransports: 0,
            recognizers: 0,
            total: this.transactions.length
        };

        this.transactions.forEach(tx => {
            if (tx.type === 'lightCycle') stats.lightCycles++;
            else if (tx.type === 'armoredTransport') stats.armoredTransports++;
            else stats.recognizers++;
        });

        return stats;
    }

    dispose() {
        if (this._windowClickHandler) {
            window.removeEventListener('click', this._windowClickHandler);
            this._windowClickHandler = null;
        }

        if (this._closeBtn && this._closeClickHandler) {
            this._closeBtn.removeEventListener('click', this._closeClickHandler);
        }
        this._closeClickHandler = null;
        this._closeBtn = null;
        this._panel = null;

        for (const tx of this.transactions) {
            tx.dispose();
        }
        this.transactions = [];
    }
}
