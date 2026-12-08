/**
 * The treasure chest at the bottom of the start page: a letter from Papa to Flynn.
 * Tap the chest, it opens, the letter rises out of it. Close it and the chest shuts again.
 */
const btn = document.getElementById('chest-btn');
const note = document.getElementById('chest-note');

if (btn && note) {
    const card = note.querySelector('.chest-note-card');
    const open = () => {
        btn.classList.add('open');
        setTimeout(() => {
            note.classList.remove('hidden');
            requestAnimationFrame(() => note.classList.add('show'));
            note.querySelector('.chest-note-close')?.focus({ preventScroll: true });
        }, 380);
    };
    const shut = () => {
        note.classList.remove('show');
        setTimeout(() => { note.classList.add('hidden'); btn.classList.remove('open'); btn.focus({ preventScroll: true }); }, 450);
    };
    btn.addEventListener('click', (e) => { e.stopPropagation(); open(); });
    note.querySelector('.chest-note-close')?.addEventListener('click', (e) => { e.stopPropagation(); shut(); });
    note.addEventListener('click', (e) => { e.stopPropagation(); if (!card.contains(e.target)) shut(); });
    note.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); shut(); }
    });
}
