/**
 * SATOSHIS GRID - Riddles from the animal book
 * Five little riddles about what the visitor has already met: who is casting this shadow, or who is it that ...?
 * Answers are pictures, so children who cannot read yet can match shadow and picture. A wrong answer costs nothing, there is
 * no clock and no losing: guess again. Every riddle solved at the first try is a star, and every star feeds the manta.
 * The storyteller asks every riddle aloud, unless sounds are off (assets/voice/q-<id>-<lang>.mp3).
 * All riddles come from the cards (js/storybook.js). Nothing is stored except the manta's food.
 */

import { getLang, t } from './i18n.js';
import { entry, picture, discovered, readAloud, hush } from './storybook.js';

// Each riddle fits exactly one animal of the sea, checked against all the others
export const RIDDLES = {
    'manta':      ['Wer fliegt durchs Wasser wie ein Vogel durch die Luft?', 'Who flies through the water like a bird through the air?'],
    'octopus':    ['Wer hat keinen Knochen und kann ein Glas aufschrauben?', 'Who has no bones and can unscrew a jar?'],
    'hammerhead': ['Wer spürt mit seinem breiten Kopf Fische im Sand?', 'Who feels fish in the sand with its wide head?'],
    'thresher':   ['Wer schlägt seinen Schwanz wie eine Peitsche?', 'Who swings its tail like a whip?'],
    'whaleshark': ['Wer ist der größte Fisch der ganzen Welt?', 'Who is the biggest fish in the whole world?'],
    'dolphin':    ['Wer hat einen eigenen Pfiff als Namen?', 'Whose name is a whistle?'],
    'orca':       ['Bei wem führt oft die Oma die Familie an?', 'In whose family does the grandmother often lead?'],
    'narwhal':    ['Wem wächst ein langer, gedrehter Zahn aus dem Mund?', 'Who has a long twisted tooth growing out of its mouth?'],
    'turtle':     ['Wer legt die Eier an dem Strand, an dem er selbst geboren wurde?', 'Who lays eggs on the beach where it was born?'],
    'puffer':     ['Wer schluckt Wasser und wird rund wie ein Ball?', 'Who swallows water and turns round like a ball?'],
    'jelly':      ['Wer besteht fast nur aus Wasser?', 'Who is almost all water?'],
    'seahorse':   ['Bei wem bekommt der Papa die Babys?', 'Where does the dad have the babies?'],
    'crab':       ['Wer läuft seitwärts?', 'Who walks sideways?'],
    'humpback':   ['Wer singt stundenlang?', 'Who sings for hours?'],
    'sperm':      ['Wer schläft im Stehen?', 'Who sleeps standing up?'],
    'megalodon':  ['Wen gibt es schon seit Millionen Jahren nicht mehr?', 'Who has been gone for millions of years?'],
    'seal':       ['Wer spürt mit langen Barthaaren, wo ein Fisch geschwommen ist?', 'Who feels with long whiskers where a fish has been?'],
    'swordfish':  ['Wer sammelt Fische ein, indem er mit der Nase hin und her schlägt?', 'Who catches fish by swinging its nose from side to side?'],
    'squid':      ['Wer hat Augen so groß wie Fußbälle?', 'Who has eyes as big as footballs?'],
    'clownfish':  ['Wer wohnt in einer Seeanemone?', 'Who lives inside a sea anemone?'],
    'anglerfish': ['Wer hat seine eigene Lampe dabei?', 'Who carries its own lamp?'],
    'starfish':   ['Wer hat an der Spitze von jedem Arm ein kleines Auge?', 'Who has a little eye at the tip of each arm?']
};
export const NEEDED = 4, ROUND = 5, CHOICES = 3;

const shuffle = (list, rnd) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; }
    return a;
};

/** A round: [{ id, shadow, choices }], every animal at most once, shadows and questions in turn; empty with too few animals. */
export function makeRound(met, rnd = Math.random) {
    const known = met.filter((id) => RIDDLES[id]);
    if (known.length < NEEDED) return [];
    return shuffle(known, rnd).slice(0, ROUND).map((id, i) => ({
        id, shadow: i % 2 === 0,
        choices: shuffle([id, ...shuffle(known.filter((x) => x !== id), rnd).slice(0, CHOICES - 1)], rnd)
    }));
}

const de = () => getLang() === 'de';
const say = (german, english) => (de() ? german : english);
// Long German names break where the words meet
const soft = (name) => name.replace(/^(Meeres|Riesen|Manta|Hammer|Kugel|Schwert|Angler|Buckel|Clown|See|Mega)(?=[a-zäöü]{3})/, '$1&shy;');
const met = () => Object.keys(RIDDLES).filter(discovered);

let open = null;

/** onStar(): a riddle was solved at the first try; onSound(right); muted(): the storyteller stays silent until asked */
export function startQuiz({ onStar = () => {}, onSound = () => {}, muted = () => false } = {}) {
    let round = makeRound(met());
    if (!round.length || open) return;
    let at = 0, stars = 0, asked = 0;
    const from = document.activeElement;
    const el = document.createElement('div');
    el.className = 'quiz';
    el.innerHTML = `<div class="quiz-box" role="dialog" aria-modal="true" aria-label="${say('Rätsel', 'Riddles')}"></div>`;
    const box = el.firstElementChild;
    const close = () => { hush(); document.removeEventListener('keydown', onKey, true); el.remove(); open = null; from?.focus?.({ preventScroll: true }); };
    const onKey = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); close(); }
        if (/^[1-3]$/.test(e.key)) box.querySelectorAll('.quiz-choice')[e.key - 1]?.click();
    };
    const head = (text) => `<button type="button" class="story-close" aria-label="${t('Close')}">×</button><p class="quiz-kicker">${text}</p>`;
    const row = (n) => `<span class="quiz-stars" role="img" aria-label="${n} ${say('von', 'of')} ${round.length} ${say('Sternen', 'stars')}">${round.map((_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;

    const ask = () => {
        const { id, shadow, choices } = round[at], voice = shadow ? 'q-shadow' : `q-${id}`;
        let tries = 0;
        box.innerHTML = `${head(`${say('Rätsel', 'Riddle')} ${at + 1}/${round.length}`)}
            <button type="button" class="story-play" aria-label="${t('Read aloud')}">▶</button>
            <h2>${shadow ? say('Wer wirft diesen Schatten?', 'Who is casting this shadow?') : RIDDLES[id][de() ? 0 : 1]}</h2>
            <div class="quiz-pic${shadow ? ' shadow' : ''}">${shadow ? `<img src="${picture(id)}" alt="${say('ein Schatten', 'a shadow')}">` : '<span aria-hidden="true">?</span>'}</div>
            <div class="quiz-choices">${choices.map((c) => `<button type="button" class="quiz-choice" data-id="${c}"><img src="${picture(c)}" alt=""><b>${soft(entry(c).name)}</b></button>`).join('')}</div>
            <p class="quiz-say" role="status"></p>`;
        box.querySelector('.story-play').addEventListener('click', () => readAloud(voice));
        if (!muted()) readAloud(voice);
        const said = box.querySelector('.quiz-say');
        box.querySelectorAll('.quiz-choice').forEach((b) => b.addEventListener('click', () => {
            if (box.classList.contains('solved')) return;
            if (b.dataset.id !== id) {
                tries++; b.disabled = true; onSound(false);
                said.textContent = say('Fast! Schau noch einmal hin.', 'Almost! Have another look.');
                return;
            }
            if (!tries) { stars++; onStar(); }
            onSound(true);
            if (muted()) hush(); else readAloud('q-right');
            box.querySelector('.story-play').remove();
            box.classList.add('solved'); b.classList.add('right');
            box.querySelector('.quiz-pic').className = 'quiz-pic';
            box.querySelector('.quiz-pic').innerHTML = `<img src="${picture(id)}" alt="">`;
            const last = at === round.length - 1;
            said.innerHTML = `<strong>${say('Richtig!', 'Right!')}</strong> ${entry(id).wow || ''}`;
            const go = document.createElement('div');
            go.className = 'quiz-go';
            go.innerHTML = `<button type="button" class="quiz-read">▶ ${say('Vorlesen', 'Read aloud')}</button><button type="button" class="quiz-next">${last ? say('Sterne zählen', 'Count the stars') : say('Weiter', 'Next')}</button>`;
            box.append(go);
            go.querySelector('.quiz-read').addEventListener('click', () => readAloud(id));
            go.querySelector('.quiz-next').addEventListener('click', () => { hush(); box.classList.remove('solved'); at++; if (last) finish(); else ask(); });
            go.querySelector('.quiz-next').focus({ preventScroll: true });
        }));
        box.querySelector('.story-close').addEventListener('click', close);
        if (asked++) box.querySelector('.quiz-choice').focus({ preventScroll: true });
    };
    const finish = () => {
        box.innerHTML = `${head(say('Geschafft', 'Done'))}
            <h2>${stars === round.length ? say('Alle Rätsel sofort gelöst!', 'Every riddle solved at once!') : say('Alle Rätsel gelöst!', 'All riddles solved!')}</h2>
            ${row(stars)}
            <p class="quiz-say">${stars ? say('Jeder Stern ist Futter für deinen Manta. Er ist ein bisschen gewachsen.', 'Every star is food for your manta. It has grown a little.') : say('Beim nächsten Mal gibt es Sterne für alles, was du sofort weißt.', 'Next time there are stars for everything you know at once.')}</p>
            <div class="quiz-go"><button type="button" class="quiz-read quiz-again">${say('Noch eine Runde', 'Another round')}</button><button type="button" class="quiz-next">${say('Zurück ins Meer', 'Back to the sea')}</button></div>`;
        box.querySelector('.quiz-again').addEventListener('click', () => { round = makeRound(met()); at = 0; stars = 0; ask(); });
        box.querySelectorAll('.story-close, .quiz-next').forEach((b) => b.addEventListener('click', close));
        box.querySelector('.quiz-next').focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey, true);
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    document.body.appendChild(el);
    open = { close };
    ask();
}

export function closeQuiz() { open?.close(); }

/** The door to the riddles, on top of the animal book. */
export function quizSection(hooks) {
    return ({ onOpen, onFound }) => {
        const el = document.createElement('section');
        el.className = 'book-section quiz-door';
        const render = () => {
            const missing = NEEDED - met().length;
            el.innerHTML = `<button type="button" ${missing > 0 ? 'disabled' : ''}><b>${say('Weißt du es noch?', 'Do you remember?')}</b><span>${missing > 0
                ? say(`Triff noch ${missing} ${missing === 1 ? 'Tier' : 'Tiere'}, dann gibt es hier Rätsel.`, `Meet ${missing} more ${missing === 1 ? 'animal' : 'animals'} and riddles open here.`)
                : say('Kleine Rätsel, jeder Stern füttert deinen Manta.', 'Little riddles, every star feeds your manta.')}</span></button>`;
        };
        el.addEventListener('click', (e) => { if (e.target.closest('button:not([disabled])')) { onOpen(); startQuiz(hooks); } });
        onFound(render);
        render();
        return { el, remove: closeQuiz };
    };
}
