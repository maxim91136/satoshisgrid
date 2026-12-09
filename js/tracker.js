/**
 * SATOSHIS GRID - Track my transaction
 * The visitor pastes a TXID (or a mempool.space link, or opens #tx=<txid>); the grid follows it until it is
 * confirmed. Only the TXID is sent, to mempool.space, or to mempool.emzy.de if mempool.space does not answer.
 */

import { parseTxInput, trackState, trackText, SATS_PER_BTC, txValueSats } from './logic.js';
import { getTxStatus, getTx, getTipHeight } from './mempool-api.js';

const POLL_MS = 20000;
const PULSE_MS = 20000;
export const TRACK_SESSION_KEY = 'satoshisgrid_track';

export class TxTracker {
    constructor({ hud, transactionManager, effects, logbook }) {
        this.hud = hud;
        this.transactionManager = transactionManager;
        this.effects = effects;
        this.logbook = logbook;

        this.txid = null;
        this.details = null;
        this.last = null;
        this.pollTimer = null;
        this.pulseTimer = null;
        this.busy = false;

        this.panel = document.getElementById('track-panel');
        this.toggle = document.getElementById('track-toggle');
        this.closeBtn = document.getElementById('track-panel-close');
        this.form = document.getElementById('track-form');
        this.input = document.getElementById('track-input');
        this.statusEl = document.getElementById('track-status');
        this.infoEl = document.getElementById('track-info');
        this.linkEl = document.getElementById('track-link');
        this.stopBtn = document.getElementById('track-stop');

        this._onToggle = () => this.toggleOpen();
        this._onClose = () => this.close();
        this._onSubmit = (e) => { e.preventDefault(); this.startFromInput(); };
        this._onStop = () => this.stop();
        this._onKey = (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
            if ((e.key || '').toLowerCase() === 't' && !e.ctrlKey && !e.metaKey && !e.altKey) this.toggleOpen();
        };
        this.toggle?.addEventListener('click', this._onToggle);
        this.closeBtn?.addEventListener('click', this._onClose);
        this.form?.addEventListener('submit', this._onSubmit);
        this.stopBtn?.addEventListener('click', this._onStop);
        document.addEventListener('keydown', this._onKey);
    }

    /** Start from the splash (sessionStorage) or from #tx=<txid> in the address. */
    startFromEntry() {
        let txid = null;
        try {
            txid = parseTxInput(sessionStorage.getItem(TRACK_SESSION_KEY));
            sessionStorage.removeItem(TRACK_SESSION_KEY);
        } catch (e) { /* storage blocked */ }
        if (!txid) txid = parseTxInput(location.hash);
        if (txid) this.start(txid);
    }

    startFromInput() {
        const txid = parseTxInput(this.input?.value);
        if (!txid) {
            this.setStatus('Please paste a valid TXID (64 characters) or a mempool.space link.', 'error');
            return;
        }
        this.start(txid);
    }

    async start(txid) {
        this.stop(true);
        this.txid = txid;
        this.details = null;
        this.last = null;
        if (this.input) this.input.value = txid;
        try { history.replaceState(null, '', `#tx=${txid}`); } catch (e) { /* ignore */ }
        this.open();
        this.setStatus('Looking up your transaction …', 'info');
        this.stopBtn?.classList.remove('hidden');
        if (this.linkEl) {
            this.linkEl.href = `https://mempool.space/tx/${txid}`;
            this.linkEl.classList.remove('hidden');
        }
        await this.check(true);
        if (this.txid === txid && !(this.last && this.last.state === 'confirmed')) {
            this.pollTimer = setInterval(() => this.check(false), POLL_MS);
            this.pulseTimer = setInterval(() => this.spawnMarker(), PULSE_MS);
        }
    }

    stop(keepPanel = false) {
        clearInterval(this.pollTimer);
        clearInterval(this.pulseTimer);
        this.pollTimer = null;
        this.pulseTimer = null;
        if (!keepPanel) {
            this.txid = null;
            this.last = null;
            this.stopBtn?.classList.add('hidden');
            this.linkEl?.classList.add('hidden');
            this.infoEl && (this.infoEl.textContent = '');
            this.setStatus('Paste a TXID to follow it through the grid.', 'info');
            try { if (/^#tx=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
        }
    }

    /** Called by the WebSocket manager when a new block arrives: check right away. */
    onNewBlock() {
        if (this.txid && this.last?.state !== 'confirmed') this.check(false);
    }

    async check(first) {
        if (this.busy || !this.txid) return;
        this.busy = true;
        const txid = this.txid;
        try {
            const [{ http, body }, tip] = await Promise.all([getTxStatus(txid), getTipHeight()]);
            if (this.txid !== txid) return;
            const state = trackState({ http, status: body, tipHeight: tip });
            const wasPending = this.last?.state === 'pending';
            const firstSeen = !this.last || this.last.state !== state.state;
            this.last = state;
            this.setStatus(trackText(state), state.state);

            if (state.state !== 'unknown' && state.state !== 'error' && !this.details) {
                const detail = await getTx(txid);
                if (this.txid !== txid) return;
                if (detail.http === 200 && detail.body) this.details = detail.body;
            }
            this.renderInfo();

            if (first && (state.state === 'pending' || state.state === 'confirmed')) {
                this.spawnMarker();
                if (state.state === 'pending') this.logbook?.recordTracked(false);
            }
            if (state.state === 'confirmed' && firstSeen) {
                this.stop(true);
                this.celebrate(wasPending);
            }
        } finally {
            this.busy = false;
        }
    }

    spawnMarker() {
        if (!this.transactionManager || !this.txid) return;
        const d = this.details;
        const value = d ? txValueSats({ vout: d.vout }) : 0;
        const vsize = d ? Number(d.weight) / 4 : undefined;
        const fee = d ? Number(d.fee) : undefined;
        this.transactionManager.addTransaction({
            txid: this.txid,
            value,
            feeRate: Number.isFinite(fee) && Number.isFinite(vsize) && vsize > 0 ? Math.round(fee / vsize) : 20,
            fee,
            vsize,
            timestamp: Date.now(),
            tracked: true
        });
    }

    celebrate() {
        this.effects?.onNewBlock();
        this.hud?.showNotification('YOUR PAYMENT IS CONFIRMED', 'achievement');
        this.logbook?.recordTracked(true);
    }

    setStatus(text, kind) {
        if (!this.statusEl) return;
        this.statusEl.textContent = text;
        this.statusEl.dataset.kind = kind || 'info';
    }

    renderInfo() {
        if (!this.infoEl) return;
        const d = this.details;
        if (!d) { this.infoEl.textContent = ''; return; }
        const btc = txValueSats({ vout: d.vout }) / SATS_PER_BTC;
        const vsize = Number(d.weight) / 4;
        const fee = Number(d.fee);
        const parts = [`${btc.toFixed(btc < 1 ? 6 : 2)} BTC`];
        if (Number.isFinite(fee) && Number.isFinite(vsize) && vsize > 0) parts.push(`${(fee / vsize).toFixed(1)} sat/vB`);
        this.infoEl.textContent = parts.join(' · ');
    }

    open() { this.panel?.classList.remove('hidden'); setTimeout(() => this.input?.focus({ preventScroll: true }), 0); }
    close() { this.panel?.classList.add('hidden'); }
    toggleOpen() {
        if (!this.panel) return;
        if (this.panel.classList.contains('hidden')) this.open(); else this.close();
    }

    dispose() {
        this.stop(true);
        this.toggle?.removeEventListener('click', this._onToggle);
        this.closeBtn?.removeEventListener('click', this._onClose);
        this.form?.removeEventListener('submit', this._onSubmit);
        this.stopBtn?.removeEventListener('click', this._onStop);
        document.removeEventListener('keydown', this._onKey);
    }
}
