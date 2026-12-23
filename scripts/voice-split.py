"""Split one recorded voice script (voice-scripts/tts-<lang>-<n>.txt) into one MP3 per card.
Usage: python3 scripts/voice-split.py <recording.wav> <de|en> <n>   (needs: pip install faster-whisper numpy, and ffmpeg)
The cards of each script are listed in voice-scripts/groups.json. The card texts are read from js/storybook.js,
so the new texts must already be in there (see voice-scripts/README.md).

Split one narrated block into its animals. A speech recogniser finds where each story begins (by its first words);
the cut goes into the silence just before. Then each piece is checked again: it must start and end with its own text."""
import sys, wave, json, subprocess, re, difflib, os, numpy as np
from faster_whisper import WhisperModel
wav, lang, block = sys.argv[1], sys.argv[2], int(sys.argv[3])
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ids = json.load(open(os.path.join(ROOT, 'voice-scripts', 'groups.json')))[str(block)]
src = open(os.path.join(ROOT, 'js', 'storybook.js')).read()
keys = [k.strip('"') for k in re.findall(r'^    ("?[\w-]+"?): \{ img:', src, re.M)]
ent = {k: json.loads(r) for k, r in zip(keys, re.findall(r'^        %s: (\{.*?\})(?: \})?,$' % lang, src, re.M), strict=False)}
norm = lambda s: re.sub(r'[^a-zäöüß0-9 ]', '', s.lower().replace('-', ' '))
w = wave.open(wav); sr = w.getframerate()
a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
dur = len(a) / sr
a16 = np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32)
model = WhisperModel(os.environ.get('VOICE_MODEL', 'small'), device='cpu', compute_type='int8')
segs, _ = model.transcribe(a16, language=lang, word_timestamps=True)
words = [(x.start, x.end, t) for s in segs for x in s.words for t in norm(x.word).split()]
win = int(sr * 0.02); n = len(a) // win
rms = np.sqrt((a[:n*win].reshape(n, win) ** 2).mean(1))
cuts = [0.0]; pos = 0
for i in ids[1:]:
    head = norm(ent[i]['story']).split()[:6]
    best, bi = 0, None
    for j in range(pos + 20, len(words) - 6):
        r = difflib.SequenceMatcher(None, ' '.join(head), ' '.join(x[2] for x in words[j:j+6])).ratio()
        if r > best: best, bi = r, j
    assert best > 0.7, (i, best)
    t0, t1 = words[bi-1][1], words[bi][0]            # gap between the last word before and the first word of the story
    lo, hi = int(max(0, t0 - 0.2) / 0.02), int((t1 + 0.1) / 0.02)
    k = lo + int(np.argmin(np.convolve(rms[lo:hi+1], np.ones(8) / 8, 'same')))    # the quietest spot in that gap
    cuts.append(k * 0.02); pos = bi
    print('%s starts at %.1fs (match %.2f, gap %.2fs)' % (i, cuts[-1], best, t1 - t0))
cuts.append(dur)
ok = True
for k, i in enumerate(ids):
    out = os.path.join(ROOT, 'assets', 'voice', f'{i}-{lang}.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ss', str(cuts[k]), '-to', str(cuts[k+1]),
                    '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,afade=t=in:d=0.02,loudnorm=I=-18:TP=-1.5',
                    '-ac', '1', '-ar', '24000', '-b:a', '64k', out], check=True)
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', out, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout
    s2, _ = model.transcribe(np.frombuffer(pcm, dtype=np.float32), language=lang)
    got = norm(' '.join(s.text for s in s2)); want = norm(' '.join([ent[i]['story'], 'Wusstest du schon' if lang == 'de' else 'Did you know', ent[i]['wow']] if ent[i]['wow'] else [ent[i]['story']]))
    r = difflib.SequenceMatcher(None, want, got).ratio(); ok &= r > 0.75
    print('%-12s %5.1fs  text match %.2f %s' % (i, len(pcm) / 4 / 16000, r, '' if r > 0.75 else '<-- CHECK: ' + got[:80]))
print('BLOCK OK' if ok else 'BLOCK NEEDS A LOOK')
