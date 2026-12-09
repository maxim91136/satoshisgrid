/**
 * Phones: the button bar on the right folds away while you play, so it does not cover the sea.
 * One small button stays; a tap opens the bar, and it folds again after a few quiet seconds.
 */
const dock = document.querySelector('.hud-dock');
const tuck = dock?.querySelector('.dock-tuck');
const phone = matchMedia('(max-width: 640px)');

if (dock && tuck) {
    let timer = null;
    const fold = () => { dock.classList.add('tucked'); tuck.setAttribute('aria-expanded', 'false'); };
    const later = () => { clearTimeout(timer); timer = setTimeout(fold, 6000); };
    const open = () => { dock.classList.remove('tucked'); tuck.setAttribute('aria-expanded', 'true'); later(); };
    tuck.addEventListener('click', () => (dock.classList.contains('tucked') ? open() : fold()));
    dock.addEventListener('pointerdown', (e) => { if (!e.target.closest('.dock-tuck') && !dock.classList.contains('tucked')) later(); });
    const apply = () => { if (phone.matches) fold(); else { clearTimeout(timer); dock.classList.remove('tucked'); } };
    phone.addEventListener('change', apply);
    apply();
}
