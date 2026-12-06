/**
 * SATOSHIS GRID - Bitcoin clock
 * The ocean moves in Bitcoin's rhythm: about one block every 10 minutes. Everything that "breathes"
 * reads from here: the time since the last block and a slow breath (one per minute, ten per block).
 */

import { blockProgress, breath } from './logic.js';

let lastBlockAt = null; // ms

/** Set the time of the last block (seconds, as in the block header). Ignores older or invalid values. */
export function setLastBlock(timestampSec) {
    const ms = Number(timestampSec) * 1000;
    if (!Number.isFinite(ms) || ms <= 0) return;
    if (lastBlockAt === null || ms > lastBlockAt) lastBlockAt = Math.min(ms, Date.now());
}

/** A block just arrived live (no timestamp needed). */
export function blockNow() { lastBlockAt = Date.now(); }

export function lastBlockTime() { return lastBlockAt; }

/** 0 right after a block, 1 after ten minutes, a bit more when the block is late. */
export function progress(now = Date.now()) { return blockProgress(lastBlockAt, now); }

/** Slow breath 0..1, one per minute. */
export function breathe(now = Date.now()) { return breath(now); }
