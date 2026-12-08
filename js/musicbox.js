/**
 * SATOSHIS GRID - Ocean World (music box and the sound of the sea)
 * Made for children, played live by code (no stream, no file): you are inside the ocean. A deep, slow water
 * rumble, bubbles rising, whales singing far away, dolphins whistling and clicking, an orca calling, and over
 * it a gentle music box.
 * A small tune in C major over four soft chords, in slow waltz time. The tune is made up anew each time
 * from chord notes, repeated like a song (A A B A) so it feels familiar, and it never ends.
 */

const CHORDS = [   // root (bass), chord notes for the tune (MIDI)
    { bass: 48, notes: [72, 76, 79, 84] },   // C
    { bass: 45, notes: [72, 76, 81, 84] },   // Am
    { bass: 41, notes: [72, 77, 81, 84] },   // F
    { bass: 43, notes: [71, 74, 79, 83] }    // G
];
const BEAT = 0.62;                 // seconds; three beats to a bar
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

class MusicBox {
    constructor() { this.ctx = null; this.timer = null; }

    get playing() { return !!this.timer; }

    /** volumeSource: an object with .volume and .muted (the radio's audio element), so the usual controls work */
    start(volumeSource) {
        if (this.timer) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = this.ctx || new AC();
        this.ctx.resume?.();
        const ctx = this.ctx;
        this.out = ctx.createGain();
        this.out.gain.value = 0;
        // soft echo, a little muffled: the "under water" room
        const delay = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
        delay.delayTime.value = BEAT * 0.75; fb.gain.value = 0.28; lp.type = 'lowpass'; lp.frequency.value = 2200;
        this.out.connect(ctx.destination);
        this.out.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(ctx.destination);
        this.src = volumeSource;
        // The sea itself: soft low noise that swells like slow waves
        const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
        let b = 0;
        for (let i = 0; i < len; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = b; }   // brown-ish noise
        this.sea = ctx.createBufferSource(); this.sea.buffer = buf; this.sea.loop = true;
        const seaLp = ctx.createBiquadFilter(); seaLp.type = 'lowpass'; seaLp.frequency.value = 420;
        this.seaGain = ctx.createGain(); this.seaGain.gain.value = 0.5;
        const swell = ctx.createOscillator(), swellAmt = ctx.createGain();
        swell.frequency.value = 0.09; swellAmt.gain.value = 0.22;
        swell.connect(swellAmt); swellAmt.connect(this.seaGain.gain);
        this.sea.connect(seaLp); seaLp.connect(this.seaGain); this.seaGain.connect(this.out);
        this.sea.start(); swell.start(); this.swell = swell;
        this.voiceAt = ctx.currentTime + 6; this.bubbleAt = ctx.currentTime + 2; this.voiceTurn = 0;
        this.bar = 0;
        this.next = ctx.currentTime + 0.15;
        this.phraseA = this.phrase(); this.phraseB = this.phrase();
        this.timer = setInterval(() => this.tick(), 120);
        this.tick();
    }

    stop() {
        if (!this.timer) return;
        clearInterval(this.timer);
        this.timer = null;
        try { this.sea.stop(); this.swell.stop(); } catch (e) { /* already stopped */ }
        const out = this.out;
        try { out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); } catch (e) { /* closed */ }
        setTimeout(() => { try { out.disconnect(); } catch (e) { /* gone */ } }, 1500);
    }

    // A four-bar phrase: for each bar which chord note (index) sounds on each of the three beats, -1 = rest
    phrase() {
        const bars = [];
        let last = 1;
        for (let b = 0; b < 4; b++) {
            const step = () => { last = Math.max(0, Math.min(3, last + (Math.random() < 0.5 ? -1 : 1))); return last; };
            bars.push([step(), Math.random() < 0.35 ? -1 : step(), Math.random() < 0.6 ? step() : -1]);
        }
        return bars;
    }

    bell(midi, t, vol) {
        const ctx = this.ctx, f = hz(midi);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
        g.connect(this.out);
        [[1, 1], [3.01, 0.22], [5.4, 0.07]].forEach(([mult, amp]) => {    // the tine of a music box: a pure tone with a faint glassy shimmer
            const o = ctx.createOscillator(), a = ctx.createGain();
            o.type = 'sine'; o.frequency.value = f * mult; a.gain.value = amp;
            o.connect(a); a.connect(g); o.start(t); o.stop(t + 2.3);
        });
    }

    pad(midi, t, dur) {
        const ctx = this.ctx;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.05, t + dur * 0.4);
        g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.15);
        g.connect(this.out);
        [0, 7].forEach((semi, i) => {
            const o = ctx.createOscillator();
            o.type = 'sine'; o.frequency.value = hz(midi + semi) * (i ? 1.003 : 1);
            o.connect(g); o.start(t); o.stop(t + dur * 1.2);
        });
    }

    // One gliding voice: frequency follows the given points [seconds, hertz], with a soft vibrato
    voice(t, points, { type = 'sine', vol = 0.08, vib = 4, vibDepth = 0.02, q = null } = {}) {
        const ctx = this.ctx, end = points[points.length - 1][0];
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(points[0][1], t);
        points.slice(1).forEach(([s, f]) => o.frequency.exponentialRampToValueAtTime(f, t + s));
        const l = ctx.createOscillator(), la = ctx.createGain();
        l.frequency.value = vib; la.gain.value = points[0][1] * vibDepth; l.connect(la); la.connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.4, end * 0.25));
        g.gain.setValueAtTime(vol, t + end * 0.7);
        g.gain.exponentialRampToValueAtTime(0.0001, t + end);
        let node = o;
        if (q) { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = q; f.Q.value = 3; o.connect(f); node = f; }
        node.connect(g); g.connect(this.out);
        o.start(t); l.start(t); o.stop(t + end + 0.05); l.stop(t + end + 0.05);
    }

    // Far-away humpback: two or three long, bending moans
    whale(t) {
        const base = 110 + Math.random() * 70;
        this.voice(t, [[0, base], [1.4, base * 2.1], [2.6, base * 1.5]], { vol: 0.09 });
        this.voice(t + 3.1, [[0, base * 1.6], [1.0, base * 1.1], [2.2, base * 2.4]], { vol: 0.07 });
        if (Math.random() < 0.6) this.voice(t + 5.8, [[0, base * 2.2], [1.8, base * 0.9]], { vol: 0.06 });
    }

    // Dolphin: quick whistles and a little run of clicks
    dolphin(t) {
        for (let i = 0; i < 3; i++) {
            const f = 2600 + Math.random() * 900;
            this.voice(t + i * 0.34, [[0, f], [0.12, f * 1.9], [0.26, f * 1.3]], { vol: 0.022, vib: 18, vibDepth: 0.01 });
        }
        for (let i = 0; i < 9; i++) this.voice(t + 1.2 + i * (0.07 - i * 0.004), [[0, 1900], [0.012, 1200]], { type: 'square', vol: 0.012, vib: 0, q: 1800 });
    }

    // Orca: a nasal, rising call and its answer
    orca(t) {
        this.voice(t, [[0, 480], [0.5, 900], [0.9, 760]], { type: 'sawtooth', vol: 0.03, vib: 9, vibDepth: 0.03, q: 900 });
        this.voice(t + 1.3, [[0, 620], [0.6, 1150]], { type: 'sawtooth', vol: 0.025, vib: 9, vibDepth: 0.03, q: 1000 });
    }

    bubbles(t) {
        const n = 3 + Math.floor(Math.random() * 5);
        for (let i = 0; i < n; i++) {
            const f = 500 + Math.random() * 700;
            this.voice(t + i * (0.06 + Math.random() * 0.08), [[0, f], [0.07, f * 1.8]], { vol: 0.02, vib: 0 });
        }
    }

    tick() {
        const ctx = this.ctx;
        // The animals take turns, with long quiet stretches in between
        if (ctx.currentTime > this.voiceAt) {
            [() => this.whale(ctx.currentTime + 0.1), () => this.dolphin(ctx.currentTime + 0.1), () => this.whale(ctx.currentTime + 0.1), () => this.orca(ctx.currentTime + 0.1)][this.voiceTurn++ % 4]();
            this.voiceAt = ctx.currentTime + 14 + Math.random() * 12;
        }
        if (ctx.currentTime > this.bubbleAt) { this.bubbles(ctx.currentTime + 0.05); this.bubbleAt = ctx.currentTime + 4 + Math.random() * 7; }
        // follow the music volume and mute controls
        const v = this.src ? (this.src.muted ? 0 : this.src.volume) : 0.6;
        this.out.gain.setTargetAtTime(Math.min(1, v) * 0.55, ctx.currentTime, 0.1);
        while (this.next < ctx.currentTime + 0.5) {
            const song = this.bar % 16;                       // A A B A, four bars each
            if (song === 0 && this.bar > 0 && Math.random() < 0.5) this.phraseB = this.phrase();
            if (song === 0 && this.bar > 0 && this.bar % 64 === 0) this.phraseA = this.phrase();
            const phrase = (song >= 8 && song < 12) ? this.phraseB : this.phraseA;
            const chord = CHORDS[this.bar % 4];
            const t = this.next;
            this.pad(chord.bass + 12, t, BEAT * 3);
            this.bell(chord.bass + 12, t, 0.10);              // low tine on the first beat
            phrase[this.bar % 4].forEach((n, i) => { if (n >= 0) this.bell(chord.notes[n], t + i * BEAT, i === 0 ? 0.16 : 0.12); });
            this.bar++;
            this.next += BEAT * 3;
        }
    }
}

export const musicBox = new MusicBox();
