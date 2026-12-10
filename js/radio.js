/**
 * SATOSHIS GRID - Radio
 * Pick a station with one tap (start page and menu), switch live inside the grid, or bring your own stream.
 * Ocean World is the default in both rides (a child may open WILD too: no hard beats unasked). The music box is our own (played by code); all other curated
 * stations are SomaFM (listener-supported, CORS-open).
 */

import { musicBox } from './musicbox.js';
import { getRide } from './ride.js';

export const STATIONS = [
    // Played live by code (js/musicbox.js): the sound of the sea with whale song and a gentle music box, made for children; no stream needed
    // calm: also offered in CALM (quiet, instrumental). The others only in WILD. No hacker or spy themes: this is a place for children.
    { id: 'musicbox', name: 'Ocean World', mood: 'Whale song, soft chimes', gen: true, url: '', calm: true },
    { id: 'dronezone', name: 'Drone Zone', mood: 'Ambient drones', url: 'https://ice1.somafm.com/dronezone-128-mp3', calm: true },
    { id: 'deepspaceone', name: 'Deep Space One', mood: 'Deep ambient', url: 'https://ice1.somafm.com/deepspaceone-128-mp3', calm: true },
    { id: 'synphaera', name: 'Synphaera', mood: 'Synth atmospheres', url: 'https://ice1.somafm.com/synphaera-128-mp3', calm: true },
    { id: 'spacestation', name: 'Space Station', mood: 'Spacey electronica', url: 'https://ice1.somafm.com/spacestation-128-mp3' },
    { id: 'groovesalad', name: 'Groove Salad', mood: 'Chilled downtempo', url: 'https://ice1.somafm.com/groovesalad-128-mp3' },
    { id: 'cliqhop', name: 'cliqhop idm', mood: 'Glitchy beats', url: 'https://ice1.somafm.com/cliqhop-128-mp3' }
];

/** In CALM only the quiet choices play: Ocean World, the built-in soundtrack and the calm stations (no own stream). */
export function allowedIn(ride, choice) {
    if (ride === 'wild') return true;
    return choice === 'soundtrack' || !!STATIONS.find((s) => s.id === choice)?.calm;
}

const KEY_ON = 'satoshisgrid_radio_enabled';
const KEY_URL = 'satoshisgrid_radio_url';
const KEY_ID = 'satoshisgrid_radio_station';

function read(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
function write(key, value) { try { localStorage.setItem(key, value); } catch (_) { /* storage blocked */ } }

export function isValidStreamUrl(value) {
    try { return new URL(String(value).trim()).protocol === 'https:'; } catch (_) { return false; }
}

class Radio {
    constructor() {
        this.audio = new Audio();
        this.audio.preload = 'none';   // no CORS mode: any stream plays, we do not analyse the radio signal
        this.state = 'idle';           // idle | loading | playing | error
        this.listeners = new Set();
        const set = (s) => () => { this.state = s; this.emit(); };
        this.audio.addEventListener('playing', set('playing'));
        this.audio.addEventListener('waiting', set('loading'));
        this.audio.addEventListener('error', () => { if (this.audio.getAttribute('src')) { this.state = 'error'; this.emit(); } });
        this.audio.addEventListener('pause', () => { if (this.state === 'playing') { this.state = 'idle'; this.emit(); } });
    }

    /** 'soundtrack' (built-in music), a station id, or 'custom'. */
    get choice() {
        const c = this.stored;
        // A WILD choice is kept, but CALM plays Ocean World instead until WILD is chosen again
        return allowedIn(getRide(), c) ? c : 'musicbox';
    }
    get stored() {
        const on = read(KEY_ON);
        // Nothing picked yet: both rides start with Ocean World (sea sounds, whale song, music box). Anyone can switch.
        if (on === null) return 'musicbox';
        if (on !== 'true') return 'soundtrack';
        const id = read(KEY_ID);
        if (id && STATIONS.some((s) => s.id === id)) return id;
        return read(KEY_URL) ? 'custom' : 'soundtrack';
    }
    get enabled() { return this.choice !== 'soundtrack'; }
    get customUrl() { return read(KEY_URL) || ''; }
    get url() {
        const c = this.choice;
        if (c === 'soundtrack') return '';
        return c === 'custom' ? this.customUrl : STATIONS.find((s) => s.id === c).url;
    }
    get name() {
        const c = this.choice;
        return c === 'custom' ? 'Custom stream' : (STATIONS.find((s) => s.id === c)?.name || 'Soundtrack');
    }

    select(choice) {
        if (choice === 'soundtrack') { write(KEY_ON, 'false'); this.stop(); return; }
        write(KEY_ON, 'true');
        write(KEY_ID, choice);
        this.emit();
    }
    setCustomUrl(url) { write(KEY_URL, url.trim()); }

    /** Pause or resume whatever is playing: a stream or the generated ocean music */
    get paused() { return this.generated ? !musicBox.playing : this.audio.paused; }
    setPaused(paused) {
        if (this.generated) { if (paused) musicBox.stop(); else musicBox.start(this.audio); return; }
        if (paused) this.audio.pause(); else this.audio.play().catch(() => { this.state = 'error'; this.emit(); });
    }

    get generated() { return !!STATIONS.find((s) => s.id === this.choice)?.gen; }

    play() {
        if (this.generated) {
            this.audio.pause();
            this.audio.removeAttribute('src');
            musicBox.start(this.audio);
            this.state = 'playing';
            this.emit();
            return;
        }
        musicBox.stop();
        const url = this.url;
        if (!url) return;
        this.state = 'loading';
        this.emit();
        this.audio.src = url;
        this.audio.load();
        this.audio.play().catch(() => { this.state = 'error'; this.emit(); });
    }
    stop() {
        musicBox.stop();
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
        this.state = 'idle';
        this.emit();
    }

    onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
    emit() { this.listeners.forEach((fn) => { try { fn(); } catch (_) { /* ignore */ } }); }
}

export const radio = new Radio();

const EQ = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

/**
 * Fill every [data-radio-picker] element with the station tiles.
 * onPick(choice) runs after the choice was stored (the caller starts or stops the sound).
 */
export function mountRadioPickers({ onPick }) {
    const roots = document.querySelectorAll('[data-radio-picker]');
    roots.forEach((root) => {
        const tile = (id, name, mood) =>
            `<button type="button" class="station${allowedIn('chilled', id) ? '' : ' wild-only'}" data-choice="${id}" aria-pressed="false"><span class="station-name">${name}</span><span class="station-mood">${mood}</span>${EQ}</button>`;
        root.innerHTML = `
            <div class="station-grid">
                ${tile('soundtrack', 'Soundtrack', 'Built-in, calm')}
                ${STATIONS.map((s) => tile(s.id, s.name, s.mood)).join('')}
                ${tile('custom', 'Own stream', 'Paste a link')}
            </div>
            <p class="station-note">More stations in WILD.</p>
            <div class="station-custom hidden">
                <input type="url" class="station-url" placeholder="https://… stream URL (MP3, AAC, OGG)" autocomplete="off" spellcheck="false" inputmode="url">
                <button type="button" class="station-go">PLAY</button>
            </div>
            <p class="station-status" role="status"></p>`;
        const grid = root.querySelector('.station-grid');
        const custom = root.querySelector('.station-custom');
        const input = root.querySelector('.station-url');
        input.value = radio.customUrl;

        grid.addEventListener('click', (e) => {
            const btn = e.target.closest('.station');
            if (!btn) return;
            const choice = btn.dataset.choice;
            if (choice === 'custom') {
                custom.classList.toggle('hidden', false);
                input.focus({ preventScroll: true });
                if (isValidStreamUrl(input.value)) { radio.setCustomUrl(input.value); radio.select('custom'); onPick('custom'); }
                return;
            }
            custom.classList.add('hidden');
            radio.select(choice);
            onPick(choice);
        });
        const go = () => {
            if (!isValidStreamUrl(input.value)) { input.classList.add('bad'); return; }
            input.classList.remove('bad');
            radio.setCustomUrl(input.value);
            radio.select('custom');
            onPick('custom');
        };
        root.querySelector('.station-go').addEventListener('click', go);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        if (radio.choice === 'custom') custom.classList.remove('hidden');
    });

    const paint = () => {
        const choice = radio.choice;
        document.querySelectorAll('[data-radio-picker]').forEach((root) => {
            root.querySelectorAll('.station').forEach((btn) => {
                const on = btn.dataset.choice === choice;
                btn.classList.toggle('on', on);
                btn.setAttribute('aria-pressed', String(on));
                btn.classList.toggle('playing', on && radio.state === 'playing');
                btn.classList.toggle('loading', on && radio.state === 'loading');
                btn.classList.toggle('error', on && radio.state === 'error');
            });
            const status = root.querySelector('.station-status');
            if (status) {
                status.textContent = choice === 'soundtrack' ? ''
                    : radio.state === 'error' ? 'Stream not reachable'
                    : radio.state === 'loading' ? 'Connecting…'
                    : radio.state === 'playing' ? 'Live' : 'Starts when you dive in';
                status.classList.toggle('error', radio.state === 'error');
            }
        });
    };
    radio.onChange(paint);
    paint();
}
