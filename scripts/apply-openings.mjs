// Writes the new card openings (voice-scripts/openings-2026-12.json, approved by the copy desk in letter #238)
// into js/storybook.js. Run it together with the new recordings, never before: text and voice must match.
// Usage: node scripts/apply-openings.mjs   (prints what it changed; running it twice changes nothing)
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../js/storybook.js', import.meta.url);
const openings = JSON.parse(readFileSync(new URL('../voice-scripts/openings-2026-12.json', import.meta.url), 'utf8'));
let src = readFileSync(file, 'utf8');
let changed = 0;
for (const [id, texts] of Object.entries(openings)) {
    for (const lang of ['de', 'en']) {
        const re = new RegExp(`("${id}": \\{ img: "[^"]*",\\n(?:\\s+de: \\{.*\\},\\n)?\\s+${lang}: )(\\{.*?\\})((?: \\})?,?\\n)`);
        const m = src.match(re);
        if (!m) throw new Error(`card not found: ${id} (${lang})`);
        const entry = JSON.parse(m[2]);
        if (entry.story === texts[lang]) continue;
        entry.story = texts[lang];
        // Same style as the rest of the file: {"key": "value", ...}
        const text = '{' + Object.entries(entry).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ') + '}';
        src = src.replace(m[0], m[1] + text + m[3]);
        changed++;
    }
}
writeFileSync(file, src);
console.log(`apply-openings: ${changed} card texts changed`);
