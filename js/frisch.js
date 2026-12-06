// Frisch halten, nur in der Home-Bildschirm-App. Im normalen Browser tut diese Datei nichts.
// Kehrt man nach mindestens 30 s zurück, prüft die Seite leise per HEAD (ETag/Last-Modified)
// auf eine neue Fassung und lädt dann neu.
// Bewusst ohne Herunterziehen: Die Live-Ansicht aktualisiert sich selbst, und die Geste würde mit
// dem Bedienen der 3D-Ansicht kollidieren.
// Kein Tracking, nur Anfragen an die eigene Seite.
import { isStandalone, shouldRecheck, isNewVersion } from './logic.js';

if (isStandalone(window.navigator, window.matchMedia && window.matchMedia.bind(window))) {
    // Zurückkehren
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
}
