/**
 * SATOSHIS GRID - Graphics quality
 * HIGH (default): full flora, glow and resolution for current phones and laptops.
 * LOW: fewer plants and particles, softer glow, lower resolution, for older devices.
 * Stored in this browser (localStorage); switching reloads the page.
 */

const KEY = 'satoshisgrid_quality';

let current = 'high';
try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'low' || saved === 'high') current = saved;
} catch (e) { /* storage blocked */ }

export function getQuality() { return current; }
export function isLow() { return current === 'low'; }

export function setQuality(q) {
    try { localStorage.setItem(KEY, q === 'low' ? 'low' : 'high'); } catch (e) { /* storage blocked */ }
    location.reload();
}

/** Wire every [data-set-quality] switch (options panel, menu). */
export function initQualitySwitches() {
    document.querySelectorAll('[data-set-quality]').forEach((el) => {
        el.classList.toggle('active', el.dataset.setQuality === current);
        el.addEventListener('click', (e) => {
            e.preventDefault();
            if (el.dataset.setQuality !== current) setQuality(el.dataset.setQuality);
        });
    });
}
