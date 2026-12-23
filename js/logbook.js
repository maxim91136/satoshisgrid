/**
 * SATOSHIS GRID - Whale logbook
 * Counts what the visitor has seen (blocks, whales, tracked transactions) and unlocks achievements.
 * Stored only in this browser (localStorage). Nothing is sent anywhere.
 */

import {
    sanitizeLog, logVisit, logBlock, logWhale, logTracked, logGame, newAchievements, unlockedAchievements,
    streakDays, dateText, ACHIEVEMENTS, SATS_PER_BTC
} from './logic.js';
import { getLang, num } from './i18n.js';

const STORAGE_KEY = 'satoshisgrid_logbook_v1';

function load() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return sanitizeLog(raw ? JSON.parse(raw) : null);
    } catch (e) {
        return sanitizeLog(null);
    }
}

function save(log) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
    } catch (e) {
        // Storage blocked or full: the logbook then only lives for this visit.
    }
}

export class Logbook {
    constructor(hud) {
        this.hud = hud;
        this.log = logVisit(load());
        save(this.log);

        this.panel = document.getElementById('log-panel');
        this.toggle = document.getElementById('log-toggle');
        this.closeBtn = document.getElementById('log-panel-close');
        this.body = document.getElementById('log-panel-body');

        this._onToggle = () => this.toggleOpen();
        this._onClose = () => this.close();
        this._onKey = (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
            if ((e.key || '').toLowerCase() === 'l' && !e.ctrlKey && !e.metaKey && !e.altKey) this.toggleOpen();
        };
        this.toggle?.addEventListener('click', this._onToggle);
        this.closeBtn?.addEventListener('click', this._onClose);
        document.addEventListener('keydown', this._onKey);
        // The game and the animal book report what happened (see js/game.js, js/storybook.js)
        this._onGame = (e) => this.recordGame(e.detail || {});
        window.addEventListener('sg:game', this._onGame);
    }

    commit(next) {
        const added = newAchievements(this.log, next);
        this.log = next;
        save(next);
        added.forEach((id) => {
            const a = ACHIEVEMENTS.find((x) => x.id === id);
            if (a && this.hud) this.hud.showNotification(`ACHIEVEMENT · ${a.label}`, 'achievement');
        });
        if (this.panel && !this.panel.classList.contains('hidden')) this.render();
    }

    recordBlock(height) { this.commit(logBlock(this.log, height)); }
    recordWhale(tier, valueSats, txid) { this.commit(logWhale(this.log, tier, valueSats, txid)); }
    recordTracked(confirmed) { this.commit(logTracked(this.log, confirmed)); }
    recordGame(what) { this.commit(logGame(this.log, what)); }

    open() { this.render(); this.panel?.classList.remove('hidden'); }
    close() { this.panel?.classList.add('hidden'); }
    toggleOpen() {
        if (!this.panel) return;
        if (this.panel.classList.contains('hidden')) this.open(); else this.close();
    }

    render() {
        if (!this.body) return;
        const l = this.log;
        const whalesTotal = l.whales[0] + l.whales[1] + l.whales[2];
        const rows = [
            ['BLOCKS SEEN LIVE', String(l.blocks)],
            ['WHALES / MEGA / MEGALODON', `${l.whales[0]} / ${l.whales[1]} / ${l.whales[2]}`],
            ['BIGGEST WHALE', l.biggest ? `${num((l.biggest.sats / SATS_PER_BTC).toFixed(2))} BTC` : '—'],
            ['PAYMENTS FOLLOWED', String(l.trackedConfirmed)],
            ['DAYS VISITED / STREAK', `${l.days.length} / ${streakDays(l.days)}`],
            ['FIRST VISIT', l.firstSeen ? dateText(l.firstSeen, getLang()) : '—']
        ];
        const frag = document.createDocumentFragment();
        rows.forEach(([label, value]) => {
            const row = document.createElement('div');
            row.className = 'log-row';
            const a = document.createElement('span'); a.className = 'log-label'; a.textContent = label;
            const b = document.createElement('span'); b.className = 'log-value'; b.textContent = value;
            row.append(a, b);
            frag.appendChild(row);
        });
        const heading = document.createElement('div');
        heading.className = 'log-heading';
        const unlocked = new Set(unlockedAchievements(l));
        heading.textContent = `ACHIEVEMENTS ${unlocked.size}/${ACHIEVEMENTS.length}`;
        frag.appendChild(heading);
        const list = document.createElement('ul');
        list.className = 'log-achievements';
        ACHIEVEMENTS.forEach((a) => {
            const li = document.createElement('li');
            li.className = unlocked.has(a.id) ? 'log-ach unlocked' : 'log-ach';
            const name = document.createElement('span'); name.className = 'log-ach-name';
            name.innerHTML = `<svg class="ico"><use href="#i-${unlocked.has(a.id) ? 'trophy' : 'lock'}"/></svg>`;
            name.append(document.createTextNode(a.label));
            const desc = document.createElement('span'); desc.className = 'log-ach-desc'; desc.textContent = a.desc;
            li.append(name, desc);
            list.appendChild(li);
        });
        frag.appendChild(list);
        const note = document.createElement('p');
        note.className = 'log-note';
        note.textContent = whalesTotal || l.blocks
            ? 'Saved only in this browser. Nothing is sent anywhere.'
            : 'Watch the grid: blocks and whales you see live are written down here. Saved only in this browser.';
        frag.appendChild(note);
        this.body.replaceChildren(frag);
    }

    dispose() {
        this.toggle?.removeEventListener('click', this._onToggle);
        this.closeBtn?.removeEventListener('click', this._onClose);
        document.removeEventListener('keydown', this._onKey);
        window.removeEventListener('sg:game', this._onGame);
    }
}
