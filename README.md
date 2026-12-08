# SatoshisGrid

Bitcoin live, where a neon grid meets a calm, bioluminescent deep sea. Every payment swims through the water as a glowing fish, payments of 10 BTC and more as whales made of light, and the next block takes shape on the horizon in Bitcoin's own rhythm of about ten minutes.

**Live:** [satoshisgrid.com](https://satoshisgrid.com) · public repository · MIT license

## What you see

- **Deep ocean** - A neon grid on the sea floor, water that brightens toward the surface with slow caustics, light shafts, drifting plankton and glowing kelp. No screen flashes, no camera shake; the camera drifts gently.
- **Fish and whales** - Small payments are cyan fish, medium ones bigger violet fish. From 10 BTC a whale of light swims by (mega whale from 50 BTC, megalodon, a giant prehistoric shark, from 500 BTC; each one much larger), with a horn if sound effects are on.
- **Bitcoin rhythm** - The next block grows and brightens on the horizon over about ten minutes; the ocean breathes once a minute (ten breaths per block). When the block is found, a glowing circuit cube appears, a ring spreads across the floor and bubbles rise. The HUD shows the time since the last block.
- **Glider** - A manta-like light glider, built in code, with a Bitcoin-orange trail carves slow curves along the grid.
- **Fly the manta** - Steer the manta glider with mouse, finger or arrow keys; let go and it flies on by itself.
- **CHILD or WILD** - Chosen on the start page: CHILD is a calm aquarium made for small children that works like a talking picture book (tap anything and a voice says what it is, an animal book keeps what you found): few animals, one thing at a time, nothing to read or lose. Fish you touch become friends and swim along, jellyfish light up and chime, the octopus wiggles hello, a whale sings, and a tap makes the manta loop. WILD is a gentle game for ages 6 and up: eat the payment fish (they follow the manta as glowing cargo), shoot them into the block on the horizon with Space, and dodge whales, the megalodon and drift stones, which scatter your cargo. Each real Bitcoin block tells you how much of it you filled. Nobody dies, nothing is destroyed.

## Features

- **Follow your transaction** - Paste a TXID or a mempool.space link on the start page or press T in the grid. Your payment swims in orange until it is confirmed. Shareable as `#tx=<txid>`. Only the TXID is sent, to mempool.space.
- **Logbook and achievements** - Blocks and whales you saw live, biggest whale, visit streak and 10 achievements (press L). Stored only in your browser.
- **Quiet start page** - One sentence, one button (DIVE IN) and the ride choice; "New here?" opens a short picture guide, "Follow a payment" and "Options" open in place. Upcoming events (difficulty adjustment, next round block, halving) are in the menu.
- **German and English** - Follows the browser language, with a DE/EN switch on the start page and in the menu.
- **HUD** - Block height, last block, halving countdown, difficulty adjustment, price, hash rate, chain size, mempool load, fee rate (coloured by level), Lightning capacity.
- **Details on click** - Click a fish or whale for TXID, value, fee and size; click the block for miner, height, hash, transaction count, size and time.
- **Share moment** - Branded 1200x630 screenshot with HUD (press S): download it, copy the text, or share it through your device's share menu to any app you like.
- **Sound** - Two licensed soundtracks with a procedural fallback, separate music and effects toggles, or your own radio stream (MP3/OGG).
- **Ocean World** - A station made for children and played live by code: the sound of the sea with whale song, dolphins, an orca and a gentle music box.
- **Keyboard** - T (track), L (logbook), M (music), X (effects), S (share), F (fullscreen), Esc (close).
- **Home screen app** - Installed on the home screen, the page quietly checks for a new version when you come back after 30 s or more.
- **Accessibility** - `prefers-reduced-motion` stops the ambient motion; mobile layout from 320 px.

## Run locally

```bash
git clone https://github.com/maxim91136/satoshisgrid.git
cd satoshisgrid
npx serve .   # any static server works; open http://localhost:3000
```

No build step and no dependencies: plain ES modules, Three.js is served from `vendor/`.

## Tests

```bash
npm test          # unit tests and smoke test (offline, Node only)
npm run coverage  # unit tests with line coverage
```

- `tests/logic.test.mjs` - unit tests for the pure logic in `js/logic.js` (fees, block data, formatting, tracking, events, logbook, Bitcoin rhythm).
- `tests/smoke.mjs` - checks that the CSP hashes in `_headers` match the inline scripts, that all local files exist and that no external scripts or stylesheets are loaded.
- The GitHub workflow `.github/workflows/tests.yml` runs both on every push.

## Project structure

```
satoshisgrid/
├── index.html            # Page, start screen, HUD, panels
├── css/styles.css        # Styles
├── js/
│   ├── main.js           # Start-up and render loop
│   ├── scene.js          # Three.js renderer, camera, bloom
│   ├── ocean.js          # Water, light shafts, plankton, kelp
│   ├── grid.js           # Neon grid on the sea floor (shader)
│   ├── fish.js           # Glowing fish for ordinary payments
│   ├── whale.js          # Whales of light (10 BTC and more)
│   ├── transactions.js   # Payments in the scene, click details
│   ├── light-cycle.js    # Bike, trail, forming and found blocks
│   ├── effects.js        # Rings, bubbles, soft bloom
│   ├── blockclock.js     # Time since the last block, breathing rhythm
│   ├── ride.js           # CHILLED / WILD
│   ├── websocket.js      # mempool.space live connection
│   ├── mempool-api.js    # mempool.space REST (read only)
│   ├── home.js           # Start page: live strip, track field, events
│   ├── tracker.js        # Follow your transaction
│   ├── logbook.js        # Logbook and achievements (local only)
│   ├── guide.js          # Beginner guide
│   ├── hud.js            # HUD
│   ├── audio.js          # Music and sound effects
│   ├── share.js          # Share moment
│   ├── frisch.js         # Update check in the home screen app
│   └── logic.js          # Pure calculations (unit-tested)
├── tests/                # Unit tests and smoke test
├── img/guide/            # Guide pictures
├── audio/                # Soundtracks
├── vendor/three/         # Three.js (local)
├── fonts/                # Local fonts
├── _headers              # Security headers (CSP)
└── CHANGELOG.md
```

## Data sources

| Data | Source | Update |
|------|--------|--------|
| Transactions, blocks, mempool, fees | [mempool.space WebSocket](https://mempool.space/docs/api/websocket) | Live |
| Start page, tracking, difficulty, hash rate, Lightning | [mempool.space REST](https://mempool.space/docs/api/rest) | 20 s to 5 min |
| BTC price | [Binance API](https://binance-docs.github.io/apidocs/), fallback [CoinGecko](https://www.coingecko.com/api/documentation) | 30 s |
| Chain size | Estimated from block height | Per block |

All data is public. There is no tracking in the page; the logbook stays in your browser.

## Credits

- **Glider:** designed and built in code for this project, no external model
- **CHILLED soundtrack:** "80's Synth Futuristic Cyberpunk" by Roman Forster ([Pond5](https://www.pond5.com/de/royalty-free-music/item/94791064-80s-synth-futuristic-cyberpunk-fashion-film-music-ads-youtub))
- **WILD soundtrack:** "Cyberpunk Energy Electro" by AleXZavesa ([Pond5](https://www.pond5.com/royalty-free-music/item/163053128-cyberpunk-energy-electro-main-version))
- **Key art and guide pictures:** created with Google Gemini
- **Library:** [Three.js](https://threejs.org/)

A project by [Dreier Labs™](https://dreierlabs.com). Not investment advice.

## License

[MIT](LICENSE)
