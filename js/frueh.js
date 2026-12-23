/**
 * SATOSHIS GRID - The first tap counts
 * The start page is readable before its modules have arrived (slow line, first visit). A tap on a button in that time
 * would do nothing. It is kept here and carried out once the page is ready (js/main.js calls sgReady).
 */
(() => {
    let tapped = null;
    const keep = (e) => {
        const button = e.target.closest?.('#enter-btn, .ride-option, #splash-more');
        if (!button) return;
        tapped?.removeAttribute('aria-busy');
        tapped = button;
        tapped.setAttribute('aria-busy', 'true');
    };
    document.addEventListener('click', keep, true);
    window.sgReady = () => {
        document.removeEventListener('click', keep, true);
        window.sgReady = null;
        tapped?.removeAttribute('aria-busy');
        tapped?.click();
    };
})();
