/**
 * SATOSHIS GRID - Audio Manager
 * Web Audio API sound system with procedural audio generation
 */

import { radio } from './radio.js';

export class AudioManager {
    constructor() {
        this.audioContext = null;
        this.masterGain = null;
        this.musicGain = null;  // For soundtrack + drone
        this.sfxGain = null;    // For sound effects
        this.isInitialized = false;
        this.isMuted = false;
        this.isMusicMuted = false;
        this.isSfxMuted = false;

        // Drone oscillator (ambient)
        this.droneOscillator = null;
        this.droneGain = null;

        // Sound buffers (for loaded audio files)
        this.buffers = {};

        // Soundtrack playback (buffer source or media element fallback)
        this.soundtrackBuffer = null;
        this.soundtrackSource = null;
        this.soundtrackGain = null;
        this.soundtrackElement = null;
        this.soundtrackElementSource = null;

        // Crossfade loop system
        this.crossfadeDuration = 4; // seconds
        this.soundtrackSourceA = null;
        this.soundtrackSourceB = null;
        this.soundtrackGainA = null;
        this.soundtrackGainB = null;
        this.currentSource = 'A';
        this.loopScheduled = false;
        this.loopTimeout = null;

        this._muteBtn = null;
        this._muteClickHandler = null;
        this.rideMode = 'chilled'; // Default ride mode
        this._resumeOverlay = null;
        this._boundVisibilityHandler = null;
        this._audioWasRunning = false; // Track if audio ever worked

        // Custom radio stream support
        this.radioAudio = null;
        this.isRadioMode = false;

        this.setupMuteButton();
        this.setupVisibilityHandler();
    }

    // iOS PWA workaround: handle visibility changes
    setupVisibilityHandler() {
        this._boundVisibilityHandler = () => this.handleVisibilityChange();
        document.addEventListener('visibilitychange', this._boundVisibilityHandler);
    }

    // Check audio state when app returns to foreground
    handleVisibilityChange() {
        if (document.visibilityState === 'visible' && this.isInitialized && this._audioWasRunning) {
            // Only show overlay if audio was previously running (not iOS PWA where it never worked)
            setTimeout(() => {
                if (this.audioContext && this.audioContext.state === 'suspended') {
                    console.log('🔇 AudioContext suspended after returning to foreground');
                    this.showResumeOverlay();
                }
            }, 100);
        }
    }

    // Show "Tap to Resume Audio" overlay
    showResumeOverlay() {
        if (this._resumeOverlay) return; // Already showing

        this._resumeOverlay = document.getElementById('audio-resume-overlay');
        if (this._resumeOverlay) {
            this._resumeOverlay.classList.remove('hidden');

            const resumeHandler = async (e) => {
                e.preventDefault();
                e.stopPropagation();

                // Remove listeners immediately to prevent double-firing
                this._resumeOverlay.removeEventListener('click', resumeHandler);
                this._resumeOverlay.removeEventListener('touchend', resumeHandler);

                try {
                    await this.audioContext.resume();
                    console.log('🔊 AudioContext resumed via user gesture');

                    // Re-initialize soundtrack if it was playing
                    if (this.soundtrackBuffer && !this.isMusicMuted) {
                        this.playSoundtrack();
                    } else if (this.soundtrackElement && !this.isMusicMuted) {
                        try {
                            await this.soundtrackElement.play();
                        } catch (_) { /* ignore */ }
                    }

                    this.hideResumeOverlay();
                } catch (err) {
                    console.warn('❌ Failed to resume AudioContext:', err);
                    // Still hide overlay even if resume fails
                    this.hideResumeOverlay();
                }
            };

            // Use both click and touchend for iOS compatibility
            this._resumeOverlay.addEventListener('click', resumeHandler);
            this._resumeOverlay.addEventListener('touchend', resumeHandler);
        }
    }

    // Hide the resume overlay
    hideResumeOverlay() {
        if (this._resumeOverlay) {
            this._resumeOverlay.classList.add('hidden');
            this._resumeOverlay = null;
        }
    }

    async init(rideMode = 'chilled') {
        this.rideMode = rideMode;
        try {
            // Create audio context (requires user interaction)
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

            // iOS Safari can create contexts in suspended state
            if (this.audioContext.state === 'suspended') {
                try {
                    await this.audioContext.resume();
                } catch (_) {
                    // Will try again on next user gesture
                }
            }

            // Master gain
            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = 0.5;
            this.masterGain.connect(this.audioContext.destination);

            // Separate gain nodes for music and SFX
            this.musicGain = this.audioContext.createGain();
            this.musicGain.gain.value = 1.0;
            this.musicGain.connect(this.masterGain);

            this.sfxGain = this.audioContext.createGain();
            this.sfxGain.gain.value = 1.0;
            this.sfxGain.connect(this.masterGain);

            // Start ambient drone
            this.startDrone();

            // Try to load external soundtrack (falls back to procedural drone)
            this.loadSoundtrack();

            this.isInitialized = true;

            // Track if audio actually started running (for visibility change handler)
            if (this.audioContext.state === 'running') {
                this._audioWasRunning = true;
                console.log('🔊 Audio initialized and running');
            } else {
                console.log('🔊 Audio initialized (suspended - iOS PWA limitation)');
            }

        } catch (error) {
            console.error('❌ Audio initialization failed:', error);
        }
    }

    setupMuteButton() {
        // Music toggle button
        this._musicBtn = document.getElementById('music-toggle');
        if (this._musicBtn) {
            this._musicClickHandler = () => {
                this.toggleMusic();
            };
            this._musicBtn.addEventListener('click', this._musicClickHandler);
        }

        // SFX toggle button
        this._sfxBtn = document.getElementById('sfx-toggle');
        if (this._sfxBtn) {
            this._sfxClickHandler = () => {
                this.toggleSfx();
            };
            this._sfxBtn.addEventListener('click', this._sfxClickHandler);
        }
    }

    // Alias for keyboard shortcut
    toggle() {
        this.toggleMute();
    }

    toggleMute() {
        this.isMuted = !this.isMuted;

        if (this.masterGain) {
            this.masterGain.gain.setTargetAtTime(
                this.isMuted ? 0 : 0.5,
                this.audioContext.currentTime,
                0.1
            );
        }

        // Update button
        const muteBtn = document.getElementById('audio-toggle');
        if (muteBtn) {
            muteBtn.classList.toggle('muted', this.isMuted);
        }
    }

    // Toggle music (soundtrack + drone) or radio independently
    toggleMusic() {
        this.isMusicMuted = !this.isMusicMuted;

        // If radio mode is active, control radio instead of built-in music
        if (this.isRadioMode && this.radioAudio) {
            radio.setPaused(this.isMusicMuted);
        } else if (this.musicGain) {
            this.musicGain.gain.setTargetAtTime(
                this.isMusicMuted ? 0 : 1.0,
                this.audioContext.currentTime,
                0.1
            );
        }

        this.updateMusicButton();
    }

    // Toggle sound effects independently
    toggleSfx() {
        this.isSfxMuted = !this.isSfxMuted;

        if (this.sfxGain) {
            this.sfxGain.gain.setTargetAtTime(
                this.isSfxMuted ? 0 : 1.0,
                this.audioContext.currentTime,
                0.1
            );
        }

        this.updateSfxButton();
    }

    // Update music button state
    updateMusicButton() {
        const musicBtn = document.getElementById('music-toggle');
        if (musicBtn) {
            // Icons switch by class (see .dock-btn in the CSS): note or radio, crossed out when muted
            musicBtn.classList.toggle('muted', this.isMusicMuted);
            musicBtn.classList.toggle('radio', !!this.isRadioMode);
            musicBtn.dataset.label = this.isRadioMode ? 'Radio · M' : 'Music · M';
            musicBtn.setAttribute('aria-label', this.isRadioMode ? 'Toggle radio (M)' : 'Toggle music (M)');
            musicBtn.setAttribute('aria-pressed', String(!this.isMusicMuted));
        }
    }

    // Update SFX button state
    updateSfxButton() {
        const sfxBtn = document.getElementById('sfx-toggle');
        if (sfxBtn) {
            sfxBtn.classList.toggle('muted', this.isSfxMuted);
            sfxBtn.setAttribute('aria-pressed', String(!this.isSfxMuted));
        }
    }

    // Set initial state from splash screen selection
    setMusicEnabled(enabled) {
        this.isMusicMuted = !enabled;
        if (this.musicGain) {
            this._musicOn = enabled;
            this.musicGain.gain.value = enabled && !this._ducked ? 1.0 : 0;
        }
        this.updateMusicButton();
    }

    setSfxEnabled(enabled) {
        this.isSfxMuted = !enabled;
        if (this.sfxGain) {
            this.sfxGain.gain.value = enabled ? 1.0 : 0;
        }
        this.updateSfxButton();
    }

    // Set radio audio element (from main.js)
    setRadioAudio(audioElement) {
        this.radioAudio = audioElement;
        this.isRadioMode = !!audioElement;

        // When radio mode is active, show button as enabled (not muted)
        if (this.isRadioMode) {
            this.isMusicMuted = false;
            this.updateMusicButton();
        }
    }

    // Toggle radio playback
    toggleRadio() {
        if (!this.radioAudio) return;

        radio.setPaused(!radio.paused);
    }

    // Tron-Style Ambient Drone - Deep cinematic synth pad
    startDrone() {
        if (!this.audioContext) return;

        // Drone Gain mit Fade-in (routes through musicGain)
        this.droneGain = this.audioContext.createGain();
        this.droneGain.gain.setValueAtTime(0, this.audioContext.currentTime);
        this.droneGain.gain.linearRampToValueAtTime(0.12, this.audioContext.currentTime + 3);
        this.droneGain.connect(this.musicGain);

        // Stereo Panner für Bewegung
        const panner = this.audioContext.createStereoPanner();
        panner.connect(this.droneGain);

        // Haupt-Filter mit Sweep
        this.droneFilter = this.audioContext.createBiquadFilter();
        this.droneFilter.type = 'lowpass';
        this.droneFilter.frequency.value = 300;
        this.droneFilter.Q.value = 2;
        this.droneFilter.connect(panner);

        // Delay für Tiefe
        const delay = this.audioContext.createDelay(1);
        delay.delayTime.value = 0.3;
        const delayGain = this.audioContext.createGain();
        delayGain.gain.value = 0.15;
        delay.connect(delayGain);
        delayGain.connect(this.droneFilter);

        // Sub-Bass Layer (30Hz) - der tiefe Druck
        const subOsc = this.audioContext.createOscillator();
        subOsc.type = 'sine';
        subOsc.frequency.value = 30;
        const subGain = this.audioContext.createGain();
        subGain.gain.value = 0.35;
        subOsc.connect(subGain);
        subGain.connect(this.droneFilter);
        subOsc.start();

        // Tron-Style Pad Frequencies (Moll-Akkord für düstere Atmosphäre)
        const frequencies = [55, 82.4, 110, 164.8]; // A1, E2, A2, E3

        this.droneOscillators = frequencies.map((freq, i) => {
            const osc = this.audioContext.createOscillator();
            osc.type = i < 2 ? 'sawtooth' : 'triangle';
            osc.frequency.value = freq;
            // Leichtes Detune für Fuller Sound
            osc.detune.value = (Math.random() - 0.5) * 8;

            const oscGain = this.audioContext.createGain();
            oscGain.gain.value = 0.12 / (i + 1);

            osc.connect(oscGain);
            oscGain.connect(this.droneFilter);
            oscGain.connect(delay); // Auch zum Delay
            osc.start();

            return osc;
        });

        // Füge Sub-Oszillator zur Liste hinzu
        this.droneOscillators.push(subOsc);

        // LFO für Filter-Sweep (atmosphärische Bewegung)
        this.lfo = this.audioContext.createOscillator();
        this.lfo.type = 'sine';
        this.lfo.frequency.value = 0.05; // Sehr langsam
        const lfoFilterGain = this.audioContext.createGain();
        lfoFilterGain.gain.value = 120;
        this.lfo.connect(lfoFilterGain);
        lfoFilterGain.connect(this.droneFilter.frequency);
        this.lfo.start();

        // LFO für Stereo-Panning (Raumbewegung)
        this.panLfo = this.audioContext.createOscillator();
        this.panLfo.type = 'sine';
        this.panLfo.frequency.value = 0.07;
        const panLfoGain = this.audioContext.createGain();
        panLfoGain.gain.value = 0.25;
        this.panLfo.connect(panLfoGain);
        panLfoGain.connect(panner.pan);
        this.panLfo.start();

        console.log('🎵 Tron-Style Drone started');
    }

    // Versuche Soundtrack zu laden (falls vorhanden)
    async loadSoundtrack() {
        const trackPath = `/audio/${this.rideMode}.mp3`;
        console.log(`🎵 Loading ${this.rideMode} ride soundtrack...`);
        try {
            const response = await fetch(trackPath);
            if (!response.ok) return false;

            const arrayBuffer = await response.arrayBuffer();
            try {
                this.soundtrackBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
                console.log('🎵 Soundtrack loaded');
                this.playSoundtrack();
                return true;
            } catch (decodeError) {
                // Some iOS versions/devices can fail decoding certain MP3 encodings
                console.warn('⚠️ Soundtrack decode failed, falling back to HTMLAudioElement:', decodeError);
                return await this.playSoundtrackViaElement();
            }
        } catch (e) {
            console.log('ℹ️ No soundtrack found, using procedural drone');
            return false;
        }
    }

    // Soundtrack abspielen mit Crossfade-Loop
    playSoundtrack() {
        if (!this.soundtrackBuffer || !this.audioContext) return;

        // Stop any previous soundtrack
        this.stopSoundtrack();

        // Start first source with fade-in
        this.playSoundtrackSource('A', true);

        // Schedule crossfade loop
        this.scheduleNextLoop();

        console.log('🎵 Soundtrack playing with crossfade loop');
    }

    // Play a soundtrack source (A or B)
    playSoundtrackSource(which, fadeIn = false) {
        if (!this.soundtrackBuffer || !this.audioContext) return;

        const source = this.audioContext.createBufferSource();
        source.buffer = this.soundtrackBuffer;

        const gain = this.audioContext.createGain();
        const now = this.audioContext.currentTime;

        if (fadeIn) {
            // Initial fade-in
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.4, now + 3);
        } else {
            // Crossfade in
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.4, now + this.crossfadeDuration);
        }

        source.connect(gain);
        gain.connect(this.musicGain);
        source.start();

        if (which === 'A') {
            this.soundtrackSourceA = source;
            this.soundtrackGainA = gain;
        } else {
            this.soundtrackSourceB = source;
            this.soundtrackGainB = gain;
        }

        this.currentSource = which;
    }

    // Schedule the next crossfade loop
    scheduleNextLoop() {
        if (!this.soundtrackBuffer) return;

        const trackDuration = this.soundtrackBuffer.duration;
        const crossfadeStart = (trackDuration - this.crossfadeDuration) * 1000; // ms

        // Clear any existing timeout
        if (this.loopTimeout) {
            clearTimeout(this.loopTimeout);
        }

        // Schedule crossfade before track ends
        this.loopTimeout = setTimeout(() => {
            this.performCrossfade();
        }, crossfadeStart);
    }

    // Perform the crossfade between sources
    performCrossfade() {
        if (!this.audioContext || !this.soundtrackBuffer) return;

        const now = this.audioContext.currentTime;
        const nextSource = this.currentSource === 'A' ? 'B' : 'A';

        // Fade out current source
        const currentGain = this.currentSource === 'A' ? this.soundtrackGainA : this.soundtrackGainB;
        if (currentGain) {
            currentGain.gain.setValueAtTime(currentGain.gain.value, now);
            currentGain.gain.linearRampToValueAtTime(0, now + this.crossfadeDuration);
        }

        // Stop old source after fade completes
        const oldSource = this.currentSource === 'A' ? this.soundtrackSourceA : this.soundtrackSourceB;
        setTimeout(() => {
            if (oldSource) {
                try { oldSource.stop(); } catch (_) { /* ignore */ }
            }
        }, this.crossfadeDuration * 1000 + 100);

        // Start new source with crossfade in
        this.playSoundtrackSource(nextSource, false);

        // Schedule next loop
        this.scheduleNextLoop();
    }

    // Stop all soundtrack playback
    stopSoundtrack() {
        if (this.loopTimeout) {
            clearTimeout(this.loopTimeout);
            this.loopTimeout = null;
        }
        if (this.soundtrackSourceA) {
            try { this.soundtrackSourceA.stop(); } catch (_) { /* ignore */ }
            this.soundtrackSourceA = null;
        }
        if (this.soundtrackSourceB) {
            try { this.soundtrackSourceB.stop(); } catch (_) { /* ignore */ }
            this.soundtrackSourceB = null;
        }
        if (this.soundtrackSource) {
            try { this.soundtrackSource.stop(); } catch (_) { /* ignore */ }
            this.soundtrackSource = null;
        }
        if (this.soundtrackElement) {
            try { this.soundtrackElement.pause(); } catch (_) { /* ignore */ }
            this.soundtrackElement = null;
            this.soundtrackElementSource = null;
        }
    }

    // Fallback soundtrack playback via <audio> element (more compatible on some iOS setups)
    async playSoundtrackViaElement() {
        try {
            if (!this.audioContext || !this.masterGain) return false;

            // Stop any previous soundtrack
            if (this.soundtrackSource) {
                try { this.soundtrackSource.stop(); } catch (_) { /* ignore */ }
                this.soundtrackSource = null;
            }
            if (this.soundtrackElement) {
                try { this.soundtrackElement.pause(); } catch (_) { /* ignore */ }
                this.soundtrackElement = null;
                this.soundtrackElementSource = null;
            }

            const el = new Audio(`/audio/${this.rideMode}.mp3`);
            el.loop = true;
            el.preload = 'auto';
            el.crossOrigin = 'anonymous';
            this.soundtrackElement = el;

            // Route through WebAudio so mute/music gain still works
            try {
                this.soundtrackElementSource = this.audioContext.createMediaElementSource(el);
                this.soundtrackGain = this.audioContext.createGain();
                this.soundtrackGain.gain.setValueAtTime(0, this.audioContext.currentTime);
                this.soundtrackGain.gain.linearRampToValueAtTime(0.4, this.audioContext.currentTime + 3);
                this.soundtrackElementSource.connect(this.soundtrackGain);
                this.soundtrackGain.connect(this.musicGain);
            } catch (routingError) {
                // If routing fails, still attempt direct element playback
                console.warn('⚠️ Could not route soundtrack element through AudioContext:', routingError);
            }

            // Ensure context is running (must be from a user gesture on iOS)
            if (this.audioContext.state === 'suspended') {
                try { await this.audioContext.resume(); } catch (_) { /* ignore */ }
            }

            await el.play();
            console.log('🎵 Soundtrack playing (HTMLAudioElement fallback)');
            return true;
        } catch (playError) {
            console.warn('❌ Soundtrack element playback failed:', playError);
            return false;
        }
    }

    // Transaction pass sound - digital whoosh with stereo movement
    playTransactionSound() {
        if (!this.audioContext || this.isMuted || this.isSfxMuted) return;

        const now = this.audioContext.currentTime;

        // Stereo panner for movement (left to right)
        const panner = this.audioContext.createStereoPanner();
        panner.pan.setValueAtTime(-0.5, now);
        panner.pan.linearRampToValueAtTime(0.5, now + 0.12);
        panner.connect(this.sfxGain);

        // High-pitched digital sweep
        const osc = this.audioContext.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(3000, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.08);

        // Second oscillator for thickness
        const osc2 = this.audioContext.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(2500, now);
        osc2.frequency.exponentialRampToValueAtTime(600, now + 0.1);

        const gain = this.audioContext.createGain();
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        // High-pass for clarity
        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 800;
        filter.Q.value = 1;

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(panner);

        osc.start(now);
        osc2.start(now);
        osc.stop(now + 0.15);
        osc2.stop(now + 0.15);
    }

    // The storyteller speaks: all music steps back (soundtrack, radio, Ocean World) and returns a moment after he has finished
    duckMusic(on) {
        clearTimeout(this._duckT); clearInterval(this._duckI);
        const el = radio.audio;
        const fade = (to, ms) => {
            const from = el.volume, t0 = performance.now();
            this._duckI = setInterval(() => {
                const k = Math.min(1, (performance.now() - t0) / ms);
                el.volume = from + (to - from) * k;
                if (k >= 1) clearInterval(this._duckI);
            }, 40);
        };
        if (on) {
            if (!this._ducked) this._duckVol = el.volume;
            this._ducked = true;
            fade(0, 350);
            if (this.musicGain && this.audioContext) this.musicGain.gain.setTargetAtTime(0, this.audioContext.currentTime, 0.12);
        } else if (this._ducked) {
            this._duckT = setTimeout(() => {
                this._ducked = false;
                fade(this._duckVol ?? 1, 900);
                const on2 = this._musicOn !== false && !this.isMusicMuted && !this.isRadioMode;
                if (this.musicGain && this.audioContext) this.musicGain.gain.setTargetAtTime(on2 ? 1.0 : 0, this.audioContext.currentTime, 0.4);
            }, 1200);
        }
    }

    // ---- Game sounds (WILD): soft and musical, nothing harsh ----
    _tone(type, f0, f1, dur, vol, delay = 0) {
        if (!this.audioContext || this.isMuted || this.isSfxMuted) return;
        const now = this.audioContext.currentTime + delay;
        const osc = this.audioContext.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
        const gain = this.audioContext.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + dur + 0.05);
    }

    // Light pulse: a short rising "pew"
    playPulseSound() { this._tone('triangle', 420, 1500, 0.22, 0.07); this._tone('sine', 840, 2400, 0.18, 0.03); }

    // Fish gathered: a little bell, higher with the streak (pentatonic, so it always sounds friendly)
    playCollectSound(streak = 0) {
        const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
        const f = scale[Math.min(scale.length - 1, Math.floor(streak / 3))];
        this._tone('sine', f, f * 1.01, 0.16, 0.05);
    }

    // EMP wave: a deep swell with a sparkle on top
    playEmpSound() {
        this._tone('sine', 70, 260, 0.9, 0.16);
        this._tone('triangle', 300, 1800, 0.7, 0.05, 0.05);
        [1047, 1319, 1568, 2093].forEach((f, i) => this._tone('sine', f, f, 0.25, 0.035, 0.25 + i * 0.07));
    }

    // CHILLED: one soft bell note (jellyfish chimes, fish friends); i picks the note of a gentle scale
    playNote(i = 0) {
        const scale = [392, 440, 523, 587, 659, 784, 880, 1047];
        const f = scale[((i % scale.length) + scale.length) % scale.length];
        this._tone('sine', f, f, 0.9, 0.05); this._tone('sine', f * 2, f * 2, 0.5, 0.015);
    }

    // CHILLED: a whale answers with a short, friendly song
    playWhaleSong() { this._tone('sine', 170, 300, 0.7, 0.09); this._tone('sine', 300, 210, 0.9, 0.08, 0.65); }

    // CHILLED: the manta's loop, a soft rising and falling "whee"
    playLoopSound() { this._tone('triangle', 330, 660, 0.35, 0.05); this._tone('triangle', 660, 440, 0.4, 0.04, 0.35); }

    // Bumped a stone: a soft low "bonk"
    playBumpSound() { this._tone('sine', 220, 90, 0.25, 0.14); }

    // Bonus (arch, whale greeting, round end): three rising notes
    playBonusSound() { [659, 880, 1319].forEach((f, i) => this._tone('triangle', f, f, 0.2, 0.05, i * 0.09)); }

    // Whale alert - deep sub-bass "BWAAAH" (Inception horn)
    // tier: 0 = whale (10 BTC), 1 = mega whale (50 BTC), 2 = leviathan (500 BTC)
    playWhaleSound(tier = 0) {
        if (!this.audioContext || this.isMuted || this.isSfxMuted) return;

        const now = this.audioContext.currentTime;

        // Duration and intensity scale with tier
        const durations = [1.5, 2.0, 3.0];
        const intensities = [0.7, 0.9, 1.0];
        const fundamentalFreqs = [55, 45, 30]; // Lower = more ominous

        const duration = durations[tier] || durations[0];
        const intensity = intensities[tier] || intensities[0];
        const fundamentalFreq = fundamentalFreqs[tier] || fundamentalFreqs[0];

        const harmonics = tier === 2 ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

        const whaleGain = this.audioContext.createGain();
        whaleGain.gain.setValueAtTime(0, now);
        whaleGain.gain.linearRampToValueAtTime(0.4 * intensity, now + 0.1);
        whaleGain.gain.setValueAtTime(0.4 * intensity, now + duration - 0.5);
        whaleGain.gain.linearRampToValueAtTime(0, now + duration);
        whaleGain.connect(this.sfxGain);

        // Low-pass filter sweep - wider for leviathan
        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(tier === 2 ? 150 : 200, now);
        filter.frequency.linearRampToValueAtTime(tier === 2 ? 1200 : 800, now + 0.3);
        filter.frequency.linearRampToValueAtTime(300, now + duration);
        filter.Q.value = tier === 2 ? 3 : 2;
        filter.connect(whaleGain);

        harmonics.forEach((harmonic, i) => {
            const osc = this.audioContext.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.value = fundamentalFreq * harmonic;

            const oscGain = this.audioContext.createGain();
            oscGain.gain.value = 0.3 / (i + 1); // Decrease volume for higher harmonics

            osc.connect(oscGain);
            oscGain.connect(filter);

            osc.start(now);
            osc.stop(now + duration + 0.1);
        });

        // Add sub-bass layer - stronger for higher tiers
        const subOsc = this.audioContext.createOscillator();
        subOsc.type = 'sine';
        subOsc.frequency.value = fundamentalFreq / 2;

        const subGain = this.audioContext.createGain();
        const subIntensity = tier === 2 ? 0.7 : (tier === 1 ? 0.6 : 0.5);
        subGain.gain.setValueAtTime(0, now);
        subGain.gain.linearRampToValueAtTime(subIntensity * intensity, now + 0.2);
        subGain.gain.linearRampToValueAtTime(0, now + duration);

        subOsc.connect(subGain);
        subGain.connect(this.sfxGain);

        subOsc.start(now);
        subOsc.stop(now + duration + 0.1);

        const labels = ['WHALE', 'MEGA WHALE', 'MEGALODON'];
        console.log(`🐋 ${labels[tier] || 'WHALE'} ALERT!`);
    }

    // Block mined - cinematic impact with reverb
    playBlockSound() {
        if (!this.audioContext || this.isMuted || this.isSfxMuted) return;

        const now = this.audioContext.currentTime;

        // Create delay for reverb-like effect
        const delay = this.audioContext.createDelay(1);
        delay.delayTime.value = 0.15;
        const delayGain = this.audioContext.createGain();
        delayGain.gain.value = 0.3;
        delay.connect(delayGain);
        delayGain.connect(this.sfxGain);

        // Second delay tap
        const delay2 = this.audioContext.createDelay(1);
        delay2.delayTime.value = 0.35;
        const delay2Gain = this.audioContext.createGain();
        delay2Gain.gain.value = 0.15;
        delay2.connect(delay2Gain);
        delay2Gain.connect(this.sfxGain);

        // Deep sub impact (cinema style)
        const subOsc = this.audioContext.createOscillator();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(60, now);
        subOsc.frequency.exponentialRampToValueAtTime(30, now + 0.5);

        const subGain = this.audioContext.createGain();
        subGain.gain.setValueAtTime(0.4, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 1);

        subOsc.connect(subGain);
        subGain.connect(this.sfxGain);
        subOsc.start(now);
        subOsc.stop(now + 1.2);

        // Metallic impact (gong-like)
        const frequencies = [220, 277, 330, 440, 554];

        frequencies.forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freq;

            // Slight detune for richness
            osc.detune.value = (Math.random() - 0.5) * 10;

            const gain = this.audioContext.createGain();
            gain.gain.setValueAtTime(0.25 / (i + 1), now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

            osc.connect(gain);
            gain.connect(this.sfxGain);
            gain.connect(delay);
            gain.connect(delay2);

            osc.start(now);
            osc.stop(now + 3);
        });

        // Impact noise burst
        const bufferSize = this.audioContext.sampleRate * 0.1;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.1));
        }

        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;

        const noiseGain = this.audioContext.createGain();
        noiseGain.gain.setValueAtTime(0.25, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        const noiseFilter = this.audioContext.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.value = 400;

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.sfxGain);

        noise.start(now);

        console.log('🔶 BLOCK MINED! Sound played.');
    }

    // Screen shake sound (subtle rumble)
    playShakeSound() {
        if (!this.audioContext || this.isMuted || this.isSfxMuted) return;

        const now = this.audioContext.currentTime;

        // Low rumble
        const osc = this.audioContext.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(30, now);
        osc.frequency.exponentialRampToValueAtTime(20, now + 0.5);

        const gain = this.audioContext.createGain();
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 100;

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.6);
    }

    // Set master volume (0 to 1)
    setVolume(volume) {
        if (this.masterGain) {
            this.masterGain.gain.setTargetAtTime(
                Math.max(0, Math.min(1, volume)),
                this.audioContext.currentTime,
                0.1
            );
        }
    }

    // Cleanup
    dispose() {
        // Remove visibility change handler
        if (this._boundVisibilityHandler) {
            document.removeEventListener('visibilitychange', this._boundVisibilityHandler);
            this._boundVisibilityHandler = null;
        }
        this.hideResumeOverlay();

        if (this._musicBtn && this._musicClickHandler) {
            this._musicBtn.removeEventListener('click', this._musicClickHandler);
        }
        this._musicBtn = null;
        this._musicClickHandler = null;

        if (this._sfxBtn && this._sfxClickHandler) {
            this._sfxBtn.removeEventListener('click', this._sfxClickHandler);
        }
        this._sfxBtn = null;
        this._sfxClickHandler = null;

        if (this.droneOscillators) {
            this.droneOscillators.forEach(osc => {
                try { osc.stop(); } catch (_) { /* ignore */ }
            });
        }
        if (this.lfo) {
            try { this.lfo.stop(); } catch (_) { /* ignore */ }
        }
        if (this.panLfo) {
            try { this.panLfo.stop(); } catch (_) { /* ignore */ }
        }
        if (this.soundtrackSource) {
            try { this.soundtrackSource.stop(); } catch (_) { /* ignore */ }
        }

        // Stop crossfade loop
        this.stopSoundtrack();

        if (this.soundtrackGain) {
            try { this.soundtrackGain.disconnect(); } catch (_) { /* ignore */ }
            this.soundtrackGain = null;
        }
        if (this.soundtrackGainA) {
            try { this.soundtrackGainA.disconnect(); } catch (_) { /* ignore */ }
            this.soundtrackGainA = null;
        }
        if (this.soundtrackGainB) {
            try { this.soundtrackGainB.disconnect(); } catch (_) { /* ignore */ }
            this.soundtrackGainB = null;
        }

        if (this.audioContext) {
            try { this.audioContext.close(); } catch (_) { /* ignore */ }
        }
    }
}
