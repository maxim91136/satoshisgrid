/**
 * SATOSHIS GRID - Start page (splash)
 * Live strip, "follow your transaction" field, upcoming events and a welcome back from the logbook.
 * Works on top of the static splash; without JavaScript the splash still explains the site.
 */

import { weekDots, parseTxInput, whaleWatch, buildEvents, dateText, formatCountdown, sanitizeLog, streakDays, unlockedAchievements, ACHIEVEMENTS } from './logic.js';
import { getTipHeight, getDifficulty, getLastBlockTime } from './mempool-api.js';
import { setLastBlock } from './blockclock.js';
import { TRACK_SESSION_KEY } from './tracker.js';
import { getLang } from './i18n.js';

const LOCALE = () => (getLang() === 'de' ? 'de-DE' : 'en-US');

const REFRESH_MS = 60000;

const $ = (id) => document.getElementById(id);

function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
}

// Upcoming events for the menu (block height + difficulty); the start page itself stays quiet
async function refreshLive() {
    const [height, difficulty] = await Promise.all([getTipHeight(), getDifficulty()]);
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
        const date = dateText(ev.date, getLang());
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
    const dots = weekDots(log.days);
    const streak = dots[5] || dots[6] ? streakDays(log.days) : 0;      // a row that ended long ago is no row any more
    const whales = log.whales[0] + log.whales[1] + log.whales[2];
    // Non-breaking spaces inside each part: the line may wrap between parts, never inside one ("5 days in / a row")
    const nb = (str) => str.replace(/ /g, '\u00a0');
    setText('home-welcome-text',
        `${nb('Welcome back')} · ${nb(`${log.blocks} ${log.blocks === 1 ? 'block' : 'blocks'}`)} · ${nb(`${whales} ${whales === 1 ? 'whale' : 'whales'}`)} · ${nb(`${unlocked}/${ACHIEVEMENTS.length} achievements`)}` +
        (streak > 1 ? ` · ${nb(`${streak} days in a row`)}` : ''));
    const week = $('home-week');
    if (week) {
        const n = dots.filter(Boolean).length;
        week.textContent = dots.map((d) => (d ? '●' : '○')).join('');
        week.setAttribute('aria-label', getLang() === 'de' ? `An ${n} von 7 Tagen hier` : `Here on ${n} of the last 7 days`);
        week.title = week.getAttribute('aria-label');
    }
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

// Start page: "Follow a payment" and "Options" open below the links, one at a time
function setupSplashPanels() {
    const buttons = document.querySelectorAll('[data-splash-panel]');
    buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.splashPanel;
            buttons.forEach((b) => {
                const panel = $(`splash-panel-${b.dataset.splashPanel}`);
                const open = b === btn && panel?.classList.contains('hidden');
                panel?.classList.toggle('hidden', !open);
                b.setAttribute('aria-expanded', String(open));
                b.classList.toggle('active', open);
                if (open && id === 'track') setTimeout(() => $('home-track-input')?.focus({ preventScroll: true }), 0);
            });
        });
    });
    // The quieter links (aquarium, follow a payment, music, graphics, big payments) wait behind "More"
    const nav = document.querySelector('.splash-links');
    const more = $('splash-more');
    const openMore = (open) => {
        nav?.classList.toggle('open', open);
        more?.setAttribute('aria-expanded', String(open));
        if (more) more.querySelector('span').textContent = open ? 'Less' : 'More';
    };
    more?.addEventListener('click', () => openMore(!nav.classList.contains('open')));
    // Opened with a TXID in the address: show the field right away
    if (parseTxInput(location.hash)) { openMore(true); document.querySelector('[data-splash-panel="track"]')?.click(); }
}

// Whale hours: live line on the start page and in the menu, times in the visitor's own time zone
function renderWhaleHours() {
    const now = Date.now();
    const w = whaleWatch(now);
    // Whales are big payments: say it in plain words
    const text = w.state === 'peak' ? 'Big payments: most frequent now'
        : w.state === 'extended' ? 'Big payments: frequent now'
        : `Big payments: more frequent ${formatCountdown(w.untilMs)}`;
    ['whale-pill-text', 'menu-whale-text'].forEach((id) => { const el = $(id); if (el) el.textContent = text; });
    $('whale-pill')?.classList.toggle('live', w.state !== 'waiting');
    const day = new Date(now);
    const local = (h1, h2) => {
        const f = (h) => new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h))
            .toLocaleTimeString(LOCALE(), { hour: '2-digit', minute: '2-digit' });
        return `${f(h1)}–${f(h2)}`;
    };
    [['wh-peak', 16, 17], ['wh-ext', 13, 17], ['wh-low', 0, 6]].forEach(([id, a, b]) => { const el = $(id); if (el) el.textContent = local(a, b); });
}

// "Last block" is asked for as the visitor dives in, so the HUD fills in quickly
function primeBlockClock() {
    getLastBlockTime().then((ts) => { if (ts) setLastBlock(ts); });
}

// The start page opens no connection to anyone: block clock and menu events load only once the visitor
// dives in (called from the grid's init, right before the live connection). Nothing goes out on mere opening.
let liveStarted = false;
export function startHomeLive() {
    if (liveStarted) return;
    liveStarted = true;
    primeBlockClock();
    refreshLive();
    const timer = setInterval(refreshLive, REFRESH_MS * 5); // events in the menu stay current (every 5 min)
    window.addEventListener('pagehide', (e) => { if (!e.persisted) clearInterval(timer); });
}

export function initHome({ onEnter }) {
    setupSplashPanels();
    renderWhaleHours();
    setInterval(renderWhaleHours, 30000);
    setupTrackForm(onEnter);
    renderWelcome();
}
