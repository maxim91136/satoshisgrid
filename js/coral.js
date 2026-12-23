/**
 * SATOSHIS GRID - A coral from a block
 * Every Bitcoin block has a hash, its fingerprint. The digits of the hash are the genes of a coral: its form, its colour
 * and every single branch come from them and from nothing else. The same block grows the same coral for everybody.
 * Pure calculation and a 2D drawing, no Three.js (the reef in the sea is js/reef.js). Rules:
 *   last hex digit         form (fan, antler, bush, candles: 4 digits each)
 *   the digit before that  colour, one of eight
 *   last 32 digits         seed of the random generator for branch angles, lengths and splits
 *   number of payments     size: 0 payments = 0.55, 5,000 or more = 1
 */

export const FORMS = ['fan', 'antler', 'bush', 'candles'];
// [shadow, body, tips]; orange stays with Bitcoin itself
export const COLOURS = [
    ['#5a1238', '#ff5d8f', '#ffd3e0'], ['#35155f', '#a56bff', '#e6d6ff'], ['#0b3f55', '#2fc4ff', '#d2f4ff'], ['#0a4a3c', '#25e0a5', '#d5fff0'],
    ['#57310b', '#ffbf47', '#fff0cc'], ['#5c1c18', '#ff7f66', '#ffe0d6'], ['#4a1050', '#f06bea', '#ffdcfd'], ['#16306b', '#6f93ff', '#dde6ff']
];
// split: children per branch, wide: angle between them, keep: length of the next branch, deep: generations, flat: 1 = round, 0 = a plane, up: pull towards the light
const GROWTH = {
    fan:     { trunks: [1, 1], split: [2, 3], wide: 0.42, keep: 0.82, deep: 5, flat: 0.12, up: 0.05, thick: 0.05 },
    antler:  { trunks: [2, 3], split: [2, 2], wide: 0.62, keep: 0.78, deep: 5, flat: 0.9,  up: 0.12, thick: 0.058 },
    bush:    { trunks: [3, 4], split: [2, 3], wide: 0.7,  keep: 0.68, deep: 4, flat: 1,    up: 0.06, thick: 0.052 },
    candles: { trunks: [2, 3], split: [3, 4], wide: 1.5, keep: 0.72, deep: 2, flat: 1,    up: 0.3,  thick: 0.046 }
};

export const isHash = (h) => /^[0-9a-f]{64}$/.test(String(h));

// sfc32: small, good and the same in every browser
function random(hash) {
    let [a, b, c, d] = [32, 40, 48, 56].map((i) => parseInt(hash.slice(i, i + 8), 16) | 0);
    const next = () => {
        const s = (((a + b) | 0) + d) | 0;
        d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = ((c << 21) | (c >>> 11)) + s | 0;
        return (s >>> 0) / 4294967296;
    };
    for (let i = 0; i < 12; i++) next();
    return next;
}

const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

/**
 * Grow the coral of a block. Returns { form, colours, size, twigs, tips }.
 * twigs: { a, b: [x, y, z] from the foot (0) to the top (1), ra, rb: radius, born: 0..1 when it starts to grow, takes: how long until the next one starts }
 */
export function growCoral(hash, payments = 2500) {
    if (!isHash(hash)) return null;
    const form = FORMS[parseInt(hash[63], 16) >> 2], colours = COLOURS[parseInt(hash[62], 16) >> 1];
    const g = GROWTH[form], r = random(hash);
    const between = ([lo, hi]) => lo + Math.floor(r() * (hi - lo + 1));
    const twigs = [], tips = [];
    const STEPS = 3;

    const branch = (from, dir, length, radius, level) => {
        let p = from, d = dir;
        for (let i = 0; i < STEPS; i++) {
            // every step bends a little, and a little more towards the light
            d = norm([d[0] + (r() - 0.5) * 0.22, d[1] + (r() - 0.5) * 0.12 + g.up, d[2] + (r() - 0.5) * 0.22 * g.flat]);
            const q = p.map((x, k) => x + d[k] * length / STEPS);
            const ra = radius * (1 - i / STEPS * 0.3), rb = radius * (1 - (i + 1) / STEPS * 0.3);
            twigs.push({ a: p, b: q, ra, rb, born: (level + i / STEPS) / (g.deep + 1), takes: 1 / STEPS / (g.deep + 1) });
            p = q;
        }
        if (level >= g.deep || length < 0.03) { tips.push(p); return; }
        const n = between(g.split), turn = r() * Math.PI * 2;
        for (let i = 0; i < n; i++) {
            // spread the children around the parent: in one plane for a fan, all around for the others
            const side = n === 1 ? 0 : i / (n - 1) * 2 - 1, wide = g.wide * (0.7 + r() * 0.6);
            const round = turn + i / n * Math.PI * 2;
            const sx = g.flat < 0.5 ? side * wide : Math.cos(round) * wide, sz = g.flat < 0.5 ? (r() - 0.5) * g.flat : Math.sin(round) * wide * g.flat;
            branch(p, norm([d[0] + sx, d[1] * (1 - wide * 0.15), d[2] + sz]), length * g.keep * (0.75 + r() * 0.45), radius * 0.72, level + 1);
        }
    };
    const n = between(g.trunks), start = r() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
        const a = start + i / n * Math.PI * 2, lean = n > 1 ? 0.55 : 0.06;
        branch([0, 0, 0], norm([Math.cos(a) * lean, 1, Math.sin(a) * lean * g.flat]), 0.3 * (0.85 + r() * 0.3), g.thick, 0);
    }

    // The top of every coral is at 1, so that only the number of payments decides about its size
    const top = Math.max(...twigs.map((t) => t.b[1])), low = Math.min(0, ...twigs.map((t) => t.b[1])), k = 1 / (top - low);
    const fit = (v) => [v[0] * k, (v[1] - low) * k, v[2] * k];
    for (const t of twigs) { t.a = fit(t.a); t.b = fit(t.b); t.ra *= k; t.rb *= k; }
    const size = 0.55 + 0.45 * Math.min(1, Math.max(0, Number(payments) || 0) / 5000);
    return { form, colours, size, twigs, tips: tips.map(fit) };
}

const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
/** The colour of a point of the coral: dark at the foot, light at the top */
export function colourAt(colours, y) { return y < 0.6 ? mix(colours[0], colours[1], 0.25 + y / 0.6 * 0.75) : mix(colours[1], colours[2], (y - 0.6) / 0.4 * 0.45); }

/** Draw it into a 2D canvas, standing in the middle of the box, with room for the glow. */
export function drawCoral(ctx, coral, { x = 0, y = 0, w, h, sizes = false }) {
    const all = coral.twigs.flatMap((t) => [t.b[0]]), left = Math.min(0, ...all), right = Math.max(0, ...all);
    const room = 0.88 * (sizes ? coral.size : 1);
    const s = Math.min(h * room, w * 0.9 / Math.max(0.3, right - left));
    const cx = x + w / 2 - (left + right) / 2 * s, foot = y + h / 2 + s / 2;
    const px = (p) => [cx + p[0] * s, foot - p[1] * s];
    ctx.save();
    ctx.lineCap = 'round';
    // a glowing edge around a darker inside, like the painted plants in the sea
    const back = [...coral.twigs].sort((p, q) => p.b[2] - q.b[2]);
    for (const inside of [false, true]) for (const t of back) {
        const [ax, ay] = px(t.a), [bx, by] = px(t.b), far = Math.min(1, Math.max(0, 0.5 - t.b[2]));
        const wide = (t.ra + t.rb) * s, run = ctx.createLinearGradient(ax, ay, bx, by);
        if (inside && wide < 2) continue;
        [t.a, t.b].forEach((p, i) => {
            const c = mix(colourAt(coral.colours, p[1]), '#04222c', far * 0.45);
            run.addColorStop(i, inside ? mix(c, '#04222c', 0.45) : c);
        });
        ctx.strokeStyle = run;
        ctx.lineWidth = inside ? wide * 0.6 : Math.max(0.8, wide);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
    ctx.fillStyle = coral.colours[2];
    ctx.shadowColor = coral.colours[1]; ctx.shadowBlur = s * 0.05;
    for (const p of coral.tips) { const [tx, ty] = px(p); ctx.beginPath(); ctx.arc(tx, ty, Math.max(0.8, s * 0.009), 0, 6.3); ctx.fill(); }
    ctx.restore();
}
