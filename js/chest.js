/**
 * The treasure chest at the bottom of the start page: a letter from Papa to FMP, behind a number lock.
 * The sea animals know the six numbers (their cards tell them). Turn the wheels and the chest opens. Just a game.
 *
 * The letter is not in the page as text. It is sealed with AES-GCM under a key derived from the six
 * numbers (PBKDF2-SHA-256), so only the right combination unseals it, and the combination itself
 * appears nowhere. Six digits are only a million tries, so this is a toy lock, not a safe.
 */
const SEALED = {"iter": 150000, "salt": "YdNz5Fv781U8cTH8buJCBw==", "iv": "duACD2B+cpnEEUiI", "ct": "LBOBgkcKIRi+gZO5a0S5pWRGBwv3GSkyJDIK/neTbzlXg5FmrjwwO+lHCTr5/3SUZEm/10MUm+lx0siKkG/oxedt4HC+szdIl/Y9Si0LsAdYkS1pe/1//enN722fRa5WZieqlVNItqejG7oFFY1+25OMRe5+2iPJ6DsbHiypmj1rKbAgdVXMew+zhqP1peF0wKS3KZzVQVmIOabPUtVqSvMVwy9HFWG73wba9BEPjeI1WsRtLbrF2yndVQxg/UHIiCdmu3cFSUCdleuVWwC3qt/bywy+JJDuHRjl4afU7HhD36tHb6eR4V5+vjHTCLkndq92yA/lPKfMiDooGYinngkPWBr+S6CQr9tASzKR+dyJ07iBbQVUYm1BboIugrSM8oZOVlBhoSPA+Xwk/3KWQrBqyHyfhvHM+rfvWbEuOfvoISR0nfDNbarDdqksAxrxSEXJJNSHzSF3qEtOPOQbfNyBMX34qx1g/T6lF8wlkZqBIOmDHVSBPATtQnfjYcPIJiyQiKPEl9EOLSnRqTL1KYfP"};

const btn = document.getElementById('chest-btn');
const note = document.getElementById('chest-note');

const unb64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));

async function unseal(code) {
    const c = globalThis.crypto?.subtle;
    if (!c) throw new Error('no-crypto');
    const base = await c.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
    const key = await c.deriveKey({ name: 'PBKDF2', salt: unb64(SEALED.salt), iterations: SEALED.iter, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await c.decrypt({ name: 'AES-GCM', iv: unb64(SEALED.iv) }, key, unb64(SEALED.ct));
    return JSON.parse(new TextDecoder().decode(plain));   // a wrong code fails here: the seal does not match
}

if (btn && note) {
    const card = note.querySelector('.chest-note-card');
    const lock = note.querySelector('.chest-lock');
    const letterEl = note.querySelector('.chest-letter');
    const msg = note.querySelector('.chest-lock-msg');
    const tryBtn = note.querySelector('.chest-try');
    const digits = [...note.querySelectorAll('.dial-digit')];
    const val = digits.map(() => 0);
    let cursor = 0, busy = false, letter = null;
    const lang = () => (document.documentElement.lang === 'de' ? 'de' : 'en');
    const say = (de, en) => { msg.textContent = lang() === 'de' ? de : en; };

    const set = (i, v, dir) => {
        val[i] = (v + 10) % 10;
        const d = digits[i];
        d.textContent = String(val[i]);
        d.setAttribute('aria-valuenow', String(val[i]));
        d.classList.remove('roll-up', 'roll-down'); void d.offsetWidth;
        d.classList.add(dir > 0 ? 'roll-up' : 'roll-down');
        msg.textContent = '';
    };
    note.querySelectorAll('.chest-dial').forEach((dial, i) => {
        dial.querySelector('.dial-up').addEventListener('click', () => set(i, val[i] + 1, 1));
        dial.querySelector('.dial-down').addEventListener('click', () => set(i, val[i] - 1, -1));
        const d = digits[i];
        d.addEventListener('focus', () => { cursor = i; });
        d.addEventListener('wheel', (e) => { e.preventDefault(); set(i, val[i] + (e.deltaY < 0 ? 1 : -1), e.deltaY < 0 ? 1 : -1); }, { passive: false });
    });

    const showLetter = () => {
        const l = letter[lang()];
        letterEl.querySelector('.chest-note-text').textContent = l.text;
        letterEl.querySelector('.chest-love').textContent = l.love;
        letterEl.querySelector('.chest-from').textContent = l.from;
        letterEl.setAttribute('lang', lang());
    };

    const tryOpen = async () => {
        if (busy) return;
        busy = true; tryBtn.disabled = true;
        say('Das Schloss klickt …', 'The lock clicks …');
        try {
            letter = await unseal(val.join(''));
            showLetter();
            card.classList.add('unlocked');
            msg.textContent = '';
            btn.classList.add('open');
            setTimeout(() => {
                lock.classList.add('hidden');
                letterEl.classList.remove('hidden');
                note.setAttribute('aria-labelledby', '');
                note.querySelector('.chest-note-close')?.focus({ preventScroll: true });
            }, 650);
        } catch (e) {
            if (e?.message === 'no-crypto') say('Dieser Browser kann das Schloss nicht öffnen.', 'This browser cannot open the lock.');
            else {
                say('Noch nicht. Das Schloss bleibt zu.', 'Not yet. The lock stays shut.');
                card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
            }
        }
        busy = false; tryBtn.disabled = false;
    };
    tryBtn.addEventListener('click', (e) => { e.stopPropagation(); tryOpen(); });

    const open = () => {
        letter = null; card.classList.remove('unlocked', 'shake');
        lock.classList.remove('hidden'); letterEl.classList.add('hidden');
        val.fill(0); digits.forEach((d) => { d.textContent = '0'; d.setAttribute('aria-valuenow', '0'); });
        cursor = 0; msg.textContent = '';
        note.setAttribute('aria-labelledby', 'chest-lock-hint');
        note.classList.remove('hidden');
        requestAnimationFrame(() => note.classList.add('show'));
        digits[0].focus({ preventScroll: true });
    };
    const shut = () => {
        note.classList.remove('show');
        setTimeout(() => { note.classList.add('hidden'); btn.classList.remove('open'); btn.focus({ preventScroll: true }); }, 450);
    };
    btn.addEventListener('click', (e) => { e.stopPropagation(); open(); });
    note.querySelector('.chest-note-close')?.addEventListener('click', (e) => { e.stopPropagation(); shut(); });
    note.addEventListener('click', (e) => { e.stopPropagation(); if (!card.contains(e.target)) shut(); });
    note.addEventListener('keydown', (e) => {
        e.stopPropagation();                               // keys here never reach the page (Enter would dive in)
        const locked = !lock.classList.contains('hidden');
        if (e.key === 'Escape') { e.preventDefault(); shut(); return; }
        if (!locked) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shut(); } return; }
        if (/^[0-9]$/.test(e.key)) {                       // typing the numbers fills the wheels from left to right
            e.preventDefault();
            set(cursor, Number(e.key), 1);
            cursor = Math.min(digits.length - 1, cursor + 1);
            digits[cursor].focus({ preventScroll: true });
            return;
        }
        const i = digits.indexOf(document.activeElement);
        if (i >= 0 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); set(i, val[i] + (e.key === 'ArrowUp' ? 1 : -1), e.key === 'ArrowUp' ? 1 : -1); return; }
        if (i >= 0 && e.key === 'ArrowLeft') { e.preventDefault(); digits[Math.max(0, i - 1)].focus(); return; }
        if (i >= 0 && e.key === 'ArrowRight') { e.preventDefault(); digits[Math.min(digits.length - 1, i + 1)].focus(); return; }
        if (i >= 0 && e.key === 'Backspace') { e.preventDefault(); set(i, 0, -1); digits[Math.max(0, i - 1)].focus(); return; }
        if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); tryOpen(); }
    });
}
