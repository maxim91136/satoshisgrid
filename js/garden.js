/**
 * SATOSHIS GRID - The coral garden
 * The card of a block coral (js/coral.js, js/reef.js) and the collection of all corals the visitor saw growing:
 * whoever is in the sea when a real block is found keeps its coral. Stored only in this browser.
 */

import { growCoral, drawCoral, isHash } from './coral.js';
import { getLang, fmtInt } from './i18n.js';
import { showCard } from './storybook.js';

const KEY = 'satoshisgrid_corals', MAX = 48;
const de = () => getLang() === 'de';

let kept = [];
try { kept = JSON.parse(localStorage.getItem(KEY) || '[]').filter((b) => isHash(b?.id) && Number.isInteger(b.height)); } catch (e) { /* storage blocked */ }
const listeners = new Set();

export const corals = () => kept;

/** Seen growing: keep it (newest first). */
export function keepCoral(block) {
    if (!isHash(block?.id) || kept.some((b) => b.id === block.id)) return;
    kept = [{ id: block.id, height: block.height, tx_count: Number(block.tx_count) || 0, timestamp: Number(block.timestamp) || 0 }, ...kept.filter((b) => b.height !== block.height)].slice(0, MAX);
    try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* storage blocked */ }
    listeners.forEach((fn) => fn());
}

function paint(canvas, block, w, h) {
    const k = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = w * k; canvas.height = h * k;
    const ctx = canvas.getContext('2d');
    ctx.scale(k, k);
    drawCoral(ctx, growCoral(block.id, block.tx_count), { w, h });
}

const FORM = { fan: ['Fächer', 'fan'], antler: ['Geweih', 'antlers'], bush: ['Busch', 'bush'], candles: ['Kerzen', 'candles'] };
const title = (b) => `${de() ? 'Koralle von Block' : 'Coral of block'} ${fmtInt(b.height)}`;

/** The card: what this coral is, the fingerprint it grew from, and a picture to keep. */
export function tellCoral(block) {
    const coral = growCoral(block?.id, block?.tx_count);
    if (!coral) return;
    const zeros = block.id.match(/^0*/)[0], when = block.timestamp
        ? new Date(block.timestamp * 1000).toLocaleString(de() ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    const text = de()
        ? 'Diese Koralle ist aus einem echten Bitcoin-Block gewachsen. Jeder Block hat einen Fingerabdruck: eine lange Reihe aus Ziffern und Buchstaben, den Hash. Aus genau dieser Reihe entstehen Form, Farbe und jeder einzelne Ast. Je mehr Zahlungen im Block stecken, desto größer wird die Koralle.'
        : 'This coral grew out of a real Bitcoin block. Every block has a fingerprint: a long row of digits and letters called the hash. The form, the colour and every single branch come from exactly this row. The more payments there are in the block, the bigger the coral grows.';
    const wow = de()
        ? 'Siehst du die vielen Nullen am Anfang? So ein Fingerabdruck ist unvorstellbar selten. Die Computer der Miner mussten raten und raten, bis einer ihn gefunden hat.'
        : 'Do you see all the zeros at the beginning? A fingerprint like that is unbelievably rare. The miners’ computers had to guess and guess until one of them found it.';
    const pay = de()
        ? 'Der Block ist echt, die Koralle ist ausgedacht. Zum selben Block wächst überall auf der Welt dieselbe Koralle.'
        : 'The block is real, the coral is made up. The same block grows the same coral everywhere in the world.';
    const card = showCard({
        name: title(block), pic: '<canvas class="coral-pic" aria-hidden="true"></canvas>',
        facts: [[de() ? 'Zahlungen' : 'Payments', block.tx_count ? fmtInt(block.tx_count) : ''], [de() ? 'Gefunden' : 'Found', when], [de() ? 'Form' : 'Form', FORM[coral.form][de() ? 0 : 1]]],
        story: text, wow, pay,
        extra: `<p class="coral-hash" aria-label="Hash"><i>${zeros}</i>${block.id.slice(zeros.length)}</p><button type="button" class="coral-save">${de() ? 'Bild sichern' : 'Save picture'}</button>`
    });
    paint(card.querySelector('.coral-pic'), block, 230, 230);
    card.querySelector('.coral-save').addEventListener('click', (e) => savePicture(block, e.currentTarget));
}

/** A square picture with the coral, the block and its fingerprint, drawn here: nothing leaves the browser. */
export function drawPicture(canvas, block) {
    const S = 1080, ctx = canvas.getContext('2d');
    canvas.width = canvas.height = S;
    const sea = ctx.createRadialGradient(S / 2, S * 0.42, 40, S / 2, S * 0.5, S * 0.8);
    sea.addColorStop(0, '#0b4a57'); sea.addColorStop(0.62, '#04222c'); sea.addColorStop(1, '#010b10');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, S, S);
    drawCoral(ctx, growCoral(block.id, block.tx_count), { x: 140, y: 80, w: 800, h: 660 });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaffff'; ctx.font = "700 46px 'JetBrains Mono', monospace"; ctx.fillText(title(block), S / 2, 840);
    ctx.font = "400 25px 'JetBrains Mono', monospace";
    const zeros = block.id.match(/^0*/)[0].length, step = 25 * 0.6 * 1.02, left = S / 2 - step * 15.5;
    for (let i = 0; i < 64; i++) { ctx.fillStyle = i < zeros ? '#3f7f88' : '#ffbf6b'; ctx.fillText(block.id[i], left + (i % 32) * step, 900 + (i >> 5) * 36); }
    ctx.fillStyle = '#7fb9c2'; ctx.font = "500 24px 'JetBrains Mono', monospace"; ctx.fillText('SatoshisGrid.com', S / 2, 1022);
}

function savePicture(block, btn) {
    const canvas = document.createElement('canvas');
    drawPicture(canvas, block);
    canvas.toBlob((blob) => {
        if (!blob) return;
        const name = `satoshisgrid-coral-${block.height}.png`;
        // On a phone the share sheet puts it into the photos; inside an app a download link does nothing
        if (navigator.canShare && matchMedia('(pointer: coarse)').matches) {
            const files = [new File([blob], name, { type: 'image/png' })];
            if (navigator.canShare({ files })) { navigator.share({ files }).catch(() => { /* closed without sharing */ }); return; }
        }
        const a = document.createElement('a'), href = URL.createObjectURL(blob);
        a.href = href; a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(href), 4000);
        btn.textContent = de() ? 'Gesichert!' : 'Saved!';
    }, 'image/png');
}

/** The garden as a section of the animal book: onOpen puts the book away before a card opens. */
export function gardenSection({ onOpen }) {
    const el = document.createElement('section');
    el.className = 'book-section garden';
    const render = () => {
        const n = kept.length;
        el.innerHTML = `<h3>${de() ? 'Dein Korallengarten' : 'Your coral garden'}${n ? ` <span>${n}</span>` : ''}</h3>` + (n
            ? `<div class="book-grid garden-row">${kept.map((b, i) => `<button type="button" class="book-item on" data-coral="${i}"><canvas aria-hidden="true"></canvas><span>${fmtInt(b.height)}</span></button>`).join('')}</div>`
            : `<p class="garden-empty">${de() ? 'Bleib im Meer, bis der nächste Block gefunden wird. Das dauert im Durchschnitt zehn Minuten, manchmal eine, manchmal vierzig. Dann wächst hier deine erste Koralle.' : 'Stay in the sea until the next block is found. That takes ten minutes on average, sometimes one, sometimes forty. Then your first coral grows here.'}</p>`);
        el.querySelectorAll('canvas').forEach((c, i) => paint(c, kept[i], 96, 68));
    };
    el.addEventListener('click', (e) => {
        const b = kept[e.target.closest('[data-coral]')?.dataset.coral];
        if (b) { onOpen(); tellCoral(b); }
    });
    listeners.add(render);
    render();
    return { el, remove: () => listeners.delete(render) };
}
