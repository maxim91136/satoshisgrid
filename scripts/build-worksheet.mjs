// Builds the worksheet for school and home: worksheet.html (English) and arbeitsblatt.html (German), four pages to print
// plus one page of answers. Run after editing: `node scripts/build-worksheet.mjs`. `--check` fails if the files are stale.
// Facts come from the animal cards (js/storybook.js), the payment ranges (js/logic.js) and, for the coral, the hash of block 0.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GENESIS = '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f';

// Page 3: name, boxes it needs, tip in sats. The block has ten boxes.
export const SPACE = 10;
export const PAYMENTS = [['A', 5, 15], ['B', 1, 6], ['C', 3, 3], ['D', 2, 10], ['E', 4, 14], ['F', 2, 4], ['G', 3, 12]];

/** The best filling, found by trying everything (the answer page never relies on a rule of thumb). */
export function bestFilling() {
    let best = { fee: 0, names: [] };
    for (let m = 0; m < 1 << PAYMENTS.length; m++) {
        const pick = PAYMENTS.filter((_, i) => m & (1 << i));
        const space = pick.reduce((s, p) => s + p[1], 0), fee = pick.reduce((s, p) => s + p[2], 0);
        if (space <= SPACE && fee > best.fee) best = { fee, space, names: pick.map((p) => p[0]) };
    }
    return best;
}

/** Page 4: the digits of the hash without letters and leading zeros; odd = one twig, even = two, row by row from the left. */
export const DIGITS = GENESIS.replace(/^0+/, '').replace(/\D/g, '').split('').map(Number);
export function coralRows(levels = 6, digits = DIGITS) {
    const rows = [];
    let ends = 1, at = 0;
    for (let l = 0; l < levels; l++) { const row = digits.slice(at, at + ends); at += ends; rows.push(row); ends = row.reduce((s, d) => s + (d % 2 ? 1 : 2), 0); }
    return { rows, ends };
}

const T = {
    en: {
        file: 'worksheet.html', path: '/worksheet', other: '/arbeitsblatt', otherLabel: 'Deutsch', back: ['/parents', '← Guide for parents and teachers'],
        title: 'Bitcoin worksheet for children, to print – SatoshisGrid.com',
        desc: 'Four worksheets about sea animals and Bitcoin with answers: match shadows, roll dice until a block is found, pack a block, grow a coral from a fingerprint. No computer needed.',
        h1: 'Worksheets to print', lead: 'Four sheets that work without a computer, one page of answers and a ready-made lesson for teachers. Each sheet stands on its own: print the one that fits.', print: 'Print', name: 'Name', age: 'from about age',
        shadow: { h: 'Who is casting this shadow?', age: 5, p: 'Six animals, six shadows. Draw a line from every shadow to its sentence.', riddles: { octopus: 'I have eight arms and no bones.', narwhal: 'My long horn is really a tooth.', seahorse: 'With us, the dad has the babies.', crab: 'I walk sideways.', whaleshark: 'I am the biggest fish in the world.', starfish: 'I have five arms and no brain.' },
            order: 'In the Bitcoin ocean a fish stands for a payment. The more Bitcoin somebody sends, the bigger the animal. Write 1 next to the smallest payment, 2 next to the middle one and 3 next to the biggest.' },
        dice: { h: 'The block comes when it comes', age: 8, p: 'Computers all over the world guess a number. Whoever finds the right one may lock the block. You can guess along with a die: one throw stands for 100 seconds, and a six means: found!',
            steps: ['Throw the die until you get a six. Make a mark for every throw, also for the six.', 'Write down the number of throws. That was block 1. Do the same for all ten blocks.', 'Add up all the throws and divide by 10.'], block: 'Block', marks: 'Marks', throws: 'Throws', sum: 'All throws together', mean: 'Divided by 10',
            ask: ['What was your shortest wait, and what was your longest?', 'You have thrown five times without a six. Is a six more likely on the next throw? Why, or why not?', 'Put the results of the whole class together. Which number does the average come close to?'] },
        pack: { h: 'Pack the block', age: 10, p: 'You are a miner. Your block has room for ten boxes. Seven payments are waiting, and each of them brings a tip. Not all of them fit. Cut out the strips and find the filling with the most tips.', yours: 'Your block', tip: 'tip', payments: 'Payments', cut: 'cut out here',
            ask: ['How many sats did you collect?', 'Payment A brings the biggest tip. Is it in your block? Why, or why not?', 'Find a rule for choosing quickly.'] },
        coral: { h: 'Grow a coral from a fingerprint', age: 8, p: 'Every block has a fingerprint of digits and letters. These digits come from the very first Bitcoin block, from January 2009. Draw a coral with them:',
            rules: ['Start at the top of the stem and take the first digit.', '<b>Odd</b> (1, 3, 5, 7, 9): one twig grows on.', '<b>Even</b> (0, 2, 4, 6, 8): the twig splits into two.', 'One row after the other, always from left to right. Every tip takes the next digit.'], row: 'Row',
            ask: ['Compare with your neighbour: do your corals have the same number of twigs?', 'Turn the first digit, the 1, into a 2 and draw the first three rows again. What is different?'] },
        answers: { h: 'Answers for grown-ups', shadow: 'Shadows from top to bottom', order: 'From small to big: little fish (1), dolphin (2), humpback whale (3). In the sea a little fish stands for less than 0.1 Bitcoin, the dolphin for 0.3 to 0.4 and the humpback whale for 10 to 50.',
            dice: ['On average it takes six throws, which is ten minutes. A single result is often far away from that: one time in six the six comes at once, and about one time in six it takes more than ten throws.', 'No. The die does not remember. That is why nobody can say when the next block comes, no matter how long everybody has been waiting.', 'With ten blocks the average may still be quite different. The more blocks are added up, the closer it gets to six.', 'What is different in reality: the computers guess an enormous number of times per second. Bitcoin adjusts the difficulty about every two weeks so that it stays at about ten minutes.'],
            pack: (n, f) => `The best filling is ${n} with ${f} sats, and all ten boxes are full. Payment A has the biggest tip but needs five boxes: that is only 3 sats per box. The rule: first take the payments with the most tip <b>per box</b>. Real miners sort in the same way, by fee per vB. If the best ones do not fit exactly, it takes some trying.`,
            coral: (n, k, a, b) => `The coral uses ${k} digits and has ${n} tips at the end. The angles may differ, the number of twigs in every row does not. That is the idea of a fingerprint: the same digits always give the same result. With a 2 at the beginning the coral splits at once, and every following digit lands on a different twig: after three rows there are ${b} tips instead of ${a}. Real blocks go even further: change a single letter in the block and the whole fingerprint is a different one.`, coralNote: 'In the sea on SatoshisGrid.com a coral grows like this for every real block.' },
        lesson: { h: 'A ready-made lesson: waiting for the block', facts: [['Age', 'from about 8 years'], ['Time', '45 minutes'], ['You need', 'sheet 2 for every child, one die for two children, one device with a projector'], ['Goal', 'The children find out for themselves what chance and average mean: nobody knows when the next block comes, and yet it is about ten minutes on average.']],
            before: 'Before the lesson', beforeSteps: ['Open SatoshisGrid.com once on the school device, tap CALM and DIVE IN. If fish swim by and the block number is there, everything works.', 'If a line says that the live connection does not get through, the school network blocks it. The block number and the corals still come, only the fish of new payments are missing. Without internet the lesson works with sheet 2 alone.', 'The button with the four corners shows the sea on the whole screen.'],
            plan: 'The lesson', steps: [['5 min', 'Look', 'The sea is on the wall. What do you see? Collect answers. Then: the fish that swim by are real payments that somebody is sending right now. Some animals simply live here; their card says so. About every ten minutes a block takes many payments with it.'],
                ['5 min', 'Guess', 'Open the animal book, “When does the next block come?”. Look at the bars: how long did the last blocks take? The children raise their hands for one of the three answers, then tap the most frequent one.'],
                ['20 min', 'Roll dice', 'Sheet 2 in pairs. The sea goes on running. If a block comes, everybody stops for a moment: how long did it take, who guessed right?'],
                ['10 min', 'Compare', 'Write all averages on the board and work out the average of the class. It is mostly close to six throws, that is ten minutes, although many single blocks were far away from it.'],
                ['5 min', 'Talk', 'You have waited for a long time: is the block coming soon now? No. The die remembers nothing, and neither do the computers.']],
            good: 'Good to know', goodItems: ['In 45 minutes at least one block comes almost always (about 99 times out of 100). If none comes, that is the best example of chance.', 'For younger children: sheet 1 and tapping animals in the sea. For faster ones: sheet 3.', 'The lesson needs no prices, and nobody has to buy, install or sign up for anything.'] },
        animals: { octopus: 'octopus', narwhal: 'narwhal', seahorse: 'seahorse', crab: 'crab', whaleshark: 'whale shark', starfish: 'starfish' }
    },
    de: {
        file: 'arbeitsblatt.html', path: '/arbeitsblatt', other: '/worksheet', otherLabel: 'English', back: ['/eltern', '← Leitfaden für Eltern und Lehrkräfte'],
        title: 'Bitcoin-Arbeitsblatt für Kinder zum Ausdrucken – SatoshisGrid.com',
        desc: 'Vier Arbeitsblätter zu Meerestieren und Bitcoin mit Lösungen: Schatten zuordnen, würfeln, bis ein Block gefunden ist, einen Block packen, eine Koralle aus einem Fingerabdruck wachsen lassen. Ohne Computer.',
        h1: 'Arbeitsblätter zum Ausdrucken', lead: 'Vier Blätter, die ohne Computer funktionieren, eine Seite mit Lösungen und eine fertige Stunde für Lehrkräfte. Jedes Blatt steht für sich: Druck einfach das aus, das passt.', print: 'Drucken', name: 'Name', age: 'ab etwa',
        shadow: { h: 'Wer wirft diesen Schatten?', age: '5 Jahren', p: 'Sechs Tiere, sechs Schatten. Verbinde jeden Schatten mit seinem Satz.', riddles: { octopus: 'Ich habe acht Arme und keinen Knochen.', narwhal: 'Mein langes Horn ist in Wahrheit ein Zahn.', seahorse: 'Bei uns bekommt der Papa die Babys.', crab: 'Ich laufe seitwärts.', whaleshark: 'Ich bin der größte Fisch der Welt.', starfish: 'Ich habe fünf Arme und kein Gehirn.' },
            order: 'Im Bitcoin-Meer steht ein Fisch für eine Zahlung. Je mehr Bitcoin jemand verschickt, desto größer ist das Tier. Schreib eine 1 an die kleinste Zahlung, eine 2 an die mittlere und eine 3 an die größte.' },
        dice: { h: 'Der Block kommt, wann er will', age: '8 Jahren', p: 'Computer auf der ganzen Welt raten eine Zahl. Wer die richtige findet, darf den Block verschließen. Mit einem Würfel kannst du mitraten: Ein Wurf steht für 100 Sekunden, und eine Sechs heißt: gefunden!',
            steps: ['Würfle, bis eine Sechs kommt. Mach für jeden Wurf einen Strich, auch für die Sechs.', 'Schreib die Zahl der Würfe auf. Das war Block 1. Mach das für alle zehn Blöcke.', 'Zähl alle Würfe zusammen und teile durch 10.'], block: 'Block', marks: 'Striche', throws: 'Würfe', sum: 'Alle Würfe zusammen', mean: 'Geteilt durch 10',
            ask: ['Wie lang war dein kürzestes Warten, wie lang dein längstes?', 'Du hast fünfmal ohne Sechs gewürfelt. Kommt die Sechs beim nächsten Wurf eher? Warum oder warum nicht?', 'Legt die Ergebnisse der ganzen Klasse zusammen. Welcher Zahl kommt der Durchschnitt nahe?'] },
        pack: { h: 'Pack den Block', age: '10 Jahren', p: 'Du bist ein Miner. In deinen Block passen zehn Kästchen. Sieben Zahlungen warten, und jede bringt ein Trinkgeld mit. Alle passen nicht hinein. Schneide die Streifen aus und finde die Füllung mit dem meisten Trinkgeld.', yours: 'Dein Block', tip: 'Trinkgeld', payments: 'Zahlungen', cut: 'hier ausschneiden',
            ask: ['Wie viele Sats hast du gesammelt?', 'Zahlung A bringt das größte Trinkgeld. Ist sie in deinem Block? Warum oder warum nicht?', 'Finde eine Regel, mit der du schnell auswählen kannst.'] },
        coral: { h: 'Eine Koralle aus einem Fingerabdruck', age: '8 Jahren', p: 'Jeder Block hat einen Fingerabdruck aus Ziffern und Buchstaben. Diese Ziffern stammen vom allerersten Bitcoin-Block, vom Januar 2009. Zeichne damit eine Koralle:',
            rules: ['Fang oben am Stamm an und nimm die erste Ziffer.', '<b>Ungerade</b> (1, 3, 5, 7, 9): Ein Ast wächst weiter.', '<b>Gerade</b> (0, 2, 4, 6, 8): Der Ast teilt sich in zwei.', 'Reihe für Reihe, immer von links nach rechts. Jede Spitze bekommt die nächste Ziffer.'], row: 'Reihe',
            ask: ['Vergleiche mit deinem Nachbarkind: Haben eure Korallen gleich viele Äste?', 'Mach aus der ersten Ziffer, der 1, eine 2 und zeichne die ersten drei Reihen noch einmal. Was ist anders?'] },
        answers: { h: 'Lösungen für Erwachsene', shadow: 'Die Schatten von oben nach unten', order: 'Von klein nach groß: kleiner Fisch (1), Delfin (2), Buckelwal (3). Im Meer steht der kleine Fisch für weniger als 0,1 Bitcoin, der Delfin für 0,3 bis 0,4 und der Buckelwal für 10 bis 50.',
            dice: ['Im Durchschnitt sind es sechs Würfe, also zehn Minuten. Ein einzelnes Ergebnis liegt oft weit daneben: In einem von sechs Fällen kommt die Sechs sofort, und etwa in einem von sechs Fällen dauert es länger als zehn Würfe.', 'Nein. Der Würfel merkt sich nichts. Darum kann niemand sagen, wann der nächste Block kommt, egal wie lange schon alle warten.', 'Bei zehn Blöcken kann der Durchschnitt noch deutlich abweichen. Je mehr Blöcke zusammenkommen, desto näher liegt er bei sechs.', 'Was in Wirklichkeit anders ist: Die Computer raten unvorstellbar oft pro Sekunde. Etwa alle zwei Wochen passt Bitcoin die Schwierigkeit an, damit es bei ungefähr zehn Minuten bleibt.'],
            pack: (n, f) => `Die beste Füllung ist ${n} mit ${f} Sats, und alle zehn Kästchen sind voll. Zahlung A hat das größte Trinkgeld, braucht aber fünf Kästchen: Das sind nur 3 Sats pro Kästchen. Die Regel: Zuerst kommen die Zahlungen mit dem meisten Trinkgeld <b>pro Kästchen</b>. Echte Miner sortieren genauso, nach Gebühr pro vB. Wenn die besten nicht genau hineinpassen, muss man ein bisschen probieren.`,
            coral: (n, k, a, b) => `Die Koralle verbraucht ${k} Ziffern und hat am Ende ${n} Spitzen. Die Winkel dürfen verschieden sein, die Zahl der Äste in jeder Reihe nicht. Das ist die Idee eines Fingerabdrucks: Dieselben Ziffern ergeben immer dasselbe. Mit der 2 am Anfang teilt sich die Koralle sofort, und jede folgende Ziffer landet auf einem anderen Ast: Nach drei Reihen sind es ${b} statt ${a} Spitzen. Bei echten Blöcken geht das noch weiter: Ändert jemand nur einen Buchstaben im Block, ist der ganze Fingerabdruck ein anderer.`, coralNote: 'Im Meer auf SatoshisGrid.com wächst so zu jedem echten Block eine Koralle.' },
        lesson: { h: 'Eine fertige Stunde: Warten auf den Block', facts: [['Alter', 'ab etwa 8 Jahren'], ['Zeit', '45 Minuten'], ['Material', 'Blatt 2 für jedes Kind, ein Würfel für zwei Kinder, ein Gerät mit Beamer'], ['Ziel', 'Die Kinder finden selbst heraus, was Zufall und Durchschnitt bedeuten: Niemand weiß, wann der nächste Block kommt, und trotzdem sind es im Mittel ungefähr zehn Minuten.']],
            before: 'Vor der Stunde', beforeSteps: ['SatoshisGrid.com einmal auf dem Schulgerät öffnen, RUHIG und EINTAUCHEN antippen. Schwimmen Fische vorbei und steht oben die Blocknummer, ist alles bereit.', 'Steht dort, dass die Live-Verbindung nicht durchkommt, sperrt das Schulnetz sie. Blocknummer und Korallen kommen trotzdem, nur die Fische der neuen Zahlungen fehlen. Ganz ohne Internet geht die Stunde allein mit Blatt 2.', 'Der Knopf mit den vier Ecken zeigt das Meer auf dem ganzen Bildschirm.'],
            plan: 'Der Ablauf', steps: [['5 Min.', 'Schauen', 'Das Meer ist an der Wand. Was seht ihr? Antworten sammeln. Dann: Die Fische, die vorbeiziehen, sind echte Zahlungen, die gerade jemand verschickt. Manche Tiere wohnen einfach hier, das steht auf ihrer Karte. Ungefähr alle zehn Minuten nimmt ein Block viele Zahlungen mit.'],
                ['5 Min.', 'Schätzen', 'Das Tierbuch öffnen, „Wann kommt der nächste Block?“. Die Balken ansehen: Wie lange dauerten die letzten Blöcke? Die Kinder melden sich für eine der drei Antworten, die häufigste wird angetippt.'],
                ['20 Min.', 'Würfeln', 'Blatt 2 zu zweit. Das Meer läuft weiter. Kommt ein Block, halten alle kurz an: Wie lange hat es gedauert, wer lag richtig?'],
                ['10 Min.', 'Vergleichen', 'Alle Durchschnitte an die Tafel schreiben und den Durchschnitt der Klasse ausrechnen. Er liegt meistens nahe bei sechs Würfen, also zehn Minuten, obwohl viele einzelne Blöcke weit daneben lagen.'],
                ['5 Min.', 'Sprechen', 'Ihr wartet schon lange: Kommt der Block jetzt bald? Nein. Der Würfel merkt sich nichts, und die Computer auch nicht.']],
            good: 'Gut zu wissen', goodItems: ['In 45 Minuten kommt fast immer mindestens ein Block (etwa 99 von 100 Mal). Kommt keiner, ist das das beste Beispiel für Zufall.', 'Für jüngere Kinder: Blatt 1 und im Meer Tiere antippen. Für schnellere: Blatt 3.', 'Die Stunde braucht keine Preise, und niemand muss etwas kaufen, installieren oder sich anmelden.'] },
        animals: { octopus: 'Oktopus', narwhal: 'Narwal', seahorse: 'Seepferdchen', crab: 'Krabbe', whaleshark: 'Walhai', starfish: 'Seestern' }
    }
};

const SHADOWS = ['whaleshark', 'crab', 'octopus', 'seahorse', 'narwhal', 'starfish'];
const SENTENCES = ['narwhal', 'starfish', 'whaleshark', 'octopus', 'crab', 'seahorse'];
const img = (id) => `<img src="/assets/${id}.webp" alt="">`;
const list = (items, tag = 'ol') => `<${tag}>${items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`;
const lines = (items) => `<ol class="ask">${items.map((i) => `<li>${i}<span class="line"></span></li>`).join('')}</ol>`;

// The field of page 4 (empty) and its answer: 7 rows, the stem stands at the bottom in the middle
function coralField(row, solved) {
    const W = 680, H = solved ? 330 : 470, top = 24, step = (H - top - 16) / 7, y = (l) => H - 16 - step * l;
    let out = '';
    for (let l = 1; l <= 6; l++) out += `<line x1="70" x2="${W - 10}" y1="${y(l + 1)}" y2="${y(l + 1)}" class="guide"/><text x="0" y="${y(l + 1) + 5}">${row} ${l}</text>`;
    out += `<line x1="${W / 2 + 20}" x2="${W / 2 + 20}" y1="${y(0)}" y2="${y(1)}" class="stem"/>`;
    if (solved) {
        // every subtree gets as much room as it has tips
        const { rows } = coralRows();
        const tree = { l: 0, kids: [] }; let level = [tree];
        rows.forEach((r) => { level = level.flatMap((n, i) => (n.d = r[i], n.kids = Array.from({ length: r[i] % 2 ? 1 : 2 }, () => ({ l: n.l + 1, kids: [] })))); });
        const count = (n) => (n.n = n.kids.length ? n.kids.reduce((s, k) => s + count(k), 0) : 1);
        count(tree);
        const place = (n, a, b) => { n.x = (a + b) / 2; let from = a; for (const k of n.kids) { const w = (b - a) * k.n / n.n; place(k, from, from + w); from += w; } };
        place(tree, 110, W - 70); const shift = W / 2 + 20 - tree.x;
        const draw = (n) => n.kids.map((k) => `<line x1="${(n.x + shift).toFixed(1)}" y1="${y(n.l + 1).toFixed(1)}" x2="${(k.x + shift).toFixed(1)}" y2="${y(k.l + 1).toFixed(1)}" class="twig"/>${draw(k)}`).join('') + (n.d === undefined ? '' : `<circle cx="${(n.x + shift).toFixed(1)}" cy="${y(n.l + 1).toFixed(1)}" r="10"/><text x="${(n.x + shift).toFixed(1)}" y="${(y(n.l + 1) + 5).toFixed(1)}" class="digit">${n.d}</text>`);
        out += draw(tree);
    }
    return `<svg viewBox="0 0 ${W} ${H}" class="coral-field" role="img" aria-label="${row} 1–6">${out}</svg>`;
}

export function renderSheet(l) {
    const p = T[l], url = `https://satoshisgrid.com${p.path}`, o = l === 'en' ? 'de' : 'en';
    const best = bestFilling(), { rows, ends } = coralRows(), used = rows.flat().length;
    const page = (n, part, body) => `        <section class="sheet${n ? '' : ' small'}">
            <header><span class="brand">SatoshisGrid.com</span>${part.age ? `<span>${p.name}: <i></i></span>` : ''}</header>
            <h2>${n ? `<b>${n}</b> ` : ''}${part.h}${part.age ? ` <small>${p.age} ${part.age}</small>` : ''}</h2>
${body}
        </section>`;
    const s1 = `            <p>${p.shadow.p}</p>
            <div class="match"><div>${SHADOWS.map((id) => `<div class="cell">${img(`shadow-${id}`)}<i></i></div>`).join('')}</div><div>${SENTENCES.map((id) => `<div class="cell"><i></i><span>${p.shadow.riddles[id]}</span></div>`).join('')}</div></div>
            <p>${p.shadow.order}</p>
            <div class="order">${['dolphin', 'whale-humpback', 'fish-small'].map((id) => `<div>${img(id)}<i></i></div>`).join('')}</div>`;
    const s2 = `            <p>${p.dice.p}</p>
            ${list(p.dice.steps)}
            <table><thead><tr><th>${p.dice.block}</th><th>${p.dice.marks}</th><th>${p.dice.throws}</th></tr></thead><tbody>${Array.from({ length: 10 }, (_, i) => `<tr><td>${i + 1}</td><td></td><td></td></tr>`).join('')}<tr><td colspan="2">${p.dice.sum}</td><td></td></tr><tr><td colspan="2">${p.dice.mean}</td><td></td></tr></tbody></table>
            ${lines(p.dice.ask)}`;
    const strip = ([n, boxes, fee]) => `<div class="strip w${boxes}"><b>${n}</b><span>${boxes > 1 ? `${p.pack.tip} ` : ''}${fee}</span></div>`;
    const s3 = `            <p>${p.pack.p}</p>
            <h3>${p.pack.yours}</h3>
            <div class="block">${'<i></i>'.repeat(SPACE)}</div>
            <h3>${p.pack.payments} <small>✂ ${p.pack.cut}</small></h3>
            <div class="strips">${PAYMENTS.map(strip).join('')}</div>
            ${lines(p.pack.ask)}`;
    const s4 = `            <p>${p.coral.p}</p>
            <p class="digits">${DIGITS.slice(0, used).map((d) => `<b>${d}</b>`).join('')}</p>
            ${list(p.coral.rules)}
            ${coralField(p.coral.row, false)}
            ${lines(p.coral.ask)}`;
    const s5 = `            <h3>1</h3>
            <p>${p.answers.shadow}: ${SHADOWS.map((id) => p.animals[id]).join(', ')}.</p>
            <p>${p.answers.order}</p>
            <h3>2</h3>
            ${list(p.answers.dice, 'ul')}
            <h3>3</h3>
            <p>${p.answers.pack(best.names.join(' + '), best.fee)}</p>
            <h3>4</h3>
            <p>${p.answers.coral(ends, used, coralRows(3).ends, coralRows(3, [2, ...DIGITS.slice(1)]).ends)} ${p.answers.coralNote}</p>
            ${coralField(p.coral.row, true)}`;
    const s6 = `            <dl>${p.lesson.facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
            <h3>${p.lesson.before}</h3>
            ${list(p.lesson.beforeSteps, 'ul')}
            <h3>${p.lesson.plan}</h3>
            <table class="plan"><tbody>${p.lesson.steps.map(([t, h, d]) => `<tr><td>${t}</td><td><b>${h}</b> ${d}</td></tr>`).join('')}</tbody></table>
            <h3>${p.lesson.good}</h3>
            ${list(p.lesson.goodItems, 'ul')}`;
    return `<!DOCTYPE html>
<html lang="${l}">
<head>
    <meta charset="UTF-8">
    <!-- Generated by scripts/build-worksheet.mjs. Do not edit; edit the script and run it. -->
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#021018">
    <title>${p.title}</title>
    <meta name="description" content="${p.desc}">
    <meta property="og:title" content="${p.title}">
    <meta property="og:description" content="${p.desc}">
    <meta property="og:type" content="article">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="https://satoshisgrid.com/${l === 'de' ? 'social-card-de.png' : 'social-card.png'}?v=5">
    <link rel="canonical" href="${url}">
    <link rel="alternate" hreflang="${l}" href="${url}">
    <link rel="alternate" hreflang="${o}" href="https://satoshisgrid.com${p.other}">
    <link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
    <link rel="stylesheet" href="/fonts/fonts.css">
    <link rel="stylesheet" href="/css/page.css">
    <link rel="stylesheet" href="/css/worksheet.css">
    <script type="module" src="/js/print.js"></script>
</head>
<body>
    <header class="page screen-only">
        <p class="page-top"><a href="${p.back[0]}">${p.back[1]}</a> <a class="page-lang" href="${p.other}" hreflang="${o}" lang="${o}">${p.otherLabel}</a></p>
        <h1>${p.h1}</h1>
        <p class="page-lead">${p.lead}</p>
        <p><button type="button" class="page-cta" id="print">${p.print}</button></p>
    </header>
    <main class="sheets">
${[page(1, p.shadow, s1), page(2, p.dice, s2), page(3, p.pack, s3), page(4, p.coral, s4), page(0, p.answers, s5), page(0, p.lesson, s6)].join('\n')}
    </main>
</body>
</html>
`;
}

function main() {
    const check = process.argv.includes('--check');
    let stale = false;
    for (const l of Object.keys(T)) {
        const path = join(ROOT, T[l].file), out = renderSheet(l);
        const same = existsSync(path) && readFileSync(path, 'utf8') === out;
        if (check) { if (!same) { console.error(`${T[l].file} is stale. Run: node scripts/build-worksheet.mjs`); stale = true; } }
        else if (!same) { writeFileSync(path, out); console.log(`${T[l].file} written`); }
    }
    if (check) { if (stale) process.exit(1); console.log('worksheet: up to date'); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
