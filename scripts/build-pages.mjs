// Builds the guide for parents and teachers: parents.html (English) and eltern.html (German), static, no scripts.
// Run after editing the texts below: `node scripts/build-pages.mjs`. `--check` fails if the files are stale.
// Every statement here must also stand in the README or in the code (CALM/WILD, animal cards, data sources).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const PAGES = {
    en: {
        file: 'parents.html', path: '/parents', other: '/eltern', otherLabel: 'Deutsch', home: '/',
        title: 'Bitcoin for children: a guide for parents and teachers – SatoshisGrid.com',
        desc: 'How to show children what Bitcoin is: a calm sea of real payments, animal cards read aloud, and a game for older children. A short guide with answers to common questions.',
        back: '← Back to the ocean', h1: 'Bitcoin for children: a guide for parents and teachers',
        lead: 'SatoshisGrid.com is a free Bitcoin learning game that runs in the browser. It looks like an aquarium. The fish, sharks, whales and other sea animals that swim through the grid are real Bitcoin payments, so what children see is what is really happening, right now.',
        cta: 'Dive in',
        sections: [
            { h: 'Two rides, for different ages', items: [
                '<b>CALM</b> is a peaceful aquarium. There is nothing to read and nothing to lose. A finger steers the manta ray, a tap on an animal opens its card with a picture, a short story and how big it is, and a storyteller reads it aloud (German and English). Every animal that is found goes into the animal book, and the manta grows as it eats fish.',
                '<b>WILD</b> is for older children and grown-ups, and a small maths question stands in front of it. The player is a miner: gather payments as fish, fill a block of limited size, keep the best fees and dodge the big animals. When the real block arrives, the round ends with a duel against the real miner of that block.'
            ] },
            { h: 'What children can pick up', items: [
                'A payment is a fish, and a big payment is a big animal: little fish below 0.1 BTC, a whale for the biggest ones.',
                'The glowing cube is a treasure chest called a block. It fills up about every ten minutes and is then locked. The blocks hang together like a chain.',
                'Payments wait in a waiting room (the mempool) before they get into a block. Jellyfish show how full it is.',
                'In WILD: a block has limited space, so the payments with the better fee per vB get in first. That is how real miners choose.'
            ] },
            { h: 'Ideas for talking about it', items: [
                'Ask: which is the biggest animal you can find, and what does that say about its payment?',
                'Watch for one block together: how long does the treasure chest take to fill? Nobody knows exactly when the next block comes.',
                'In a class, show the aquarium on a big screen. Aquarium mode (on the start page, under "More") runs full screen and hides the buttons.',
                'Without a computer: <a href="/worksheet">four worksheets to print</a>, with answers and a ready-made lesson of 45 minutes. Match shadows, roll dice until a block is found, pack a block, grow a coral from a fingerprint.'
            ] }
        ],
        faqH: 'Questions and answers',
        faq: [
            ['What is SatoshisGrid.com?', 'A Bitcoin learning game in the browser: a live ocean, aquarium, picture book and game for children and grown-ups. The fish, sharks, whales and other sea animals that swim through the grid are real Bitcoin payments.'],
            ['Is there anything to buy or sign up for?', 'No. It runs in the browser on phones and computers. What a child collects (animal book, manta, best score) stays in that browser.'],
            ['Is there advertising or tracking?', 'No, and there never will be. No ads, no tracking, no cookies, no sign-up. The page only loads the public Bitcoin data (mempool.space, fallback mempool.emzy.de) and the price (Binance, fallback CoinGecko).'],
            ['Can a child lose or spend money here?', 'No. SatoshisGrid.com is not a wallet and cannot send or hold money. It only shows public Bitcoin data.'],
            ['Are the numbers real?', 'Yes. Payments, blocks and fees come live from the public service mempool.space (fallback: mempool.emzy.de), the price from Binance (fallback CoinGecko). Without a connection the page shows no invented numbers: the last real values stay, dimmed, with a notice.'],
            ['Is it investment advice?', 'No. It is a place to look, play and learn.'],
            ['What does it need?', 'A current browser with WebGL on a phone or computer. Music and the storyteller can be switched off.']
        ],
        foot: 'A project by Dreier Labs. Open source (MIT).',
        links: [['Legal notice', 'https://dreierlabs.com/impressum.html'], ['Privacy', 'https://dreierlabs.com/datenschutz.html'], ['Source on GitHub', 'https://github.com/maxim91136/satoshisgrid']]
    },
    de: {
        file: 'eltern.html', path: '/eltern', other: '/parents', otherLabel: 'English', home: '/de',
        title: 'Bitcoin für Kinder erklärt: ein Leitfaden für Eltern und Lehrkräfte – SatoshisGrid.com',
        desc: 'So zeigst du Kindern, was Bitcoin ist: ein ruhiges Meer aus echten Zahlungen, Tierkarten zum Vorlesen und ein Spiel für ältere Kinder. Ein kurzer Leitfaden mit Antworten auf häufige Fragen.',
        back: '← Zurück ins Meer', h1: 'Bitcoin für Kinder erklärt: ein Leitfaden für Eltern und Lehrkräfte',
        lead: 'SatoshisGrid.com ist ein kostenloses Bitcoin-Lernspiel im Browser. Es sieht aus wie ein Aquarium. Die Fische, Haie, Wale und anderen Meerestiere, die durchs Grid ziehen, sind echte Bitcoin-Zahlungen. Was Kinder sehen, passiert also wirklich, genau jetzt.',
        cta: 'Eintauchen',
        sections: [
            { h: 'Zwei Fahrten für verschiedene Alter', items: [
                '<b>RUHIG</b> ist ein Aquarium zum Staunen. Nichts muss gelesen werden, nichts kann verloren gehen. Ein Finger steuert den Manta, ein Tipp auf ein Tier öffnet seine Karte mit Bild, kurzer Geschichte und Größe, und ein Erzähler liest sie vor (Deutsch und Englisch). Jedes gefundene Tier kommt ins Tierbuch, und der Manta wächst, wenn er Fische frisst.',
                '<b>WILD</b> ist für ältere Kinder und Erwachsene, davor steht eine kleine Rechenaufgabe. Wer spielt, ist ein Miner: Zahlungen als Fische einsammeln, einen Block von begrenzter Größe füllen, die besten Gebühren behalten und den großen Tieren ausweichen. Kommt der echte Block, endet die Runde mit einem Duell gegen den echten Miner dieses Blocks.'
            ] },
            { h: 'Was Kinder mitnehmen können', items: [
                'Eine Zahlung ist ein Fisch, eine große Zahlung ein großes Tier: kleine Fische unter 0,1 BTC, bei den größten ein Wal.',
                'Der leuchtende Würfel ist eine Schatzkiste, ein Block. Er füllt sich ungefähr alle zehn Minuten und wird dann verschlossen. Die Blöcke hängen wie eine Kette zusammen.',
                'Zahlungen warten in einem Wartezimmer (Mempool), bevor sie in einen Block kommen. Die Quallen zeigen, wie voll es ist.',
                'In WILD: Ein Block hat nur begrenzt Platz, deshalb kommen zuerst die Zahlungen mit der besseren Gebühr pro vB hinein. So wählen auch echte Miner aus.'
            ] },
            { h: 'Ideen fürs Gespräch', items: [
                'Frag: Welches ist das größte Tier, das du findest, und was sagt das über seine Zahlung?',
                'Schaut zusammen auf einen Block: Wie lange braucht die Schatzkiste, bis sie voll ist? Niemand weiß genau, wann der nächste Block kommt.',
                'In der Klasse: das Aquarium auf einem großen Bildschirm zeigen. Der Aquarium-Modus (auf der Startseite unter „Mehr“) läuft im Vollbild und blendet die Knöpfe aus.',
                'Ohne Computer: <a href="/arbeitsblatt">vier Arbeitsblätter zum Ausdrucken</a>, mit Lösungen und einer fertigen Stunde von 45 Minuten. Schatten zuordnen, würfeln, bis ein Block gefunden ist, einen Block packen, eine Koralle aus einem Fingerabdruck wachsen lassen.'
            ] }
        ],
        faqH: 'Fragen und Antworten',
        faq: [
            ['Was ist SatoshisGrid.com?', 'Ein Bitcoin-Lernspiel im Browser: ein lebendiges Meer, Aquarium, Bilderbuch und Spiel für Kinder und Erwachsene. Die Fische, Haie, Wale und anderen Meerestiere, die durchs Grid ziehen, sind echte Bitcoin-Zahlungen.'],
            ['Muss man etwas kaufen oder sich anmelden?', 'Nein. Es läuft im Browser auf Handy und Computer. Was ein Kind sammelt (Tierbuch, Manta, Bestwert), bleibt in diesem Browser.'],
            ['Gibt es Werbung oder Tracking?', 'Nein, und das wird auch nie so sein. Keine Werbung, kein Tracking, keine Cookies, keine Anmeldung. Die Seite lädt nur die öffentlichen Bitcoin-Daten (mempool.space, Ersatz mempool.emzy.de) und den Preis (Binance, Ersatz CoinGecko).'],
            ['Kann ein Kind hier Geld verlieren oder ausgeben?', 'Nein. SatoshisGrid.com ist keine Wallet und kann kein Geld senden oder halten. Es zeigt nur öffentliche Bitcoin-Daten.'],
            ['Sind die Zahlen echt?', 'Ja. Zahlungen, Blöcke und Gebühren kommen live vom öffentlichen Dienst mempool.space (Ersatz: mempool.emzy.de), der Preis von Binance (Ersatz CoinGecko). Ohne Verbindung zeigt die Seite keine erfundenen Zahlen: Die letzten echten Werte bleiben stehen, abgedunkelt, mit Hinweis.'],
            ['Ist das eine Anlageberatung?', 'Nein. Es ist ein Ort zum Schauen, Spielen und Lernen.'],
            ['Was braucht man dafür?', 'Einen aktuellen Browser mit WebGL auf Handy oder Computer. Musik und Erzähler lassen sich ausschalten.']
        ],
        foot: 'Ein Projekt von Dreier Labs. Quelloffen (MIT).',
        links: [['Impressum', 'https://dreierlabs.com/impressum.html'], ['Datenschutz', 'https://dreierlabs.com/datenschutz.html'], ['Quellcode auf GitHub', 'https://github.com/maxim91136/satoshisgrid']]
    }
};

export function renderPage(l) {
    const p = PAGES[l];
    const url = `https://satoshisgrid.com${p.path}`;
    const ld = {
        '@context': 'https://schema.org',
        '@graph': [
            { '@type': 'WebPage', '@id': `${url}#page`, name: p.h1, url, inLanguage: l, description: p.desc, isPartOf: { '@id': 'https://satoshisgrid.com/#site' }, about: { '@id': 'https://satoshisgrid.com/#app' }, publisher: { '@id': 'https://dreierlabs.com/#steve' } },
            { '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
        ]
    };
    const sections = p.sections.map((s) => `            <section>
                <h2>${esc(s.h)}</h2>
                <ul>
${s.items.map((i) => `                    <li>${i}</li>`).join('\n')}
                </ul>
            </section>`).join('\n');
    const faq = p.faq.map(([q, a]) => `                <dt>${esc(q)}</dt>\n                <dd>${esc(a)}</dd>`).join('\n');
    const other = PAGES[l === 'en' ? 'de' : 'en'];
    return `<!DOCTYPE html>
<html lang="${l}">
<head>
    <meta charset="UTF-8">
    <!-- Generated by scripts/build-pages.mjs. Do not edit; edit the script and run it. -->
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#021018">
    <title>${esc(p.title)}</title>
    <meta name="description" content="${esc(p.desc)}">
    <meta property="og:title" content="${esc(p.title)}">
    <meta property="og:description" content="${esc(p.desc)}">
    <meta property="og:type" content="article">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="https://satoshisgrid.com/${l === 'de' ? 'social-card-de.png' : 'social-card.png'}?v=5">
    <link rel="canonical" href="${url}">
    <link rel="alternate" hreflang="${l}" href="${url}">
    <link rel="alternate" hreflang="${l === 'en' ? 'de' : 'en'}" href="https://satoshisgrid.com${p.other}">
    <link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
    <link rel="stylesheet" href="/fonts/fonts.css">
    <link rel="stylesheet" href="/css/page.css">
    <script type="application/ld+json">
    ${JSON.stringify(ld)}
    </script>
</head>
<body>
    <main class="page">
        <p class="page-top"><a href="${p.home}">${esc(p.back)}</a> <a class="page-lang" href="${p.other}" hreflang="${l === 'en' ? 'de' : 'en'}" lang="${l === 'en' ? 'de' : 'en'}">${esc(p.otherLabel)}</a></p>
        <h1>${esc(p.h1)}</h1>
        <p class="page-lead">${esc(p.lead)}</p>
        <p><a class="page-cta" href="${p.home}">${esc(p.cta)}</a></p>
${sections}
        <section>
            <h2>${esc(p.faqH)}</h2>
            <dl class="page-faq">
${faq}
            </dl>
        </section>
        <footer class="page-foot">
            <p>${esc(p.foot)} ${p.links.map(([n, h]) => `<a href="${h}" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>
        </footer>
    </main>
</body>
</html>
`;
}

function main() {
    const check = process.argv.includes('--check');
    let stale = false;
    for (const l of Object.keys(PAGES)) {
        const path = join(ROOT, PAGES[l].file), out = renderPage(l);
        const same = existsSync(path) && readFileSync(path, 'utf8') === out;
        if (check) { if (!same) { console.error(`${PAGES[l].file} is stale. Run: node scripts/build-pages.mjs`); stale = true; } }
        else if (!same) { writeFileSync(path, out); console.log(`${PAGES[l].file} written`); }
    }
    if (check) { if (stale) process.exit(1); console.log('pages: up to date'); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
