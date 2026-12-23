/**
 * SATOSHIS GRID - When does the next block come?
 * A section of the animal book: how long the last real blocks took, and a guess for the next one. The three answers are
 * about equally likely, no matter how long everybody has been waiting (the search has no memory; mean 10 minutes:
 * 1/3 comes within 4.05 minutes, 2/3 within 10.99). Nothing is stored and nothing can be won: it is about chance.
 */

import { getLang, fmtInt } from './i18n.js';

export const LIMITS = [4, 11];
const ANSWERS = [['Weniger als 4 Minuten', 'Less than 4 minutes'], ['4 bis 11 Minuten', '4 to 11 minutes'], ['Mehr als 11 Minuten', 'More than 11 minutes']];
const SHOWN = 8;
const say = (german, english) => (getLang() === 'de' ? german : english);
const answer = (i) => say(...ANSWERS[i]);
const minutes = (n) => (n < 1 ? say('weniger als eine Minute', 'less than a minute') : `${n} ${n === 1 ? say('Minute', 'minute') : say('Minuten', 'minutes')}`);

export const answerFor = (min) => (min < LIMITS[0] ? 0 : min < LIMITS[1] ? 1 : 2);

const times = new Map();               // height -> timestamp (seconds) of real blocks
let guess = null, result = null;       // { pick, at, tip }, { pick, min } or { lost: true }
const listeners = new Set();
const changed = () => listeners.forEach((fn) => fn());

/** Real blocks, in any order (js/websocket.js). */
export function noteBlocks(blocks) {
    for (const b of blocks) if (Number.isInteger(b?.height) && b.timestamp > 0) times.set(b.height, b.timestamp);
    [...times.keys()].sort((a, b) => b - a).slice(SHOWN + 1).forEach((h) => times.delete(h));
    changed();
}

/** Minutes between neighbouring blocks, oldest first. The miners' clocks are not exact: never below zero. */
export function waits() {
    return [...times.keys()].sort((a, b) => a - b).filter((h) => times.has(h - 1))
        .map((h) => ({ height: h, min: Math.max(0, Math.round((times.get(h) - times.get(h - 1)) / 60)) }));
}

/** A block came in live: settles the guess. Returns the line to show, or ''. */
export function settle(block, now = Date.now()) {
    noteBlocks([block]);
    if (!guess) return '';
    const { pick, at, tip } = guess, min = (now - at) / 60000;
    guess = null;
    // A block was missed while the connection was away: nobody knows how long that one took
    result = tip !== null && block.height !== tip + 1 ? { lost: true } : { pick, min };
    changed();
    if (result.lost) return '';
    const time = minutes(Math.floor(min));
    return answerFor(min) === pick ? say(`${time}: richtig geschätzt!`, `${time}: good guess!`) : say(`Es waren ${time}`, `It took ${time}`);
}

function bars(list) {
    const W = 320, H = 96, step = W / list.length, top = Math.max(20, ...list.map((w) => w.min));
    const y = (min) => H - 18 - (min / top) * (H - 38);
    return `<svg class="waits" viewBox="0 0 ${W} ${H}" role="img" aria-label="${list.map((w) => w.min).join(', ')} ${say('Minuten', 'minutes')}">`
        + `<line x1="0" x2="${W}" y1="${y(10).toFixed(1)}" y2="${y(10).toFixed(1)}"/>`
        + list.map((w, i) => {
            const x = i * step + step / 2;
            return `<rect x="${(x - 11).toFixed(1)}" y="${(y(w.min) - 2).toFixed(1)}" width="22" height="${(H - 16 - y(w.min)).toFixed(1)}" rx="4"/><text x="${x.toFixed(1)}" y="${(y(w.min) - 7).toFixed(1)}">${w.min}</text><text x="${x.toFixed(1)}" y="${H - 3}" class="nr">…${String(w.height).slice(-3)}</text>`;
        }).join('') + '</svg>';
}

const NO_MEMORY = () => say('Alle drei Antworten sind ungefähr gleich wahrscheinlich, egal wie lange schon gewartet wird. Das Raten der Computer hat kein Gedächtnis, genau wie ein Würfel.', 'All three answers are about equally likely, no matter how long everybody has been waiting. The guessing of the computers has no memory, just like a die.');

export function guessSection() {
    const el = document.createElement('section');
    el.className = 'book-section guess';
    const render = () => {
        const list = waits();
        const said = guess ? `<p><b>${say('Du schätzt:', 'Your guess:')} ${answer(guess.pick)}</b> ${say('ab jetzt. Schwimm ruhig weiter, der nächste Block verrät es.', 'from now. Swim on, the next block will tell.')}</p>`
            : result?.lost ? `<p>${say('Die Verbindung war kurz weg, darum zählt diese Runde nicht. Neuer Versuch?', 'The connection was gone for a moment, so this round does not count. Try again?')}</p>`
            : result ? `<p><b>${say('Es waren', 'It took')} ${minutes(Math.floor(result.min))} ${say('seit deiner Schätzung', 'since your guess')}${answerFor(result.min) === result.pick ? say('. Richtig geschätzt!', '. Good guess!') : '.'}</b> ${NO_MEMORY()}</p>`
            : `<p>${say('Was glaubst du, wie lange es ab jetzt dauert?', 'How long do you think it will take from now?')}</p>`;
        el.innerHTML = `<h3>${say('Wann kommt der nächste Block?', 'When does the next block come?')}</h3><div class="guess-box">`
            + (list.length > 1 ? `${bars(list)}<p class="guess-note">${say(`So viele Minuten dauerten die letzten ${fmtInt(list.length)} Blöcke. Die Linie steht bei zehn Minuten.`, `This is how many minutes the last ${fmtInt(list.length)} blocks took. The line marks ten minutes.`)}</p>` : '')
            + said + (guess ? '' : `<div class="guess-choices">${ANSWERS.map((_, i) => `<button type="button" data-guess="${i}">${answer(i)}</button>`).join('')}</div>`) + '</div>';
    };
    el.addEventListener('click', (e) => {
        const i = e.target.closest('[data-guess]')?.dataset.guess;
        if (i === undefined) return;
        guess = { pick: +i, at: Date.now(), tip: times.size ? Math.max(...times.keys()) : null };
        result = null;
        changed();
    });
    listeners.add(render);
    render();
    return { el, remove: () => { listeners.delete(render); guess = result = null; } };
}
