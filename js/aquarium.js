/**
 * SATOSHIS GRID - Aquarium mode
 * The calm ocean as a screen for the desk, the living room or a meetup: full screen, the buttons fade away after a few
 * quiet seconds (a touch, a key or the mouse brings them back), and the screen stays awake where the browser allows it.
 * Nothing is stored except a flag for this tab (sessionStorage). It always uses the CHILD ride.
 */

const KEY = 'satoshisgrid_aquarium';
let lock = null;
let timer = null;

async function keepAwake() {
    try {
        if (!('wakeLock' in navigator) || lock || document.visibilityState !== 'visible') return;
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => { lock = null; });
    } catch (e) { /* not allowed (battery saver, old browser): the screen may dim, that is all */ }
}

function letGo() {
    try { lock?.release(); } catch (e) { /* already released */ }
    lock = null;
}

function wake() {
    document.body.classList.add('aq-awake');
    clearTimeout(timer);
    timer = setTimeout(() => document.body.classList.remove('aq-awake'), 4500);
}

export const isAquarium = () => document.body.classList.contains('aquarium');

function apply() {
    document.body.classList.add('aquarium');
    wake();
    keepAwake();
}

export function leaveAquarium() {
    document.body.classList.remove('aquarium', 'aq-awake');
    clearTimeout(timer);
    try { sessionStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
    letGo();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

/** onStart: the page's own "enter the ocean" (set the CHILD ride first, then click DIVE IN). */
export function initAquarium({ onStart } = {}) {
    document.getElementById('aquarium-start')?.addEventListener('click', () => {
        try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* storage blocked: lasts until reload */ }
        document.documentElement.requestFullscreen?.().catch(() => {});   // iPhones have no full screen: the mode still works
        apply();
        onStart?.();
    });
    document.getElementById('aq-exit')?.addEventListener('click', (e) => { e.stopPropagation(); leaveAquarium(); });
    for (const ev of ['pointermove', 'pointerdown', 'keydown']) {
        document.addEventListener(ev, () => { if (isAquarium()) wake(); }, { passive: true });
    }
    document.addEventListener('visibilitychange', () => { if (isAquarium()) keepAwake(); });
    // Esc closes full screen: that also ends the mode
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && isAquarium()) leaveAquarium(); });
    // Reload while the mode was on: carry on (the browser asks again before full screen, so only the calm view returns)
    try { if (sessionStorage.getItem(KEY) === '1' && sessionStorage.getItem('satoshisgrid_entered')) apply(); } catch (e) { /* storage blocked */ }
}
