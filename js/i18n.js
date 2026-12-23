/**
 * SATOSHIS GRID - German / English
 * The page is written in English. With German chosen (browser language or the switch), every visible
 * text is translated in place: static texts once at start, texts set later by the scripts as they
 * appear (MutationObserver). English text is the key, so nothing in the other modules has to change.
 */

const KEY = 'satoshisgrid_lang';

// satoshisgrid.com/de is the German page (German link previews, js and pages identical): always German
const ON_DE = typeof location !== 'undefined' && /^\/de(\.html)?\/?$/.test(location.pathname);

function detect() {
    if (ON_DE) return 'de';
    try {
        const saved = localStorage.getItem(KEY);
        if (saved === 'de' || saved === 'en') return saved;
    } catch (e) { /* storage blocked */ }
    return (navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
}

let lang = detect();
export function getLang() { return lang; }

/** Switch language; the page reloads so every part starts in the new language. */
export function setLang(next) {
    try { localStorage.setItem(KEY, next === 'de' ? 'de' : 'en'); } catch (e) { /* storage blocked */ }
    if (ON_DE && next !== 'de') { location.href = '/' + location.search + location.hash; return; }   // English lives at /
    location.reload();
}

// Exact texts (English -> German)
const DE = {
    'A new coral is growing': 'Eine neue Koralle wächst',
    // Start page
    'The Bitcoin learning game': 'Das Bitcoin-Lernspiel', 'Show controls': 'Knöpfe zeigen',
    'Understand Bitcoin without prior knowledge, live from the network.': 'Bitcoin verstehen ohne Vorwissen, live aus dem Netzwerk.',
    'Dive into the Bitcoin ocean. The fish, sharks, whales and other sea animals that swim through the grid are real payments.': 'Tauch ein ins Bitcoin-Meer. Die Fische, Haie, Wale und anderen Meerestiere, die durchs Grid ziehen, sind echte Zahlungen.',
    'DIVE IN': 'EINTAUCHEN', 'New here?': 'Neu hier?', 'Follow a payment': 'Zahlung verfolgen', 'Options': 'Optionen', 'More': 'Mehr',
    'Your payment swims in orange until it is in a block.': 'Deine Zahlung schwimmt orange, bis sie in einem Block steht.',
    'Upcoming on the network': 'Demnächst im Netzwerk',
    'BLOCK': 'BLOCK', 'FEE': 'GEBÜHR', 'MEMPOOL': 'MEMPOOL',
    'NEW HERE? 5 THINGS IN 1 MINUTE': 'NEU HIER? 5 DINGE IN 1 MINUTE',
    'ENTER THE GRID': 'INS GRID TAUCHEN',
    'CHILLED': 'RUHIG', 'CALM': 'RUHIG', 'WILD': 'WILD',
    'WILD is for older children and grown-ups': 'WILD ist für ältere Kinder und Erwachsene', 'Back': 'Zurück',
    'Animal book': 'Tierbuch', 'Tap a picture to open its card. Shadows are still to find.': 'Tippe auf ein Bild, dann öffnet sich die Karte. Schatten musst du noch finden.',
    'Size': 'Größe', 'Food': 'Futter', 'Home': 'Zuhause', 'Did you know?': 'Wusstest du schon?',
    'Steer with mouse or finger. Tap an animal or a plant to learn about it.': 'Steuere mit Maus oder Finger. Tippe ein Tier oder eine Pflanze an und lerne sie kennen.',
    'Put your finger on the print below the manta and pull. Tap an animal or a plant to learn about it.': 'Leg deinen Finger auf den Abdruck unter dem Manta und zieh. Tippe ein Tier oder eine Pflanze an und lerne sie kennen.',
    "CHILLED: slow and calm, in Bitcoin's 10-minute rhythm · WILD: faster": 'RUHIG: langsam und entspannt, im 10-Minuten-Takt von Bitcoin · WILD: schneller',
    'CALM: a calm aquarium for children · WILD: a game for older ones': 'RUHIG: ein Aquarium zum Staunen für Kinder · WILD: ein Spiel für Ältere',
    'FOLLOW YOUR PAYMENT': 'DEINE ZAHLUNG VERFOLGEN',
    'Paste TXID or mempool.space link': 'TXID oder mempool.space-Link einfügen',
    'TRACK': 'VERFOLGEN',
    'Sent Bitcoin? Watch your own payment swim through the grid until it lands in a block.': 'Bitcoin gesendet? Sieh zu, wie deine Zahlung durchs Grid schwimmt, bis sie in einem Block landet.',
    'Please paste a valid TXID (64 characters) or a mempool.space link.': 'Bitte eine gültige TXID (64 Zeichen) oder einen mempool.space-Link einfügen.',
    'UPCOMING ON THE NETWORK': 'DEMNÄCHST IM NETZWERK',
    'Difficulty adjustment': 'Schwierigkeits-Anpassung',
    'OPTIONS · AUDIO · RADIO · WHALE HOURS': 'OPTIONEN · TON · RADIO · WALZEITEN',
    'MUSIC': 'MUSIK', 'SFX': 'EFFEKTE', 'CUSTOM RADIO': 'EIGENES RADIO',
    'Paste stream URL...': 'Stream-URL einfügen …',
    'Paste direct stream URL (MP3/OGG)': 'Direkte Stream-URL einfügen (MP3/OGG)',
    'Try:': 'Probier:', 'Click to paste': 'Zum Einfügen klicken', 'Test stream': 'Stream testen',
    'Pasted!': 'Eingefügt!', 'ENTER URL': 'URL EINGEBEN', 'CONNECTING...': 'VERBINDE …',
    'STREAM ACTIVE': 'STREAM LÄUFT', 'STREAM ERROR': 'STREAM-FEHLER', 'PLAYBACK FAILED': 'WIEDERGABE FEHLGESCHLAGEN',
    'WHALE HOURS': 'WALZEITEN', 'BIG PAYMENTS (WHALES)': 'GROSSE ZAHLUNGEN (WALE)', 'No ads. No tracking. No sign-up.': 'Keine Werbung. Kein Tracking. Keine Anmeldung.', 'Never. A place for children.': 'Niemals. Ein Ort für Kinder.', '+ more numbers': '+ mehr Zahlen', '− fewer numbers': '− weniger Zahlen', 'Peak': 'Hauptzeit', 'Extended': 'Erweitert', 'Low-fee window': 'Günstige Gebühren',
    'Big payments: frequent now': 'Große Zahlungen: gerade häufig', 'Big payments: most frequent now': 'Große Zahlungen: jetzt am häufigsten', 'Big payments': 'Große Zahlungen', 'Less': 'Weniger',
    'Music & radio': 'Musik & Radio', 'RADIO': 'RADIO', 'Radio': 'Radio', 'Soundtrack': 'Soundtrack', 'Own stream': 'Eigener Stream',
    'Built-in, calm': 'Eingebaut, ruhig', 'Paste a link': 'Link einfügen', 'Ambient drones': 'Ambient-Drones', 'Deep ambient': 'Tiefes Ambient',
    'Spacey electronica': 'Weltraum-Elektronik', 'Synth atmospheres': 'Synth-Atmosphären', 'Chilled downtempo': 'Entspanntes Downtempo',
    'Glitchy beats': 'Glitchige Beats', 'Custom stream': 'Eigener Stream', 'More stations in WILD.': 'Weitere Sender in WILD.',
    'Stream not reachable': 'Stream nicht erreichbar', 'Connecting…': 'Verbinde …', 'Live': 'Live', 'Starts when you dive in': 'Startet beim Eintauchen',
    'https://… stream URL (MP3, AAC, OGG)': 'https://… Stream-Adresse (MP3, AAC, OGG)',
    'Shown in your local time. A rule of thumb, not a measurement: big payments are most likely when the US wakes up and Europe is still online.': 'In deiner Ortszeit. Eine Faustregel, keine Messung: Große Zahlungen sind am wahrscheinlichsten, wenn die USA aufwachen und Europa noch online ist.',
    'WHALE WATCHING HOURS (UTC)': 'WALBEOBACHTUNG (UTC)',
    'Peak: 16:00-17:00': 'Hauptzeit: 16:00–17:00', 'Extended: 13:00-17:00': 'Erweitert: 13:00–17:00',
    'Low-fee window: 00:00-06:00': 'Günstige Gebühren: 00:00–06:00',
    'Click to enable audio experience': 'Klicken, um den Ton einzuschalten',
    'Calm motion, no flashing lights. Bright glow when whales pass.': 'Ruhige Bewegung, keine Lichtblitze. Helles Leuchten, wenn Wale vorbeiziehen.',
    'PART OF A SERIES ON NETWORK DECENTRALISATION': 'TEIL EINER SERIE ÜBER DEZENTRALE NETZWERKE',
    'DeFi and network centralisation analyser': 'Analyse der Zentralisierung von DeFi und Netzen',
    'DeFi centralisation analyser': 'Analyse der DeFi-Zentralisierung',
    'Live network data': 'Live-Netzwerkdaten', 'Beginner guide': 'Anleitung für Einsteiger',
    // HUD
    'HALVING': 'HALVING', 'LAST BLOCK': 'LETZTER BLOCK', 'DIFFICULTY EPOCH': 'SCHWIERIGKEIT',
    'HASH': 'HASHRATE', 'CHAIN': 'BLOCKCHAIN', 'HALVED!': 'HALBIERT!', 'just now': 'gerade eben', 'now': 'jetzt',
    'Mempool: quiet': 'Mempool: wenig Gedränge', 'Mempool: normal': 'Mempool: normal', 'Mempool: busy': 'Mempool: viel los',
    'Mempool: crowded': 'Mempool: Gedränge', 'Mempool: jammed': 'Mempool: Stau',
    'Open menu': 'Menü öffnen', 'Language': 'Sprache', 'Graphics': 'Grafik', 'HIGH': 'HOCH', 'LOW': 'SPARSAM',
    'LOW: fewer plants and less glow, for older devices.': 'SPARSAM: weniger Pflanzen und weniger Leuchten, für ältere Geräte.', 'Controls': 'Steuerung',
    // Dock
    'Follow your payment · T': 'Zahlung verfolgen · T', 'Follow your payment (T)': 'Zahlung verfolgen (T)', 'Follow your payment': 'Zahlung verfolgen',
    'Logbook · L': 'Logbuch · L', 'Logbook (L)': 'Logbuch (L)',
    'Music · M': 'Musik · M', 'Radio · M': 'Radio · M', 'Toggle music (M)': 'Musik an/aus (M)', 'Toggle radio (M)': 'Radio an/aus (M)',
    'Sound effects · X': 'Effekte · X', 'Toggle sound effects (X)': 'Effekte an/aus (X)',
    'Share moment · P': 'Moment teilen · P', 'Share moment (P)': 'Moment teilen (P)',
    'Fullscreen · F': 'Vollbild · F', 'Fullscreen (F)': 'Vollbild (F)',
    // Menu
    'Menu': 'Menü', 'SATOSHIS GRID, open menu': 'SATOSHIS GRID, Menü öffnen', 'Close menu': 'Menü schließen', 'Close': 'Schließen', 'Read aloud': 'Vorlesen',
    'The sea cannot open here': 'Das Meer kann hier nicht aufgehen', 'Try again': 'Nochmal versuchen', 'Read what the sea shows': 'Lesen, was das Meer zeigt',
    'This device or browser cannot draw the 3D sea (WebGL is missing or switched off). It works in a current browser on almost every phone, tablet and computer.': 'Dieses Gerät oder dieser Browser kann das 3D-Meer nicht zeichnen (WebGL fehlt oder ist ausgeschaltet). In einem aktuellen Browser klappt es auf fast jedem Handy, Tablet und Computer.',
    'New here? The guide': 'Neu hier? Die Anleitung', 'Change ride': 'Modus wechseln', 'Source on GitHub': 'Quellcode auf GitHub',
    'What you see': 'Was du siehst', 'Keys': 'Tasten',
    "This is the Bitcoin ocean. Bitcoin is money that lives on the internet. The fish, sharks, whales and other sea animals that swim through the grid are real payments that someone is sending right now. A few residents, like the seahorses and clownfish, simply live here, and not every payment becomes an animal. Small payments are little fish, bigger ones are dolphins, turtles, sharks, and the biggest are whales. The jellyfish show how many payments are waiting. The glowing cube is a treasure chest: about every ten minutes it is full, gets locked forever, and the next one begins.":
        "Das ist das Bitcoin-Meer. Bitcoin ist Geld, das im Internet lebt. Die Fische, Haie, Wale und anderen Meerestiere, die durchs Grid ziehen, sind echte Zahlungen, die gerade jemand verschickt. Ein paar Bewohner wie die Seepferdchen und Clownfische leben einfach hier, und nicht jede Zahlung wird zu einem Tier. Kleine Zahlungen sind kleine Fische, größere sind Delfine, Schildkröten und Haie, und die allergrößten sind Wale. Die Quallen zeigen, wie viele Zahlungen warten. Der leuchtende Würfel ist eine Schatzkiste: Ungefähr alle zehn Minuten ist sie voll, wird für immer verschlossen, und die nächste beginnt.",
    'Follow your payment': 'Zahlung verfolgen', 'Logbook': 'Logbuch', 'Music': 'Musik', 'Sound effects': 'Effekte',
    'Share moment': 'Moment teilen', 'Fullscreen': 'Vollbild',
    'Tap an animal or a plant for its story. In WILD, Shift and a click on a fish shows the payment.': 'Tippe ein Tier oder eine Pflanze an, dann hörst du die Geschichte. In WILD zeigt Shift und ein Klick auf einen Fisch die Zahlung.',
    'Light Cycle:': 'Motorrad:', 'Licensed under': 'Lizenz:', 'Legal notice': 'Impressum', 'Privacy': 'Datenschutz',
    'Licensed from': 'Lizenziert über', 'A project by': 'Ein Projekt von',
    // Panels
    'NEW HERE?': 'NEU HIER?', 'NEW HERE? 5 THINGS IN 1 MINUTE ': 'NEU HIER? 5 DINGE IN 1 MINUTE',
    'Paste a TXID to follow it through the grid.': 'Füge eine TXID ein, um sie durchs Grid zu verfolgen.',
    'Looking up your transaction …': 'Suche deine Zahlung …',
    'IN MEMPOOL: waiting for the next block': 'IM MEMPOOL: wartet auf den nächsten Block',
    'NOT FOUND: unknown or not broadcast yet': 'NICHT GEFUNDEN: unbekannt oder noch nicht gesendet',
    'NO CONNECTION: retrying': 'KEINE VERBINDUNG: neuer Versuch läuft',
    'VIEW ON MEMPOOL.SPACE ↗': 'AUF MEMPOOL.SPACE ANSEHEN ↗', 'STOP': 'STOPP',
    'Your payment swims in orange. Only the TXID is sent, to mempool.space (if it does not answer, to mempool.emzy.de). Tip: share the link with #tx=<txid>.':
        'Deine Zahlung schwimmt orange. Nur die TXID geht an mempool.space (wenn es nicht antwortet, an mempool.emzy.de). Tipp: Teile den Link mit #tx=<txid>.',
    'YOUR LOGBOOK': 'DEIN LOGBUCH',
    'BLOCKS SEEN LIVE': 'LIVE GESEHENE BLÖCKE', 'WHALES / MEGA / MEGALODON': 'WALE / MEGA / MEGALODON',
    'BIGGEST WHALE': 'GRÖSSTER WAL', 'PAYMENTS FOLLOWED': 'VERFOLGTE ZAHLUNGEN',
    'DAYS VISITED / STREAK': 'BESUCHSTAGE / SERIE', 'FIRST VISIT': 'ERSTER BESUCH',
    'Saved only in this browser. Nothing is sent anywhere.': 'Nur in diesem Browser gespeichert. Nichts wird übertragen.',
    'Watch the grid: blocks and whales you see live are written down here. Saved only in this browser.':
        'Schau ins Grid: Blöcke und Wale, die du live siehst, landen hier. Nur in diesem Browser gespeichert.',
    'Block Witness': 'Blockzeuge', 'See a new block arrive live': 'Einen neuen Block live erleben',
    'Block Regular': 'Stammgast', 'See 10 new blocks live': '10 neue Blöcke live erleben',
    'First Whale': 'Erster Wal', 'Spot a whale (10 BTC or more)': 'Einen Wal sehen (ab 10 BTC)',
    'Sperm Whale': 'Pottwal', 'Spot a sperm whale (50 BTC or more)': 'Einen Pottwal sehen (ab 50 BTC)',
    'Megalodon': 'Megalodon', 'Spot a megalodon (500 BTC or more)': 'Einen Megalodon sehen (ab 500 BTC)',
    'Whale Watcher': 'Walbeobachter', 'Spot 25 whales': '25 Wale sehen',
    'My Payment': 'Meine Zahlung', 'Follow your own payment until it is confirmed': 'Die eigene Zahlung bis zur Bestätigung verfolgen',
    'Round Number': 'Runde Zahl', 'Be there when the block number ends in 0000': 'Dabei sein, wenn die Blocknummer auf 0000 endet',
    'Three Days': 'Drei Tage', 'Visit on 3 days in a row': 'An 3 Tagen hintereinander vorbeischauen',
    'Seven Days': 'Sieben Tage', 'Visit on 7 days in a row': 'An 7 Tagen hintereinander vorbeischauen',
    'YOUR PAYMENT IS CONFIRMED': 'DEINE ZAHLUNG IST BESTÄTIGT',
    'TRANSACTION': 'ZAHLUNG', 'VALUE': 'BETRAG', 'SIZE': 'GRÖSSE', 'HEIGHT': 'HÖHE', 'MINER': 'MINER', 'TIME': 'ZEIT',
    'TRANSACTIONS': 'ZAHLUNGEN', 'Unknown': 'Unbekannt',
    'SHARE MOMENT': 'MOMENT TEILEN', 'Share Moment': 'Moment teilen', 'Share preview': 'Vorschau',
    'DOWNLOAD PNG': 'PNG HERUNTERLADEN', 'COPY TEXT': 'TEXT KOPIEREN', 'SHARE…': 'TEILEN …', 'COPIED': 'KOPIERT',
    'LINK COPIED': 'LINK KOPIERT', 'COPY FAILED': 'KOPIEREN FEHLGESCHLAGEN',
    'TAP TO ENABLE AUDIO': 'TIPPEN FÜR TON',
    'WHALE': 'WAL', 'MEGA WHALE': 'MEGA-WAL', 'MEGALODON': 'MEGALODON',
    'Steer with mouse, finger or arrow keys.': 'Steuere mit Maus, Finger oder Pfeiltasten.',
    'Eat fish. Space shoots them into the block. Dodge everything big.': 'Friss Fische. Die Leertaste schießt sie in den Block. Weiche allem Großen aus.',
    'CAUGHT YOU! CARGO SCATTERED': 'ERWISCHT! FRACHT VERSTREUT', 'WHIRL! CARGO SCATTERED': 'WIRBEL! FRACHT VERSTREUT',
    'OUCH! CARGO SCATTERED': 'AUTSCH! FRACHT VERSTREUT',
    'Steer with mouse or finger. Touch the animals. Tap for a loop.': 'Steuere mit Maus oder Finger. Berühr die Tiere. Tippen macht einen Looping.',
    'Ocean World': 'Meereswelt', 'Whale song, soft chimes': 'Walgesang, sanfte Klänge',
    'CARGO': 'FRACHT', 'FIRE': 'FEUER', 'YOUR BLOCK': 'DEIN BLOCK', 'BEST': 'REKORD', 'BLOCK': 'BLOCK',
    'EAT FISH FIRST': 'ERST FISCHE FRESSEN', 'BUMP!': 'RUMMS!', 'CRASH! CARGO SCATTERED': 'RUMMS! FRACHT VERSTREUT',
    'MEGALODON! GET OUT OF THE WAY': 'MEGALODON! AUS DEM WEG', 'BLOCK FULL! KEEP GOING': 'BLOCK VOLL! WEITER SO',
    'you filled': 'du hast', 'payments': 'Zahlungen',
    'Full Block': 'Voller Block', 'WILD: fill a whole block': 'WILD: einen ganzen Block füllen',
    'Thousand Payments': 'Tausend Zahlungen', 'WILD: deliver 1,000 payments into blocks': 'WILD: 1.000 Zahlungen in Blöcke bringen',
    'Megalodon Dodged': 'Megalodon ausgewichen', 'WILD: let a megalodon pass without touching it': 'WILD: einen Megalodon vorbeiziehen lassen, ohne ihn zu berühren',
    'Animal Book Complete': 'Tierbuch komplett', 'Find every entry in the animal book': 'Jeden Eintrag im Tierbuch finden',
    'Eat fish, fast ones pay more. Space shoots them into your block. Dodge everything big.': 'Friss Fische, schnelle zahlen mehr. Die Leertaste schießt sie in deinen Block. Weiche allem Großen aus.',
    'FEES': 'GEBÜHREN', 'PER MIN.': 'PRO MIN.',
    "YOUR MANTA GREW": "DEIN MANTA IST GEWACHSEN",
    "-STREAK!": "ER-SERIE!",
    "NEW IN THE ANIMAL BOOK": "NEU IM TIERBUCH",
    "FISH IN A ROW!": "FISCHE AM STÜCK!",
    "You": "Du",
    "You beat the real miner!": "Du warst besser als der echte Miner!",
    "You were": "Du warst",
    "as good as the real miner.": "so gut wie der echte Miner.",
    "Share": "Teilen",
    "My block at SatoshisGrid": "Mein Block bei SatoshisGrid",
    "as good as": "so gut wie",
    "the real miner": "der echte Miner",
    "Can you beat it?": "Schaffst du mehr?",
    "Copied!": "Kopiert!",
    "Save image": "Bild speichern", "Saved!": "Gespeichert!",
    "Aquarium mode": "Aquarium-Modus", "Leave aquarium mode": "Aquarium-Modus verlassen",
    "Put your finger on the print below the manta and pull. Swim into fish to feed your baby manta. Tap an animal to learn about it.": "Leg den Finger auf den Abdruck unter dem Manta und zieh. Schwimm in Fische, um deinen Baby-Manta zu füttern. Tipp ein Tier an, um mehr zu erfahren.",
    "Steer with mouse or finger. Swim into fish to feed your baby manta. Tap an animal to learn about it.": "Steuere mit Maus oder Finger. Schwimm in Fische, um deinen Baby-Manta zu füttern. Tipp ein Tier an, um mehr zu erfahren.",
    "POINTS": "PUNKTE",
    "ROUND": "RUNDE",
    "How to play": "So geht’s",
    "How to play WILD": "So spielst du WILD",
    "Eat fish. Tap to shoot them into your block. Dodge everything big.": "Friss Fische. Tippen schießt sie in deinen Block. Weiche allem Großen aus.",
    "Tap the water": "Tipp ins Wasser",
    "Press Space": "Drück die Leertaste",
    "Eat fish": "Fische fressen",
    "Every fish is a real payment that is still waiting. It swims along behind you.": "Jeder Fisch ist eine echte Zahlung, die noch wartet. Er schwimmt dir hinterher.",
    "Your fish fly into your block on the horizon. Only delivered fish count.": "Deine Fische fliegen in deinen Block am Horizont. Nur abgelieferte Fische zählen.",
    "Block full?": "Block voll?",
    "Then only fish that pay more per space get in. The cheapest flies out. Real miners do exactly this.": "Dann kommen nur noch Fische rein, die mehr pro Platz zahlen. Der billigste fliegt raus. Genau so machen es echte Miner.",
    "Dodge the big ones": "Den Großen ausweichen",
    "Whales, the megalodon and stones scatter your cargo. Fly through it to gather it again.": "Wale, der Megalodon und Steine verstreuen deine Fracht. Flieg hindurch, um sie wieder einzusammeln.",
    "You are a miner. Collect as many fees as you can before the next real Bitcoin block is found.": "Du bist ein Miner. Sammle so viele Gebühren wie möglich, bevor der nächste echte Bitcoin-Block gefunden wird.",
    "The round ends when a real block is found, on average every 10 minutes. Your points are the fees in sats; the record is fees per minute, so short and long rounds are fair.": "Die Runde endet, wenn ein echter Block gefunden wird, im Schnitt alle 10 Minuten. Deine Punkte sind die Gebühren in sats. Der Rekord zählt Gebühren pro Minute, damit kurze und lange Runden fair sind.",
    "Let's go!": "Los geht’s!",
    "GOT ONE! NOW TAP: INTO YOUR BLOCK": "GEFANGEN! JETZT TIPPEN: AB IN DEINEN BLOCK",
    "GOT ONE! NOW PRESS SPACE: INTO YOUR BLOCK": "GEFANGEN! JETZT LEERTASTE: AB IN DEINEN BLOCK",
    "IN! EVERY FISH BRINGS ITS FEE AS POINTS": "DRIN! JEDER FISCH BRINGT SEINE GEBÜHR ALS PUNKTE",
    "A REAL BLOCK WAS FOUND: NEW ROUND": "EIN ECHTER BLOCK WURDE GEFUNDEN: NEUE RUNDE",
    "Real miners also take the payments with the best fee per vB first.": "Echte Miner nehmen auch zuerst die Zahlungen mit der besten Gebühr pro vB.",
    "A block has limited space. That is why fees rise when many people want to pay at once.": "Ein Block hat begrenzten Platz. Deshalb steigen die Gebühren, wenn viele gleichzeitig zahlen wollen.",
    "Nobody knows when the next block comes. On average it takes 10 minutes, sometimes 1, sometimes 40.": "Niemand weiß, wann der nächste Block kommt. Im Schnitt dauert es 10 Minuten, manchmal 1, manchmal 40.",
    "Besides the fees, the real miner also gets newly created bitcoin: the block reward.": "Neben den Gebühren bekommt der echte Miner auch neu geschaffene Bitcoin: die Blockbelohnung.",
    "ROUND OVER": "RUNDE VORBEI",
    "Real block": "Der echte Block",
    "was found.": "wurde gefunden.",
    "A real block was found.": "Ein echter Block wurde gefunden.",
    "in fees": "Gebühren",
    "The real miner": "Der echte Miner",
    "collected": "bekam",
    "Tap to keep playing": "Tippen zum Weiterspielen",
    'Your block': 'Dein Block', 'full': 'voll', 'sats in fees': 'sats Gebühren', 'per minute': 'pro Minute', 'NEW RECORD!': 'NEUER REKORD!',
    'BLOCK FULL! NOW ONLY BETTER FEES GET IN': 'BLOCK VOLL! JETZT KOMMEN NUR NOCH HÖHERE GEBÜHREN REIN',
    'Fast fish pay more. When your block is full, only better fees get in.': 'Schnelle Fische zahlen mehr. Ist dein Block voll, kommen nur noch höhere Gebühren rein.'
};

// Texts with numbers (English pattern -> German)
const PATTERNS = [
    [/^([\d.,]+) blocks$/, (m) => `${m[1]} Blöcke`],
    [/^(\d+) min ago$/, (m) => `vor ${m[1]} Min.`],
    [/^(\d+) h (\d+) min ago$/, (m) => `vor ${m[1]} Std. ${m[2]} Min.`],
    [/^Big payments: more frequent (in .+)$/, (m) => `Große Zahlungen: häufiger ${tr(m[1])}`],
    [/^in (\d+) min$/, (m) => `in ${m[1]} Min.`],
    [/^in (\d+) h (\d+) min$/, (m) => `in ${m[1]} Std. ${m[2]} Min.`],
    [/^in (\d+) days$/, (m) => `in ${m[1]} Tagen`],
    [/^in ([\d.]+) years$/, (m) => `in ${m[1].replace('.', ',')} Jahren`],
    [/^(.+) · ([\d.,]+) blocks · ~(.+)$/, (m) => `${tr(m[1])} · ${m[2]} Blöcke · ~${m[3]}`],
    [/^CONFIRMED: 1 confirmation$/, () => 'BESTÄTIGT: 1 Bestätigung'],
    [/^CONFIRMED: (\d+) confirmations$/, (m) => `BESTÄTIGT: ${m[1]} Bestätigungen`],
    [/^ACHIEVEMENTS (\d+)\/(\d+)$/, (m) => `ERFOLGE ${m[1]}/${m[2]}`],
    [/^ACHIEVEMENT · (.+)$/, (m) => `ERFOLG · ${tr(m[1])}`],
    [/^ROUND BLOCK · (.+)$/, (m) => `RUNDER BLOCK · ${m[1]}`],
    [/^(WHALE|MEGA WHALE|MEGALODON): (.+)$/, (m) => `${tr(m[1])}: ${m[2]}`],
    [/^Welcome\sback · (\d+)\sblocks? · (\d+)\swhales? · (\d+)\/(\d+)\sachievements( · (\d+)\sdays\sin\sa\srow)?$/,
        (m) => `Willkommen\u00a0zurück · ${m[1]}\u00a0${m[1] === '1' ? 'Block' : 'Blöcke'} · ${m[2]}\u00a0${m[2] === '1' ? 'Wal' : 'Wale'} · ${m[3]}/${m[4]}\u00a0Erfolge` + (m[6] ? ` · ${m[6]}\u00a0Tage\u00a0in\u00a0Folge` : '')],
    [/^(\d+)\. (.+)$/, (m) => `${m[1]}. ${tr(m[2])}`],
    [/^Block ([\d,]+)$/, (m) => `Block ${m[1]}`],
    [/^by (.+)$/, (m) => `von ${m[1]}`]
];

// 980,000 -> 980.000 (German thousands separator)
const deNum = (str) => str.replace(/(\d),(?=\d{3}\b)/g, '$1.');

function tr(text) {
    if (lang !== 'de' || !text) return text;
    const key = text.replace(/\s+/g, ' ').trim();   // source texts may span several lines
    if (!key) return text;
    const lead = text.match(/^\s*/)[0], tail = text.match(/\s*$/)[0];
    if (Object.prototype.hasOwnProperty.call(DE, key)) return lead + DE[key] + tail;
    for (const [re, fn] of PATTERNS) {
        const m = key.match(re);
        if (m) return lead + deNum(fn(m)) + tail;
    }
    return text;
}
export { tr as t };

/** A number text written the English way (46,601 or 1.02) in the page language: German swaps comma and point. */
export function num(text) {
    const str = String(text);
    return lang === 'de' ? str.replace(/[.,]/g, (c) => (c === ',' ? '.' : ',')) : str;
}
/** A number in the page language, never in the browser's own locale (that mixed formats on one screen). */
export function fmtInt(n) { return num(Number(n).toLocaleString('en-US')); }

/** A share in the page language: 45 % in German, 45% in English. */
export function percent(n) { return lang === 'de' ? `${n} %` : `${n}%`; }

const ATTRS = ['placeholder', 'aria-label', 'title', 'data-label', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'symbol']);

function translateNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
        const p = node.parentNode;
        if (!p || SKIP.has(p.nodeName) || p.closest?.('body [lang], .no-i18n, .floating-quote, .menu-quote')) return;
        const next = tr(node.nodeValue);
        if (next !== node.nodeValue) node.nodeValue = next;
        return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || SKIP.has(node.nodeName) || node.classList?.contains('no-i18n')) return;
    for (const a of ATTRS) {
        const v = node.getAttribute(a);
        if (v) {
            const next = tr(v);
            if (next !== v) node.setAttribute(a, next);
        }
    }
    for (const c of node.childNodes) translateNode(c);
}

/** Translate the page now and keep translating whatever the scripts write later. */
export function initI18n() {
    if (lang === 'de') document.title = 'SatoshisGrid – Das Bitcoin-Lernspiel';
    document.documentElement.lang = lang;
    document.documentElement.classList.toggle('lang-de', lang === 'de');
    // Language switches (start page and menu)
    document.querySelectorAll('[data-set-lang]').forEach((el) => {
        el.classList.toggle('active', el.dataset.setLang === lang);
        el.addEventListener('click', (e) => {
            e.preventDefault();
            if (el.dataset.setLang !== lang) setLang(el.dataset.setLang);
        });
    });
    if (lang !== 'de') return;
    translateNode(document.body);
    const obs = new MutationObserver((list) => {
        for (const m of list) {
            if (m.type === 'characterData') translateNode(m.target);
            else if (m.type === 'attributes') retranslateAttr(m.target, m.attributeName);
            else m.addedNodes.forEach(translateNode);
        }
    });
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

function retranslateAttr(el, name) {
    const v = el.getAttribute(name);
    if (!v) return;
    const next = tr(v);
    if (next !== v) el.setAttribute(name, next);
}
