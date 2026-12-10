/**
 * SATOSHIS GRID - The manta grows
 * One manta for both rides: it starts as a baby and grows with every fish it brings into a block
 * (CHILD: every fish it eats, WILD: every fish it delivers). Kept in this browser only, nothing is sent.
 */

import { mantaStage } from './logic.js';

const KEY = 'satoshisgrid_manta';
const BASE = 1.45;   // the manta's full size in the scene (light-cycle.js)

function load() {
    try { return Math.max(0, Number(JSON.parse(localStorage.getItem(KEY) || '{}').food) || 0); } catch (e) { return 0; }
}
function save(food) {
    try { localStorage.setItem(KEY, JSON.stringify({ food })); } catch (e) { /* storage blocked */ }
}

export class MantaGrowth {
    /** onGrow(stageName) is called when a new stage is reached. */
    constructor({ onGrow } = {}) {
        this.food = load();
        this.onGrow = onGrow;
        this.shown = mantaStage(this.food).stage.size;   // the size on screen eases towards the stage size
        this.pulse = 0;
        this.el = document.createElement('div');
        this.el.className = 'grow-pill';
        this.el.setAttribute('aria-live', 'polite');
        this.el.innerHTML = '<span class="grow-name"></span><span class="grow-bar"><i></i></span><span class="grow-num"></span>';
        document.body.appendChild(this.el);
        this.render();
    }

    get de() { return document.documentElement.lang === 'de'; }
    name(stage) { return this.de ? stage.de : stage.en; }

    /** n more fish brought home. */
    feed(n = 1) {
        const before = mantaStage(this.food).i;
        this.food += n;
        save(this.food);
        const now = mantaStage(this.food);
        this.pulse = 1;
        if (now.i > before) this.onGrow?.(this.name(now.stage), now.stage);
        this.render();
    }

    render() {
        const { stage, next, into } = mantaStage(this.food);
        this.el.querySelector('.grow-name').textContent = this.name(stage);
        this.el.querySelector('.grow-bar i').style.width = `${Math.round(into * 100)}%`;
        this.el.querySelector('.grow-num').textContent = next ? `${Math.floor(this.food - stage.food)}/${next.food - stage.food}` : '★';
        this.el.classList.toggle('legend', !!stage.glow);
        this.el.title = next
            ? (this.de ? `Noch ${next.food - Math.floor(this.food)} Fische bis: ${next.de}` : `${next.food - Math.floor(this.food)} more fish until: ${next.en}`)
            : (this.de ? 'Größer geht nicht!' : 'As big as it gets!');
    }

    /** Every frame: ease the manta to its size, with a little gulp when it eats. */
    update(bike, delta) {
        if (!bike) return;
        const target = mantaStage(this.food).stage.size;
        this.shown += (target - this.shown) * Math.min(1, delta * 1.5);
        this.pulse = Math.max(0, this.pulse - delta * 4);
        bike.scale.setScalar(BASE * this.shown * (1 + Math.sin(this.pulse * Math.PI) * 0.06));
    }

    dispose(bike) {
        this.el.remove();
        if (bike) bike.scale.setScalar(BASE);
    }
}
