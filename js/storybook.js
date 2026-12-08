/**
 * SATOSHIS GRID - Storybook (CHILD mode)
 * Like an audio figure: tap something and a voice tells you what it is. One name, one true sentence, made for
 * children who cannot read yet. Everything met once is kept in the animal book (stored only in this browser).
 * The voice is the browser's own (speechSynthesis); a recording in assets/voice/<id>-<lang>.mp3 would take over.
 */

import { getLang } from './i18n.js';

export const ENTRIES = {
    manta:        { img: 'manta',          de: ['Mantarochen', 'Der Manta fliegt durchs Wasser wie ein Vogel durch die Luft. Das ist dein Manta.'], en: ['Manta ray', 'The manta flies through the water like a bird through the air. This one is yours.'] },
    octopus:      { img: 'octopus',        de: ['Oktopus', 'Der Oktopus hat acht Arme und drei Herzen.'], en: ['Octopus', 'The octopus has eight arms and three hearts.'] },
    hammerhead:   { img: 'hammerhead',     de: ['Hammerhai', 'Sein Kopf sieht aus wie ein Hammer. Damit kann er fast rundherum sehen.'], en: ['Hammerhead shark', 'Its head looks like a hammer. That lets it see almost all the way around.'] },
    thresher:     { img: 'thresher',       de: ['Fuchshai', 'Die Schwanzflosse vom Fuchshai ist so lang wie sein ganzer Körper.'], en: ['Thresher shark', 'The thresher shark has a tail as long as its whole body.'] },
    whaleshark:   { img: 'whaleshark',     de: ['Walhai', 'Der Walhai ist der größte Fisch der Welt. Er frisst nur ganz kleine Tierchen.'], en: ['Whale shark', 'The whale shark is the biggest fish in the world. It only eats tiny creatures.'] },
    dolphin:      { img: 'dolphin',        de: ['Delfin', 'Delfine sind sehr schlau. Sie sprechen miteinander mit Pfiffen und Klicks.'], en: ['Dolphin', 'Dolphins are very clever. They talk to each other with whistles and clicks.'] },
    orca:         { img: 'orca',           de: ['Orca', 'Der Orca heißt auch Schwertwal. Er ist der größte Delfin.'], en: ['Orca', 'The orca is the biggest dolphin of all.'] },
    narwhal:      { img: 'narwhal',        de: ['Narwal', 'Der Narwal hat einen langen Zahn, der aussieht wie ein Horn.'], en: ['Narwhal', 'The narwhal has one long tooth that looks like a horn.'] },
    turtle:       { img: 'turtle',         de: ['Meeresschildkröte', 'Meeresschildkröten schwimmen sehr weit und können sehr alt werden.'], en: ['Sea turtle', 'Sea turtles swim very far and can grow very old.'] },
    puffer:       { img: 'puffer',         de: ['Kugelfisch', 'Wenn der Kugelfisch sich erschreckt, pustet er sich auf wie ein Ball.'], en: ['Pufferfish', 'When the pufferfish gets a fright, it puffs up like a ball.'] },
    jelly:        { img: 'jelly',          de: ['Qualle', 'Quallen haben kein Herz und kein Gehirn. Sie bestehen fast nur aus Wasser.'], en: ['Jellyfish', 'Jellyfish have no heart and no brain. They are almost all water.'] },
    seahorse:     { img: 'seahorse',       de: ['Seepferdchen', 'Beim Seepferdchen trägt der Papa die Babys im Bauch.'], en: ['Seahorse', 'With seahorses, the dad carries the babies in his tummy.'] },
    crab:         { img: 'crab',           de: ['Krabbe', 'Krabben laufen seitwärts.'], en: ['Crab', 'Crabs walk sideways.'] },
    'fish-small': { img: 'fish-small',     de: ['Kleiner Fisch', 'Jeder kleine Fisch ist eine Bitcoin-Zahlung, die jemand gerade abschickt.'], en: ['Little fish', 'Every little fish is a Bitcoin payment that someone is sending right now.'] },
    'fish-medium':{ img: 'fish-medium',    de: ['Großer Fisch', 'Ein großer Fisch ist eine größere Bitcoin-Zahlung.'], en: ['Big fish', 'A big fish is a bigger Bitcoin payment.'] },
    humpback:     { img: 'whale-humpback', de: ['Buckelwal', 'Buckelwale singen lange Lieder. Hier ist jeder Wal eine sehr große Bitcoin-Zahlung.'], en: ['Humpback whale', 'Humpback whales sing long songs. Here every whale is a very big Bitcoin payment.'] },
    sperm:        { img: 'whale-sperm',    de: ['Pottwal', 'Der Pottwal taucht tiefer als fast alle anderen Tiere.'], en: ['Sperm whale', 'The sperm whale dives deeper than almost any other animal.'] },
    megalodon:    { img: 'whale-shark',    de: ['Megalodon', 'Der Megalodon war ein riesiger Hai. Er hat vor sehr langer Zeit gelebt.'], en: ['Megalodon', 'The megalodon was a giant shark. It lived a very long time ago.'] },
    block:        { img: null,             de: ['Der Block', 'Der leuchtende Würfel ist der nächste Bitcoin-Block. Ungefähr alle zehn Minuten wird einer fertig.'], en: ['The block', 'The glowing cube is the next Bitcoin block. About every ten minutes one is finished.'] }
};

const KEY = 'satoshisgrid_book';
let found = new Set();
try { found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { /* storage blocked */ }
const listeners = new Set();
let current = null;

export function discovered(id) { return found.has(id); }
export function onBookChange(fn) { listeners.add(fn); }

function mark(id) {
    if (found.has(id) || !ENTRIES[id]) return false;
    found.add(id);
    try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch (e) { /* storage blocked */ }
    listeners.forEach((fn) => fn(id));
    return true;
}

export function label(id) { return ENTRIES[id]?.[getLang() === 'de' ? 'de' : 'en'][0] || ''; }

/** Say what this is. full = name and its sentence; otherwise only the name. Returns the text spoken. */
export function tell(id, { full = false, silent = false } = {}) {
    const e = ENTRIES[id];
    if (!e) return '';
    mark(id);
    const lang = getLang() === 'de' ? 'de' : 'en';
    const [name, fact] = e[lang];
    const text = full ? `${name}. ${fact}` : name;
    if (silent) return text;
    try {
        if (current) { current.pause(); current = null; }
        const s = window.speechSynthesis;
        if (!s) return text;
        s.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'de' ? 'de-DE' : 'en-US';
        u.rate = 0.9; u.pitch = 1.1;
        s.speak(u);
    } catch (err) { /* no voice on this device */ }
    return text;
}

/** The animal book: a picture for everything met so far, a shadow for everything still to find. */
export function mountBook({ title, hint }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'book-btn';
    btn.setAttribute('aria-label', title);
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.3 9.5 4.3 12 6c2.500-1.700 5.500-1.700 8-.500V18c-2.500-1.200-5.500-1.200-8 .500-2.500-1.700-5.500-1.700-8-.500V5.500z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6v12.500" stroke="currentColor" stroke-width="1.600"/></svg><span class="book-count"></span>';
    const panel = document.createElement('div');
    panel.className = 'book-panel hidden';
    panel.innerHTML = `<div class="book-head"><span class="book-title">${title}</span><button type="button" class="book-close" aria-label="Close">×</button></div><div class="book-grid"></div><p class="book-hint">${hint}</p>`;
    document.body.append(btn, panel);
    const grid = panel.querySelector('.book-grid');
    const render = () => {
        grid.innerHTML = Object.keys(ENTRIES).map((id) => {
            const e = ENTRIES[id], on = found.has(id);
            const pic = e.img ? `<img src="assets/${e.img}.webp" alt="" loading="lazy">` : '<span class="book-cube">₿</span>';
            return `<button type="button" class="book-item${on ? ' on' : ''}" data-id="${id}">${pic}<span>${on ? label(id) : '?'}</span></button>`;
        }).join('');
        btn.querySelector('.book-count').textContent = `${found.size}/${Object.keys(ENTRIES).length}`;
    };
    render();
    listeners.add(() => { render(); btn.classList.remove('new'); void btn.offsetWidth; btn.classList.add('new'); });
    btn.addEventListener('click', () => { render(); panel.classList.toggle('hidden'); });
    panel.querySelector('.book-close').addEventListener('click', () => panel.classList.add('hidden'));
    grid.addEventListener('click', (ev) => {
        const item = ev.target.closest('.book-item.on');
        if (item) tell(item.dataset.id, { full: true });
    });
    return { remove() { btn.remove(); panel.remove(); } };
}
