/**
 * SATOSHIS GRID - Start page (splash)
 * Live strip, "follow your transaction" field, upcoming events and a welcome back from the logbook.
 * Works on top of the static splash; without JavaScript the splash still explains the site.
 */

import { parseTxInput, buildEvents, formatCountdown, sanitizeLog, streakDays, unlockedAchievements, ACHIEVEMENTS } from './logic.js';
import { getTipHeight, getDifficulty, getFees, getMempoolCount, getPriceUsd } from './mempool-api.js';
import { TRACK_SESSION_KEY } from './tracker.js';
import { getLang } from './i18n.js';

const LOCALE = () => (getLang() === 'de' ? 'de-DE' : 'en-US');

const REFRESH_MS = 60000;

const $ = (id) => document.getElementById(id);

function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
}

async function refreshLive() {
    const [height, fees, count, price, difficulty] = await Promise.all([
        getTipHeight(), getFees(), getMempoolCount(), getPriceUsd(), getDifficulty()
    ]);
    const strip = $('home-live');
    if (height === null && fees === null && price === null) {
        strip?.classList.add('offline');
        return;
    }
    strip?.classList.remove('offline');
    if (height !== null) setText('home-block', height.toLocaleString(LOCALE()));
    if (price !== null) setText('home-price', '$' + Math.round(price).toLocaleString(LOCALE()));
    if (fees && Number.isFinite(fees.fastestFee)) setText('home-fee', `${fees.fastestFee} sat/vB`);
    if (count !== null) setText('home-mempool', `${count.toLocaleString(LOCALE())} TX`);
    if (height !== null) renderEvents(buildEvents({ height, difficulty, now: Date.now() }));
}

function renderEvents(events) {
    const list = $('home-events-list');
    const box = $('home-events');
    if (!list || !box || !events.length) return;
    const now = Date.now();
    const frag = document.createDocumentFragment();
    events.slice(0, 3).forEach((ev) => {
        const li = document.createElement('li');
        li.className = `home-event home-event-${ev.id}`;
        const name = document.createElement('span');
        name.className = 'home-event-name';
        name.textContent = ev.label;
        const when = document.createElement('span');
        when.className = 'home-event-when';
        const date = new Date(ev.date).toISOString().slice(0, 10);
        when.textContent = `${formatCountdown(ev.date - now)} · ${ev.blocks.toLocaleString('en-US')} blocks · ~${date}`;
        li.append(name, when);
        frag.appendChild(li);
    });
    list.replaceChildren(frag);
    box.classList.remove('hidden');
}

function renderWelcome() {
    let log;
    try {
        const raw = localStorage.getItem('satoshisgrid_logbook_v1');
        log = sanitizeLog(raw ? JSON.parse(raw) : null);
    } catch (e) {
        return;
    }
    if (!log.firstSeen) return;
    const unlocked = unlockedAchievements(log).length;
    const streak = streakDays(log.days);
    const whales = log.whales[0] + log.whales[1] + log.whales[2];
    setText('home-welcome-text',
        `Welcome back. ${log.blocks} blocks and ${whales} whales seen · ${unlocked}/${ACHIEVEMENTS.length} achievements` +
        (streak > 1 ? ` · ${streak}-day streak` : ''));
    $('home-welcome')?.classList.remove('hidden');
}

function setupTrackForm(onEnter) {
    const form = $('home-track-form');
    const input = $('home-track-input');
    const error = $('home-track-error');
    if (!form || !input) return;

    const fromHash = parseTxInput(location.hash);
    if (fromHash) input.value = fromHash;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const txid = parseTxInput(input.value);
        if (!txid) {
            if (error) {
                error.textContent = 'Please paste a valid TXID (64 characters) or a mempool.space link.';
                error.classList.remove('hidden');
            }
            return;
        }
        error?.classList.add('hidden');
        try { sessionStorage.setItem(TRACK_SESSION_KEY, txid); } catch (err) { /* storage blocked */ }
        onEnter();
    });
}

export function initHome({ onEnter }) {
    setupTrackForm(onEnter);
    renderWelcome();
    refreshLive();
    const timer = setInterval(() => {
        if ($('splash')?.classList.contains('hidden')) {
            clearInterval(timer);
            return;
        }
        refreshLive();
    }, REFRESH_MS);
}
