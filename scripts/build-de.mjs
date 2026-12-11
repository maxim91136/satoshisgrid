// Builds de.html (https://satoshisgrid.com/de) from index.html: the same page, with German title, descriptions and
// preview image, so links shared in German show a German preview. The page itself switches to German on /de
// (js/i18n.js). Run after every change to index.html: `node scripts/build-de.mjs`. `--check` fails if de.html is stale.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EN_DESC = 'The Bitcoin learning game. Dive into the Bitcoin ocean: the fish, sharks and whales that swim through the grid are real payments, and about every ten minutes a new treasure chest (a block) is full. Fly a manta, meet sea animals, play and learn. For children and grown-ups.';
const EN_DESC2 = 'Dive into the Bitcoin ocean. The fish, sharks and whales that swim through the grid are real payments, and about every ten minutes a new treasure chest (a block) is full. Fly a manta, meet sea animals, play and learn. For children and grown-ups.';
const DE_DESC = 'Das Bitcoin-Lernspiel. Tauch ein ins Bitcoin-Meer: Die Fische, Haie und Wale, die durchs Grid ziehen, sind echte Zahlungen, und ungefähr alle zehn Minuten ist eine neue Schatzkiste (ein Block) voll. Flieg einen Manta, lerne Meerestiere kennen, spiel und lerne. Für Kinder und Erwachsene.';
const EN_ALT = 'SatoshisGrid, the Bitcoin ocean: a manta ray, a glowing whale, an octopus, a hammerhead shark, a sea turtle and a jellyfish swim over a neon grid on the sea floor';
const DE_ALT = 'SatoshisGrid, das Bitcoin-Meer: Ein Mantarochen, ein leuchtender Wal, ein Oktopus, ein Hammerhai, eine Meeresschildkröte und eine Qualle schwimmen über einem Neon-Gitter am Meeresboden';

// [English, German, how often it must occur]
const SWAPS = [
    ['<html lang="en">', '<html lang="de">', 1],
    ['SatoshisGrid.com – The Bitcoin Learning Game', 'SatoshisGrid.com – Das Bitcoin-Lernspiel', 3],
    [EN_DESC, DE_DESC, 2],
    [EN_DESC2, DE_DESC, 2],
    ['content="Bitcoin for children, Bitcoin explained, sea animals, learning game, Bitcoin live"', 'content="Bitcoin für Kinder, Bitcoin erklärt, Meerestiere, Lernspiel, Bitcoin live"', 1],
    ['<meta property="og:url" content="https://satoshisgrid.com/">', '<meta property="og:url" content="https://satoshisgrid.com/de">', 1],
    ['<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="de_DE">', 1],
    ['<meta property="og:locale:alternate" content="de_DE">', '<meta property="og:locale:alternate" content="en_US">', 1],
    ['https://satoshisgrid.com/social-card.png?', 'https://satoshisgrid.com/social-card-de.png?', 3],
    [EN_ALT, DE_ALT, 2],
    ['<link rel="canonical" href="https://satoshisgrid.com/">', '<link rel="canonical" href="https://satoshisgrid.com/de">', 1],
    ['"@id":"https://satoshisgrid.com/#app","name":"SatoshisGrid","url":"https://satoshisgrid.com/"', '"@id":"https://satoshisgrid.com/#app","name":"SatoshisGrid","url":"https://satoshisgrid.com/de"', 1],
    ['"inLanguage":"en"', '"inLanguage":"de"', 1],
    ['"audienceType":"Children and adults who want to learn what Bitcoin is"', '"audienceType":"Kinder und Erwachsene, die verstehen wollen, was Bitcoin ist"', 1],
    ['"featureList":["Live Bitcoin ocean: the fish, sharks, whales and other sea animals that swim through the grid are real payments, every treasure chest a real block","CALM: a calm aquarium with an animal book and a growing manta","WILD: play a miner, fill a block, duel the real miner","Every number opens a card that explains it in simple words, read aloud","Follow your own transaction","German and English"]', '"featureList":["Live-Bitcoin-Meer: Die Fische, Haie, Wale und anderen Meerestiere, die durchs Grid ziehen, sind echte Zahlungen, jede Schatzkiste ein echter Block","RUHIG: ein Aquarium mit Tierbuch und wachsendem Manta","WILD: Spiel einen Miner, füll einen Block, tritt gegen den echten Miner an","Jede Zahl öffnet eine Karte, die sie in einfachen Worten erklärt, vorgelesen","Folge deiner eigenen Zahlung","Deutsch und Englisch"]', 1]
];

export function buildDe(html) {
    let out = html;
    for (const [en, de, n] of SWAPS) {
        const count = out.split(en).length - 1;
        if (count !== n) throw new Error(`build-de: expected ${n}x, found ${count}x: ${en.slice(0, 70)}`);
        out = out.split(en).join(de);
    }
    // The note goes after the doctype: anything before it would put browsers in quirks mode
    return out.replace(/^<!DOCTYPE html>\n/i, (d) => d + '<!-- Generated from index.html by scripts/build-de.mjs. Do not edit; edit index.html and run the script. -->\n');
}

const want = buildDe(readFileSync(join(ROOT, 'index.html'), 'utf8'));
const file = join(ROOT, 'de.html');
if (process.argv.includes('--check')) {
    const have = existsSync(file) ? readFileSync(file, 'utf8') : '';
    if (have !== want) { console.error('de.html is out of date: run node scripts/build-de.mjs'); process.exit(1); }
    console.log('de.html: up to date');
} else {
    writeFileSync(file, want);
    console.log('de.html written');
}
