/**
 * SATOSHIS GRID - Result card
 * A picture of the end of a WILD round (1200 x 630), drawn on a plain 2D canvas: no WebGL, no photo, no network.
 * It is what travels with the share button, so a shared result shows its own numbers instead of a generic preview.
 * model: { kicker, sub, record, stats: [{label, value, small}], duel: null | { mineLabel, mineValue, theirLabel,
 *          theirValue, mineRatio, verdict }, footer, site }
 */

export const CARD_W = 1200;
export const CARD_H = 630;

const MONO = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
const SANS = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Shorten text with an ellipsis until it fits maxWidth (measured with the canvas). */
export function fit(ctx, text, maxWidth) {
    let s = String(text);
    if (ctx.measureText(s).width <= maxWidth) return s;
    while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) s = s.slice(0, -1);
    return `${s}…`;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

export function drawResultCard(ctx, model, W = CARD_W, H = CARD_H) {
    // Deep sea, a faint grid and two waves
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#04202c');
    bg.addColorStop(1, '#021018');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(46, 242, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 360); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 360; y <= H; y += 45) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(46, 242, 255, 0.18)';
    ctx.lineWidth = 3;
    for (const [y0, amp] of [[92, 8], [108, 6]]) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 20) {
            const y = y0 + Math.sin(x / 70) * amp;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    const pad = 64;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2ef2ff';
    ctx.font = `700 26px ${MONO}`;
    ctx.fillText(fit(ctx, model.site, 500), pad, 70);
    ctx.textAlign = 'right';
    ctx.fillStyle = model.record ? '#f7931a' : 'rgba(255, 226, 176, 0.85)';
    ctx.font = `700 30px ${MONO}`;
    ctx.fillText(fit(ctx, model.kicker, 560), W - pad, 70);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 226, 176, 0.8)';
    ctx.font = `400 26px ${SANS}`;
    ctx.fillText(fit(ctx, model.sub, W - pad * 2), pad, 150);

    // Three numbers
    const n = model.stats.length || 1;
    const gap = 24;
    const bw = (W - pad * 2 - gap * (n - 1)) / n;
    model.stats.forEach((s, i) => {
        const x = pad + i * (bw + gap), y = 185;
        ctx.fillStyle = 'rgba(247, 147, 26, 0.10)';
        roundRect(ctx, x, y, bw, 150, 18);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 226, 176, 0.7)';
        ctx.font = `600 20px ${MONO}`;
        ctx.fillText(fit(ctx, s.label.toUpperCase(), bw - 40), x + 22, y + 38);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 60px ${MONO}`;
        ctx.fillText(fit(ctx, s.value, bw - 40), x + 22, y + 99);
        ctx.fillStyle = 'rgba(255, 226, 176, 0.7)';
        ctx.font = `400 22px ${SANS}`;
        ctx.fillText(fit(ctx, s.small, bw - 40), x + 22, y + 132);
    });

    // Duel with the real miner: two bars, the real miner's is the full length
    if (model.duel) {
        const d = model.duel;
        const x0 = pad, barX = pad + 330, barW = W - pad * 2 - 330 - 240;
        const rows = [[d.mineLabel, d.mineValue, Math.min(1, Math.max(0.02, d.mineRatio)), '#2ef2ff', 392], [d.theirLabel, d.theirValue, 1, '#f7931a', 440]];
        for (const [label, value, ratio, color, y] of rows) {
            ctx.fillStyle = '#e8f6f8';
            ctx.font = `600 24px ${MONO}`;
            ctx.fillText(fit(ctx, label, 300), x0, y + 22);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            roundRect(ctx, barX, y, barW, 30, 15);
            ctx.fill();
            ctx.fillStyle = color;
            roundRect(ctx, barX, y, Math.max(30, barW * ratio), 30, 15);
            ctx.fill();
            ctx.fillStyle = '#e8f6f8';
            ctx.textAlign = 'right';
            ctx.fillText(fit(ctx, value, 220), W - pad, y + 24);
            ctx.textAlign = 'left';
        }
        ctx.fillStyle = '#ffd166';
        ctx.font = `700 30px ${SANS}`;
        ctx.fillText(fit(ctx, d.verdict, W - pad * 2), pad, 520);
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = `400 24px ${SANS}`;
    ctx.fillText(fit(ctx, model.footer, W - pad * 2), pad, 590);
}

/** The card as a PNG file (Blob), or null where there is no canvas. */
export async function resultCardBlob(model) {
    if (typeof document === 'undefined') return null;
    try { await document.fonts?.ready; } catch (e) { /* fonts not needed */ }
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    drawResultCard(ctx, model);
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}
