/**
 * SATOSHIS GRID - Ride mode
 * CHILLED: the calm ocean (default). WILD: faster fish, faster seabed, livelier bike.
 * Stored for the browser tab only (sessionStorage).
 */

const KEY = 'satoshisgrid_ride';
export const RIDES = {
    chilled: { speed: 1.0, life: 1.0 },
    wild: { speed: 2.4, life: 1.8 }
};

let current = 'chilled';
try {
    const saved = sessionStorage.getItem(KEY);
    if (saved && RIDES[saved]) current = saved;
} catch (e) { /* storage blocked */ }
// On <html> for the styles: CALM shows fewer HUD numbers and only the calm radio stations
const mark = () => { if (typeof document !== 'undefined') document.documentElement.dataset.ride = current === 'wild' ? 'wild' : 'calm'; };
mark();

export function getRide() { return current; }

export function setRide(name) {
    current = RIDES[name] ? name : 'chilled';
    try { sessionStorage.setItem(KEY, current); } catch (e) { /* storage blocked */ }
    mark();
    return current;
}

/** Movement speed factor (1 = chilled). */
export function rideSpeed() { return RIDES[current].speed; }

/** Liveliness of ambient motion (plankton, kelp, bike tricks). */
export function rideLife() { return RIDES[current].life; }
