/**
 * On a phone held upright: once per visit, a small hint that the sea gets bigger sideways.
 * Goes away by itself, on a tap, or as soon as the phone is turned.
 */
const KEY = 'satoshisgrid_turnhint';
const upright = matchMedia('(pointer: coarse) and (orientation: portrait) and (max-width: 600px)');
const splash = document.getElementById('splash');

// Never on top of something the visitor is reading: the how-to, a card, the animal book or an open panel
const BUSY = '.quiz, .game-howto, .story-card, .wild-gate, .book-panel:not(.hidden), .feature-panel:not(.hidden), .side-menu:not(.hidden)';

function show() {
    if (document.querySelector(BUSY)) { setTimeout(show, 2500); return; }
    try { if (sessionStorage.getItem(KEY)) return; sessionStorage.setItem(KEY, '1'); } catch { /* private mode: show anyway */ }
    if (!upright.matches) return;
    const de = document.documentElement.lang === 'de';
    const el = document.createElement('div');
    el.className = 'turn-hint';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="turn-phone" aria-hidden="true"></span><span>${de ? 'Dreh dein Handy, dann wird das Meer größer.' : 'Turn your phone sideways and the sea gets bigger.'}</span>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    let gone = false;
    const hide = () => {
        if (gone) return; gone = true;
        clearInterval(look);
        el.classList.remove('show');
        setTimeout(() => el.remove(), 500);
        upright.removeEventListener('change', hide);
    };
    const look = setInterval(() => { if (document.querySelector(BUSY)) hide(); }, 200); // makes room for a card that opens
    el.addEventListener('click', hide);
    upright.addEventListener('change', hide);
    setTimeout(hide, 7000);
}

function watch() {
    if (!splash) return;
    const go = () => setTimeout(show, 2500);
    if (splash.classList.contains('hidden')) { go(); return; }
    const mo = new MutationObserver(() => {
        if (splash.classList.contains('hidden')) { mo.disconnect(); go(); }
    });
    mo.observe(splash, { attributes: true, attributeFilter: ['class'] });
}
watch();
