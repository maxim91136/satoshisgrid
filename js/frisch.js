// Frisch halten, nur in der Home-Bildschirm-App. Im normalen Browser tut diese Datei nichts.
// 1. Kehrt man nach mindestens 30 s zurück, prüft die Seite leise per HEAD (ETag/Last-Modified)
//    auf eine neue Fassung und lädt dann neu.
// 2. Ganz oben nach unten ziehen lädt neu. Eigene Gesten (Felder, Knöpfe, scrollbare Panels) haben Vorrang.
// Kein Tracking, nur Anfragen an die eigene Seite.
import { isStandalone, pullDistance, pullState, shouldRecheck, isNewVersion, isOwnScroll, PULL_THRESHOLD } from './logic.js';

if (isStandalone(window.navigator, window.matchMedia && window.matchMedia.bind(window))) {
    const de = (navigator.language || 'en').toLowerCase().startsWith('de');
    const T = {
        pull: de ? 'Zum Aktualisieren ziehen' : 'Pull to refresh',
        ready: de ? 'Loslassen zum Aktualisieren' : 'Release to refresh',
        busy: de ? 'Wird aktualisiert …' : 'Refreshing …'
    };

    // --- 1. Zurückkehren ---
    let stand = null;
    let weg = 0;
    const kennung = () => fetch(location.pathname, { method: 'HEAD', cache: 'no-store' })
        .then((r) => (r.ok ? (r.headers.get('etag') || r.headers.get('last-modified') || '') : null))
        .catch(() => null);
    kennung().then((k) => { stand = k; });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { weg = Date.now(); return; }
        if (!shouldRecheck(weg, Date.now())) return;
        kennung().then((k) => {
            if (isNewVersion(stand, k)) location.reload();
            else if (k) stand = k;
        });
    });

    // --- 2. Herunterziehen ---
    const kreis = document.createElement('div');
    kreis.className = 'frisch';
    kreis.setAttribute('role', 'status');
    kreis.setAttribute('aria-live', 'polite');
    kreis.innerHTML = '<span class="frisch-ring" aria-hidden="true"></span><span class="frisch-text"></span>';
    const text = kreis.querySelector('.frisch-text');
    document.body.appendChild(kreis);

    // Alles, was eine eigene Geste hat: Eingaben, Knöpfe, Links, scrollbare Bereiche (nur wenn nicht ganz oben), Opt-out.
    const eigeneGeste = (el) => {
        if (!el || !el.closest) return false;
        if (el.closest('input, textarea, select, button, a, [data-keinzug]')) return true;
        for (let n = el; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
            if (isOwnScroll(getComputedStyle(n).overflowY, n.scrollHeight, n.clientHeight, n.scrollTop)) return true;
        }
        return false;
    };

    let y0 = null;
    let zug = 0;
    document.addEventListener('touchstart', (e) => {
        if (window.scrollY > 0 || e.touches.length !== 1 || eigeneGeste(e.target)) { y0 = null; return; }
        y0 = e.touches[0].clientY;
        zug = 0;
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
        if (y0 === null) return;
        if (e.touches.length !== 1) { y0 = null; kreis.classList.remove('sichtbar', 'bereit'); return; }
        zug = pullDistance(e.touches[0].clientY - y0);
        const s = pullState(zug);
        if (s === 'idle' || window.scrollY > 0) { kreis.classList.remove('sichtbar', 'bereit'); return; }
        kreis.style.setProperty('--zug', Math.min(zug, PULL_THRESHOLD * 1.4) + 'px');
        kreis.classList.add('sichtbar');
        kreis.classList.toggle('bereit', s === 'ready');
        text.textContent = s === 'ready' ? T.ready : T.pull;
    }, { passive: true });
    const ende = () => {
        if (y0 === null) return;
        y0 = null;
        if (pullState(zug) === 'ready') {
            kreis.classList.add('laedt');
            text.textContent = T.busy;
            location.reload();
        } else {
            kreis.classList.remove('sichtbar', 'bereit');
        }
        zug = 0;
    };
    document.addEventListener('touchend', ende, { passive: true });
    document.addEventListener('touchcancel', () => { y0 = null; zug = 0; kreis.classList.remove('sichtbar', 'bereit'); }, { passive: true });
}
