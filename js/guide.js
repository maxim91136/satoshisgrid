/**
 * SATOSHIS GRID - Beginner guide ("New here?")
 * Five short cards with a picture each. German or English by browser language. No network, no tracking.
 */

import { getLang } from './i18n.js';

const CARDS = [
    {
        img: 'img/guide/mempool.webp',
        en: ['What is the mempool?', 'Every Bitcoin payment first lands in a waiting room, the mempool. Miners pick from it what goes into the next block. Each glowing fish in the grid is one of these waiting payments.'],
        de: ['Was ist der Mempool?', 'Jede Bitcoin-Zahlung landet zuerst in einem Wartezimmer, dem Mempool. Miner wählen daraus aus, was in den nächsten Block kommt. Jeder leuchtende Fisch im Grid ist eine dieser Zahlungen.']
    },
    {
        img: 'img/guide/block.webp',
        en: ['What happens at a new block?', 'About every 10 minutes a miner seals a new block: a batch of payments is written into the blockchain for good. In the grid an orange circuit cube sinks onto the sea floor, rings of light spread out and bubbles rise.'],
        de: ['Was passiert bei einem neuen Block?', 'Etwa alle 10 Minuten versiegelt ein Miner einen neuen Block: Ein Stapel Zahlungen wird dauerhaft in die Blockchain geschrieben. Im Grid sinkt ein orangefarbener Schaltkreis-Würfel auf den Meeresboden, Lichtringe breiten sich aus und Blasen steigen auf.']
    },
    {
        img: 'img/guide/whale.webp',
        en: ['What is a whale?', 'A whale is a single payment of 10 BTC or more. From 50 BTC it is a sperm whale, from 500 BTC a megalodon, a giant prehistoric shark. Big payments swim through the grid as creatures made of light.'],
        de: ['Was ist ein Wal?', 'Ein Wal ist eine einzelne Zahlung ab 10 BTC. Ab 50 BTC ist sie ein Pottwal, ab 500 BTC ein Megalodon, ein riesiger Urzeithai. Große Zahlungen schwimmen als Tiere aus Licht durchs Grid.']
    },
    {
        img: 'img/guide/track.webp',
        en: ['Follow your own payment', 'Sent Bitcoin? Paste the transaction ID (TXID) on the start page ("More" → "Follow a payment") or press T in the grid. Your payment swims in orange until it is in a block. Only the TXID goes to mempool.space (if it does not answer, to mempool.emzy.de).'],
        de: ['Deine eigene Zahlung verfolgen', 'Bitcoin gesendet? Füge die Transaktions-ID (TXID) auf der Startseite ein („Mehr“ → „Zahlung verfolgen“) oder drück T im Grid. Deine Zahlung schwimmt orange, bis sie in einem Block steht. Nur die TXID geht an mempool.space (wenn es nicht antwortet, an mempool.emzy.de).']
    },
    {
        img: 'img/guide/halving.webp',
        en: ['What is the halving?', 'Every 210,000 blocks, roughly every four years, the new Bitcoin per block are cut in half. That is why there will never be more than 21 million. In the grid the block splits in two with a golden seam. In the grid, one of the numbers at the top left counts down to the next one.'],
        de: ['Was ist das Halving?', 'Alle 210.000 Blöcke, etwa alle vier Jahre, halbiert sich die Menge neuer Bitcoin pro Block. Deshalb wird es nie mehr als 21 Millionen geben. Im Grid teilt sich dann der Block mit einer goldenen Naht. Im Grid zählt oben links eine der Zahlen bis zum nächsten herunter.']
    }
];

export function initGuide() {
    const panel = document.getElementById('guide-panel');
    const body = document.getElementById('guide-body');
    const openBtns = document.querySelectorAll('[data-open-guide]');
    const closeBtn = document.getElementById('guide-close');
    if (!panel || !body) return;

    const lang = getLang();
    const frag = document.createDocumentFragment();
    CARDS.forEach((c, i) => {
        const card = document.createElement('article');
        card.className = 'guide-card';
        const img = document.createElement('img');
        img.src = c.img; img.alt = ''; img.width = 480; img.height = 480; img.loading = 'lazy'; img.decoding = 'async';
        const text = document.createElement('div');
        text.className = 'guide-text';
        const h = document.createElement('h3');
        h.textContent = `${i + 1}. ${c[lang][0]}`;
        const p = document.createElement('p');
        p.textContent = c[lang][1];
        text.append(h, p);
        card.append(img, text);
        frag.appendChild(card);
    });
    body.replaceChildren(frag);
    panel.setAttribute('lang', lang);
    const title = panel.querySelector('.feature-panel-title');
    if (title) title.textContent = lang === 'de' ? 'NEU HIER? 5 DINGE IN 1 MINUTE' : 'NEW HERE? 5 THINGS IN 1 MINUTE';

    const open = (e) => { e?.preventDefault(); panel.classList.remove('hidden'); closeBtn?.focus({ preventScroll: true }); };
    const close = () => panel.classList.add('hidden');
    openBtns.forEach((b) => b.addEventListener('click', open));
    closeBtn?.addEventListener('click', close);
    panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}
