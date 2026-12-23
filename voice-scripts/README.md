# Voice scripts

The texts the storyteller reads, as they were given to the speech generator (Gemini text to speech, same storyteller voice for every card). `<long pause>` marks the gap between two cards; the recording is cut into one file per card at those gaps (`assets/voice/<id>-<lang>.mp3`, mono, 24 kHz, 64 kb/s). The texts of all cards live in `js/storybook.js`.

- 8 to 10: the number cards. 11: Satoshi's message. 12 to 14: re-recordings after the fact check and the copy edit.
- 21: cards read anew after the fact check in December 2026, plus the coral of a block (`reef`, text in `js/garden.js`). German: `hud-last`, `megalodon`, `seal`, `reef`; English: `hud-last`, `megalodon`, `humpback`, `coral`, `reef`.
- 22: the riddles (`js/quiz.js`): `q-shadow`, `q-right`, then one question per animal (`q-<id>`) in the order of `RIDDLES`. 21 and 22 were cut at the long pauses and checked word by word with a speech recogniser, without `voice-split.py`.
- 15 to 20: 27 animal and plant cards with new openings (the copy desk approved them in letter #238), so that not every card starts with "Das ist …" / "This is …". Which cards are in which script: `groups.json`. The approved texts: `openings-2026-12.json`.

## How the recordings are made

- **Tool:** Google AI Studio, "Generate speech" (Gemini text to speech, model Gemini 3.8 Flash TTS), one speaker.
- **Storyteller voice:** Achird, with this style: "A kind, wise old storyteller, like a grandfather explaining the world to a curious child: cosy, calm, unhurried, with a gentle twinkle and a quiet smile in his voice". Satoshi's message (the stone) uses the voice Charon, calm and a little mysterious.
- **One script per run:** paste the whole `tts-<lang>-<n>.txt` into the text field and run it. Download the result as WAV (24 kHz, mono).
- **Cut and check:** `python3 scripts/voice-split.py <recording.wav> <de|en> <n>` cuts at the long pauses into `assets/voice/<id>-<lang>.mp3` (mono, 24 kHz, 64 kb/s, loudness −18 LUFS). It then listens to every piece again with a speech recogniser and compares it with the card text. It says `BLOCK OK` or names the card to listen to. If a card is wrong (a word swallowed, a sentence twice), record that script again. The recogniser model can be chosen with `VOICE_MODEL` (default `small`; `medium` hears short sounds such as „Klick-klack“ more reliably).
- **Text and voice together:** the splitter reads the card texts from `js/storybook.js`. So for 15 to 20, first run `node scripts/apply-openings.mjs` (writes the approved openings into the cards), then record and cut, and commit texts and recordings in one go. Never the texts alone: then the voice says something other than the card.
- **Shortened recordings (December 2026):** a fact check removed single sentences from `fish-medium`, `hud-block`, `hud-last`, `hud-difficulty`, `hud-hash`, `hud-ln`, `sperm` and `seal` (German). They were cut out of the existing recordings, nothing was recorded anew, so text and voice still say the same. A card without `wow` simply shows and reads no "Did you know?".
